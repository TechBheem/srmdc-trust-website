BEGIN;
CREATE OR REPLACE FUNCTION public.phase24f_commitment_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Use the Recycle Bin instead of permanent deletion'; END IF;
 IF NEW.is_cancelled IS DISTINCT FROM OLD.is_cancelled THEN
  IF EXISTS (SELECT 1 FROM public.village_commitment_payments WHERE commitment_id=OLD.id) THEN
   RAISE EXCEPTION 'Commitment has linked payments; use the payment correction workflow';
  END IF;
  NEW.updated_at=clock_timestamp();
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.phase24f_commitment_guard() FROM PUBLIC;
DROP TRIGGER IF EXISTS phase24f_commitment_guard ON public.village_commitments;
CREATE TRIGGER phase24f_commitment_guard BEFORE UPDATE OR DELETE ON public.village_commitments FOR EACH ROW EXECUTE FUNCTION public.phase24f_commitment_guard();

CREATE OR REPLACE FUNCTION public.phase24f_payment_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE cancelled boolean; parent_village uuid;
BEGIN
 SELECT is_cancelled,village_id INTO cancelled,parent_village
 FROM public.village_commitments WHERE id=NEW.commitment_id FOR SHARE;
 IF NOT FOUND OR cancelled OR parent_village IS DISTINCT FROM NEW.village_id THEN
  RAISE EXCEPTION 'Payment requires an active commitment in the same village';
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.phase24f_payment_guard() FROM PUBLIC;
DROP TRIGGER IF EXISTS phase24f_payment_guard ON public.village_commitment_payments;
CREATE TRIGGER phase24f_payment_guard BEFORE INSERT OR UPDATE OF commitment_id,village_id ON public.village_commitment_payments FOR EACH ROW EXECUTE FUNCTION public.phase24f_payment_guard();

CREATE OR REPLACE FUNCTION public.phase24f_commitment_audit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 INSERT INTO public.village_audit_log(village_id,user_id,action,table_name,record_id,old_data,new_data)
 VALUES(NEW.village_id,auth.uid(),CASE WHEN NEW.is_cancelled THEN 'soft_delete' ELSE 'restore' END,'village_commitments',NEW.id::text,to_jsonb(OLD),to_jsonb(NEW));
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.phase24f_commitment_audit() FROM PUBLIC;
DROP TRIGGER IF EXISTS phase24f_commitment_audit ON public.village_commitments;
CREATE TRIGGER phase24f_commitment_audit AFTER UPDATE ON public.village_commitments FOR EACH ROW WHEN (OLD.is_cancelled IS DISTINCT FROM NEW.is_cancelled) EXECUTE FUNCTION public.phase24f_commitment_audit();
COMMIT;
