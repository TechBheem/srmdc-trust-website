BEGIN;
ALTER TABLE public.village_activities ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
CREATE OR REPLACE FUNCTION public.phase24_activity_deletion_audit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
    IF NEW.deleted_at IS NOT NULL THEN NEW.deleted_at := now(); END IF;
    NEW.updated_at := now();
    INSERT INTO public.village_audit_log
      (village_id,user_id,action,table_name,record_id,old_data,new_data)
    VALUES (NEW.village_id,auth.uid(),
      CASE WHEN NEW.deleted_at IS NULL THEN 'restore' ELSE 'soft_delete' END,
      'village_activities',NEW.id::text,
      jsonb_build_object('deleted_at',OLD.deleted_at),
      jsonb_build_object('deleted_at',NEW.deleted_at));
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.phase24_activity_deletion_audit() FROM PUBLIC;
DROP TRIGGER IF EXISTS phase24_activity_deletion_audit ON public.village_activities;
CREATE TRIGGER phase24_activity_deletion_audit BEFORE UPDATE OF deleted_at ON public.village_activities
FOR EACH ROW EXECUTE FUNCTION public.phase24_activity_deletion_audit();
COMMIT;
