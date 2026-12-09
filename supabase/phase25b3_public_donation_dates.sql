BEGIN;
CREATE OR REPLACE FUNCTION public.get_bodabanda_public_non_monetary_dated()
RETURNS TABLE(donor_name text, category text, description text, quantity numeric, received_quantity numeric, unit text, donation_date date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $$
 SELECT n.donor_name,n.category,n.description,n.quantity,n.received_quantity,n.unit,n.donation_date
 FROM public.village_non_monetary_donations n
 JOIN public.villages v ON v.id=n.village_id
 WHERE v.slug='bodabanda' AND v.is_active IS TRUE AND n.is_published IS TRUE AND n.deleted_at IS NULL
 ORDER BY (n.category <> 'land'), n.donation_date, n.id
$$;
REVOKE ALL ON FUNCTION public.get_bodabanda_public_non_monetary_dated() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_bodabanda_public_non_monetary_dated() TO anon, authenticated;
COMMIT;
