BEGIN;
CREATE TABLE IF NOT EXISTS public.village_portal_members (
 village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 is_active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(village_id,user_id)
);
ALTER TABLE public.village_portal_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.village_portal_members FROM PUBLIC,anon,authenticated;
-- Membership is maintained by an authorised database operator until admin management is implemented.
CREATE OR REPLACE FUNCTION public.phase28_member_village()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT v.id FROM public.villages v
 WHERE v.slug='bodabanda' AND v.is_active AND auth.uid() IS NOT NULL
 AND (public.is_village_admin(v.id) OR EXISTS(
 SELECT 1 FROM public.village_portal_members m WHERE m.village_id=v.id AND m.user_id=auth.uid() AND m.is_active))
 LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.phase28_member_village() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.phase28_member_village() TO authenticated;

CREATE OR REPLACE FUNCTION public.phase28_member_report(p_kind text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE vid uuid; payload jsonb;
BEGIN
 vid:=public.phase28_member_village();
 IF vid IS NULL THEN RAISE EXCEPTION 'Village membership required' USING ERRCODE='42501'; END IF;
 CASE p_kind
 WHEN 'commitments' THEN
 SELECT jsonb_agg(to_jsonb(x)) INTO payload FROM (
 SELECT id,donor_name,residence,commitment_date,committed_amount,is_cancelled,created_at
 FROM public.village_commitments WHERE village_id=vid AND NOT is_cancelled ORDER BY commitment_date,id) x;
 WHEN 'payments' THEN
 SELECT jsonb_agg(to_jsonb(x)) INTO payload FROM (
 SELECT p.id,p.commitment_id,p.payment_date,p.amount FROM public.village_commitment_payments p
 JOIN public.village_commitments c ON c.id=p.commitment_id AND c.village_id=p.village_id
 WHERE p.village_id=vid AND NOT c.is_cancelled ORDER BY p.payment_date,p.id) x;
 WHEN 'temple_accounts' THEN
 SELECT jsonb_agg(to_jsonb(x)) INTO payload FROM (
 SELECT id,person_name,residence,taken_date,principal_amount,monthly_interest_rate,status,
 interest_calculated_upto,settled_at,calculated_due_at_settlement,final_settlement_amount
 FROM public.temple_fund_accounts WHERE village_id=vid ORDER BY taken_date,id) x;
 WHEN 'temple_transactions' THEN
 SELECT jsonb_agg(to_jsonb(x)) INTO payload FROM (
 SELECT account_id,transaction_type,amount FROM public.temple_fund_transactions WHERE village_id=vid ORDER BY id) x;
 WHEN 'non_monetary' THEN
 SELECT jsonb_agg(to_jsonb(x)) INTO payload FROM (
 SELECT donor_name,category,description,quantity,received_quantity,unit,donation_date,
 CASE WHEN received_quantity>0 THEN received_date ELSE NULL END AS received_date
 FROM public.village_non_monetary_donations WHERE village_id=vid AND is_published AND deleted_at IS NULL ORDER BY donation_date,id) x;
 ELSE RAISE EXCEPTION 'Invalid report';
 END CASE;
 RETURN COALESCE(payload,'[]'::jsonb);
END;
$$;
REVOKE ALL ON FUNCTION public.phase28_member_report(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.phase28_member_report(text) TO authenticated;
COMMIT;
