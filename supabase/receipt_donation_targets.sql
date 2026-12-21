BEGIN;
CREATE OR REPLACE FUNCTION public.list_paper_receipt_donation_targets(
    p_village_id uuid, p_mode text, p_after uuid DEFAULT NULL
)
RETURNS TABLE(id uuid, donor_name text, residence text, amount numeric, payment_date date, receipt_number text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL OR public.is_village_admin(p_village_id) IS DISTINCT FROM TRUE THEN
        RAISE EXCEPTION 'Village administrator access is required' USING ERRCODE = '42501';
    END IF;

    IF p_mode = 'payment' THEN
        RETURN QUERY
        SELECT p.id, c.donor_name, c.residence, p.amount, p.payment_date, p.receipt_number
        FROM public.village_commitment_payments p
        JOIN public.village_commitments c ON c.id = p.commitment_id AND c.village_id = p.village_id
        WHERE p.village_id = p_village_id AND NOT c.is_cancelled
          AND (p_after IS NULL OR p.id > p_after)
          AND NOT EXISTS (
              SELECT 1 FROM public.offline_receipt_donation_links l
              WHERE l.donation_payment_id = p.id AND l.is_active
          )
        ORDER BY p.id LIMIT 500;
    ELSIF p_mode = 'commitment' THEN
        RETURN QUERY
        SELECT c.id, c.donor_name, c.residence, c.committed_amount, NULL::date, NULL::text
        FROM public.village_commitments c
        WHERE c.village_id = p_village_id AND NOT c.is_cancelled
          AND (p_after IS NULL OR c.id > p_after)
        ORDER BY c.id LIMIT 500;
    ELSE
        RAISE EXCEPTION 'Invalid donation target mode';
    END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.list_paper_receipt_donation_targets(uuid,text,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_paper_receipt_donation_targets(uuid,text,uuid) TO authenticated;
COMMIT;
