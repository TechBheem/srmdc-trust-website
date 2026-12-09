BEGIN;
ALTER TABLE public.village_non_monetary_donations
 ADD COLUMN IF NOT EXISTS received_date date;
CREATE OR REPLACE FUNCTION public.get_bodabanda_public_non_monetary_received()
RETURNS TABLE(donor_name text, category text, description text, quantity numeric, received_quantity numeric, unit text, donation_date date, received_date date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $$
 SELECT n.donor_name,n.category,n.description,n.quantity,n.received_quantity,n.unit,n.donation_date,
 CASE WHEN n.received_quantity>0 THEN n.received_date ELSE NULL END
 FROM public.village_non_monetary_donations n
 JOIN public.villages v ON v.id=n.village_id
 WHERE v.slug='bodabanda' AND v.is_active IS TRUE AND n.is_published IS TRUE AND n.deleted_at IS NULL
 ORDER BY (n.category <> 'land'), n.donation_date, n.id
$$;
REVOKE ALL ON FUNCTION public.get_bodabanda_public_non_monetary_received() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_bodabanda_public_non_monetary_received() TO anon, authenticated;
COMMIT;
