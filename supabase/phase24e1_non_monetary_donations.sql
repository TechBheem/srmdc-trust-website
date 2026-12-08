BEGIN;
CREATE TABLE IF NOT EXISTS public.village_non_monetary_donations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 village_id uuid NOT NULL REFERENCES public.villages(id),
 donor_name text NOT NULL CHECK (length(trim(donor_name)) BETWEEN 1 AND 200),
 category text NOT NULL CHECK (category IN ('land','materials','gold_silver','idols','equipment','food','labour','services','other')),
 description text NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 1000),
 quantity numeric(14,3) NOT NULL CHECK (quantity > 0),
 unit text NOT NULL CHECK (length(trim(unit)) BETWEEN 1 AND 50),
 received_quantity numeric(14,3) NOT NULL DEFAULT 0 CHECK (received_quantity >= 0 AND received_quantity <= quantity),
 donation_date date NOT NULL DEFAULT CURRENT_DATE,
 estimated_value numeric(14,2) CHECK (estimated_value >= 0),
 survey_number text CHECK (length(survey_number)<=200),
 registration_reference text CHECK (length(registration_reference)<=200),
 notes text CHECK (length(notes)<=4000),
 is_published boolean NOT NULL DEFAULT false,
 deleted_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.village_non_monetary_donations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.village_non_monetary_donations FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.village_non_monetary_donations TO authenticated;
DROP POLICY IF EXISTS non_monetary_admin_read ON public.village_non_monetary_donations;
CREATE POLICY non_monetary_admin_read ON public.village_non_monetary_donations FOR SELECT TO authenticated USING (public.is_village_admin(village_id));
DROP POLICY IF EXISTS non_monetary_admin_insert ON public.village_non_monetary_donations;
CREATE POLICY non_monetary_admin_insert ON public.village_non_monetary_donations FOR INSERT TO authenticated WITH CHECK (public.is_village_admin(village_id));
DROP POLICY IF EXISTS non_monetary_admin_update ON public.village_non_monetary_donations;
CREATE POLICY non_monetary_admin_update ON public.village_non_monetary_donations FOR UPDATE TO authenticated USING (public.is_village_admin(village_id)) WITH CHECK (public.is_village_admin(village_id));
CREATE INDEX IF NOT EXISTS idx_non_monetary_village ON public.village_non_monetary_donations(village_id);
CREATE OR REPLACE FUNCTION public.phase24e_non_monetary_guard() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF TG_OP='UPDATE' THEN
  IF NEW.village_id IS DISTINCT FROM OLD.village_id THEN RAISE EXCEPTION 'Village cannot be changed'; END IF;
 END IF;
 NEW.updated_at=clock_timestamp();
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.phase24e_non_monetary_guard() FROM PUBLIC;
DROP TRIGGER IF EXISTS phase24e_guard ON public.village_non_monetary_donations;
CREATE TRIGGER phase24e_guard BEFORE UPDATE ON public.village_non_monetary_donations FOR EACH ROW EXECUTE FUNCTION public.phase24e_non_monetary_guard();
CREATE OR REPLACE FUNCTION public.phase24e_non_monetary_audit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 INSERT INTO public.village_audit_log(village_id,user_id,action,table_name,record_id,old_data,new_data)
 VALUES(NEW.village_id,auth.uid(),CASE WHEN TG_OP='INSERT' THEN 'insert' WHEN NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN 'soft_delete' WHEN NEW.deleted_at IS NULL AND OLD.deleted_at IS NOT NULL THEN 'restore' ELSE 'update' END,'village_non_monetary_donations',NEW.id::text,CASE WHEN TG_OP='INSERT' THEN NULL ELSE to_jsonb(OLD) END,to_jsonb(NEW));
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.phase24e_non_monetary_audit() FROM PUBLIC;
DROP TRIGGER IF EXISTS phase24e_audit ON public.village_non_monetary_donations;
CREATE TRIGGER phase24e_audit AFTER INSERT OR UPDATE ON public.village_non_monetary_donations FOR EACH ROW EXECUTE FUNCTION public.phase24e_non_monetary_audit();
COMMIT;
