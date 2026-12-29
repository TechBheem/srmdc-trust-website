BEGIN;

CREATE FUNCTION public.village_payment_receipts(p_commitment uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'funds', ARRAY(SELECT f.name FROM public.funds f WHERE f.is_active ORDER BY f.name),
    'payments', coalesce(jsonb_object_agg(p.id, jsonb_build_object(
      'official', official.receipt,
      'paper', paper.receipt,
      'linked', official.linked OR paper.linked
    )), '{}'::jsonb)
  )
  FROM public.village_commitments c
  JOIN public.village_commitment_payments p ON p.commitment_id=c.id AND p.village_id=c.village_id
  CROSS JOIN LATERAL (
    SELECT count(*) > 0 AS linked,
      coalesce(jsonb_agg(DISTINCT jsonb_build_object(
        'receipt_number', r.receipt_number, 'verification_token', r.verification_token,
        'receipt_date', d.donation_date, 'donor_name', dr.donor_name,
        'fund_name', f.name, 'declared_amount', d.amount, 'payment_mode', op.payment_method,
        'bank_transaction_reference', op.reference_number, 'receipt_status', r.status
      )) FILTER (WHERE r.id IS NOT NULL AND d.status='active'), '[]'::jsonb) AS receipt
    FROM public.srmdc_village_official_reconciliation m
    JOIN public.donation_payments op ON op.id=m.official_payment_id
    JOIN public.donations d ON d.id=op.donation_id
    JOIN public.donors dr ON dr.id=d.donor_id
    JOIN public.funds f ON f.id=d.fund_id
    LEFT JOIN public.receipts r ON r.donation_id=d.id AND r.status='active'
    WHERE m.village_payment_id=p.id
  ) official
  CROSS JOIN LATERAL (
    SELECT count(*) > 0 AS linked,
      coalesce(jsonb_agg(jsonb_build_object(
        'receipt_number', r.receipt_number, 'verification_token', r.verification_id
      )) FILTER (WHERE r.status='issued' AND l.is_active), '[]'::jsonb) AS receipt
    FROM public.offline_receipt_donation_links l
    JOIN public.offline_receipts r ON r.id=l.offline_receipt_id AND r.village_id=l.village_id
    WHERE l.donation_payment_id=p.id AND l.village_id=p.village_id
  ) paper
  WHERE c.id=p_commitment AND auth.uid() IS NOT NULL AND public.is_village_admin(c.village_id)
    AND EXISTS (SELECT 1 FROM public.admin_profiles a WHERE a.user_id=auth.uid()
                AND a.is_active AND a.role IN ('super_admin','finance_admin'));
$$;

CREATE FUNCTION public.issue_verified_village_receipt(p_payment uuid, p_fund text, p_reference text, p_amount numeric, p_date date)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  payment public.village_commitment_payments%ROWTYPE;
  commitment public.village_commitments%ROWTYPE;
  fund_id uuid;
  donor_id uuid;
  donation_id uuid;
  official_payment_id uuid;
  receipt_id uuid;
  receipt_no text;
  token text;
  method text;
  start_year integer;
  fy text;
  sequence_no integer;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.admin_profiles a WHERE a.user_id=auth.uid()
      AND a.is_active AND a.role IN ('super_admin','finance_admin')
  ) THEN RAISE EXCEPTION 'Active finance administrator required'; END IF;

  SELECT p.* INTO payment FROM public.village_commitment_payments p
    WHERE p.id=p_payment AND public.is_village_admin(p.village_id) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found or access denied'; END IF;

  SELECT c.* INTO STRICT commitment FROM public.village_commitments c
    WHERE c.id=payment.commitment_id AND c.village_id=payment.village_id FOR UPDATE;

  IF commitment.is_cancelled OR commitment.committed_amount > (
    SELECT coalesce(sum(p.amount),0) FROM public.village_commitment_payments p
    WHERE p.commitment_id=commitment.id AND p.village_id=payment.village_id
  ) THEN RAISE EXCEPTION 'The commitment must be fully received'; END IF;

  IF nullif(trim(payment.reference_number),'') IS NULL
    OR trim(payment.reference_number) IS DISTINCT FROM nullif(trim(p_reference),'')
    OR payment.amount IS DISTINCT FROM p_amount OR payment.payment_date IS DISTINCT FROM p_date
    OR payment.payment_date > (now() AT TIME ZONE 'Asia/Kolkata')::date
  THEN RAISE EXCEPTION 'Enter the verified reference matching the recorded payment and check the payment date'; END IF;

  IF concat_ws(' ',commitment.donor_name,commitment.notes,payment.notes)
    ~* '(development[ -]test|staging[ -]|do not process|^test([ -]|$))'
  THEN RAISE EXCEPTION 'Test records cannot be issued receipts'; END IF;

  IF EXISTS (SELECT 1 FROM public.offline_receipt_donation_links l WHERE l.donation_payment_id=payment.id)
    OR payment.receipt_number LIKE 'SRMDC-OR-%'
  THEN RAISE EXCEPTION 'Review the existing paper receipt before issuing a digital receipt'; END IF;

  SELECT r.receipt_number INTO receipt_no
  FROM public.srmdc_village_official_reconciliation m
  JOIN public.donation_payments op ON op.id=m.official_payment_id
  JOIN public.donations d ON d.id=op.donation_id
  JOIN public.receipts r ON r.donation_id=d.id AND r.status='active'
  WHERE m.village_payment_id=payment.id AND m.allocated_amount=payment.amount
    AND m.match_basis='matched_date_amount_method' AND d.status='active'
    AND d.amount=payment.amount AND op.amount=payment.amount
  ORDER BY r.id LIMIT 1;
  IF FOUND THEN RETURN receipt_no; END IF;

  IF EXISTS (SELECT 1 FROM public.srmdc_village_official_reconciliation m WHERE m.village_payment_id=payment.id)
  THEN RAISE EXCEPTION 'Review the existing official allocation before issuing a receipt'; END IF;

  SELECT f.id INTO STRICT fund_id FROM public.funds f WHERE f.name=p_fund AND f.is_active;
  method := CASE lower(trim(payment.payment_mode))
    WHEN 'bank transfer' THEN 'bank_transfer' WHEN 'bank_transfer' THEN 'bank_transfer'
    WHEN 'upi' THEN 'upi' WHEN 'cash' THEN 'cash' WHEN 'neft' THEN 'neft'
    WHEN 'rtgs' THEN 'rtgs' WHEN 'imps' THEN 'imps' WHEN 'cheque' THEN 'cheque'
    WHEN 'dd' THEN 'dd' WHEN 'online gateway' THEN 'online_gateway'
    WHEN 'online_gateway' THEN 'online_gateway'
  END;
  IF method IS NULL THEN RAISE EXCEPTION 'Unsupported payment mode'; END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(lower(trim(payment.reference_number)), 0));
  IF EXISTS (SELECT 1 FROM public.donation_payments p
             WHERE lower(trim(p.reference_number))=lower(trim(payment.reference_number)))
  THEN RAISE EXCEPTION 'This reference already appears in official payments. Review and link the existing receipt.'; END IF;

  INSERT INTO public.donors (donor_name) VALUES (trim(commitment.donor_name)) RETURNING id INTO donor_id;
  INSERT INTO public.donations (donor_id, fund_id, donation_date, donation_type, amount, tax_benefit_requested, tax_review_status, status)
    VALUES (donor_id, fund_id, payment.payment_date, 'voluntary_contribution', payment.amount, false, 'pending_review', 'active')
    RETURNING id INTO donation_id;
  INSERT INTO public.donation_payments (donation_id, payment_method, amount, reference_number)
    VALUES (donation_id, method, payment.amount, trim(payment.reference_number))
    RETURNING id INTO official_payment_id;

  start_year := extract(year FROM payment.payment_date)::integer
    - CASE WHEN extract(month FROM payment.payment_date)<4 THEN 1 ELSE 0 END;
  fy := start_year::text || '-' || right((start_year+1)::text, 2);
  INSERT INTO public.receipt_number_counters (financial_year,last_sequence)
    VALUES (fy,0) ON CONFLICT ON CONSTRAINT receipt_number_counters_pkey DO NOTHING;
  UPDATE public.receipt_number_counters AS counter
    SET last_sequence=counter.last_sequence+1, updated_at=now()
    WHERE counter.financial_year=fy RETURNING counter.last_sequence INTO STRICT sequence_no;
  receipt_no := 'SRMDC/' || fy || '/' || lpad(sequence_no::text, greatest(6,length(sequence_no::text)), '0');
  token := upper(encode(extensions.gen_random_bytes(10),'hex'));

  INSERT INTO public.receipts (donation_id,receipt_number,financial_year,receipt_sequence,verification_token,status,issued_at)
    VALUES (donation_id,receipt_no,fy,sequence_no,token,'active',now()) RETURNING id INTO receipt_id;
  INSERT INTO public.receipt_verification (receipt_id,receipt_number,verification_token,receipt_date,amount,fund_name,masked_donor_name,donor_display_name,status,updated_at)
    VALUES (receipt_id,receipt_no,token,payment.payment_date,payment.amount,p_fund,trim(commitment.donor_name),trim(commitment.donor_name),'active',now());
  INSERT INTO public.srmdc_village_official_reconciliation (official_payment_id,village_payment_id,allocated_amount,match_basis)
    VALUES (official_payment_id,payment.id,payment.amount,'matched_date_amount_method');
  INSERT INTO public.audit_logs (entity_type,entity_id,action,actor_user_id,details)
    VALUES ('village_commitment_payments',payment.id::text,'VILLAGE_PAYMENT_VERIFIED_AND_RECEIPT_ISSUED',auth.uid(),
      jsonb_build_object('receipt_number',receipt_no,'amount',payment.amount,'fund_name',p_fund,'official_receipt_id',receipt_id));
  RETURN receipt_no;
END;
$$;

REVOKE ALL ON FUNCTION public.village_payment_receipts(uuid), public.issue_verified_village_receipt(uuid,text,text,numeric,date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.village_payment_receipts(uuid), public.issue_verified_village_receipt(uuid,text,text,numeric,date) TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
