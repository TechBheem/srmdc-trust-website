BEGIN;
CREATE TABLE IF NOT EXISTS public.village_admin_notifications (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 village_id uuid NOT NULL REFERENCES public.villages(id),
 event_type text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.village_admin_notifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.village_admin_notifications FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.village_admin_notifications TO authenticated;
DROP POLICY IF EXISTS phase26_notification_read ON public.village_admin_notifications;
CREATE POLICY phase26_notification_read ON public.village_admin_notifications FOR SELECT TO authenticated
 USING (auth.uid() IS NOT NULL AND public.is_village_admin(village_id));
CREATE INDEX IF NOT EXISTS phase26_notifications_village_id_idx ON public.village_admin_notifications(village_id,id DESC);
CREATE OR REPLACE FUNCTION public.phase26_notify_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE event_name text; n jsonb := to_jsonb(NEW); o jsonb;
BEGIN
 IF TG_OP='UPDATE' THEN o:=to_jsonb(OLD); END IF;
 CASE TG_TABLE_NAME
 WHEN 'village_commitments' THEN
   IF TG_OP='INSERT' THEN event_name:='commitment_added';
   ELSIF n->'is_cancelled' IS DISTINCT FROM o->'is_cancelled' THEN event_name:=CASE WHEN NEW.is_cancelled THEN 'commitment_deleted' ELSE 'commitment_restored' END; END IF;
 WHEN 'village_commitment_payments' THEN
   IF TG_OP='INSERT' THEN event_name:='donation_received'; END IF;
 WHEN 'village_non_monetary_donations' THEN
   IF TG_OP='INSERT' THEN event_name:='contribution_added';
   ELSIF n->'deleted_at' IS DISTINCT FROM o->'deleted_at' THEN event_name:=CASE WHEN NEW.deleted_at IS NULL THEN 'contribution_restored' ELSE 'contribution_deleted' END;
   ELSIF n->'received_quantity' IS DISTINCT FROM o->'received_quantity' THEN event_name:='contribution_receipt_changed'; END IF;
 WHEN 'village_expenses' THEN
   IF TG_OP='INSERT' THEN event_name:='expense_added';
   ELSIF n->'status' IS DISTINCT FROM o->'status' AND NEW.status='cancelled' THEN event_name:='expense_deleted';
   ELSIF o->>'status'='cancelled' AND NEW.status<>'cancelled' THEN event_name:='expense_restored';
   ELSIF n->'amount_paid' IS DISTINCT FROM o->'amount_paid' THEN event_name:='expense_payment_changed'; END IF;
 WHEN 'village_activities' THEN
   IF TG_OP='INSERT' THEN event_name:='activity_added';
   ELSIF n->'deleted_at' IS DISTINCT FROM o->'deleted_at' THEN event_name:=CASE WHEN NEW.deleted_at IS NULL THEN 'activity_restored' ELSE 'activity_deleted' END;
   ELSIF n->'status' IS DISTINCT FROM o->'status' THEN event_name:='activity_status_changed'; END IF;
 ELSE NULL;
 END CASE;
 IF event_name IS NOT NULL THEN
  INSERT INTO public.village_admin_notifications(village_id,event_type) VALUES(NEW.village_id,event_name);
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.phase26_notify_change() FROM PUBLIC;
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['village_commitments','village_commitment_payments','village_non_monetary_donations','village_expenses','village_activities'] LOOP
 EXECUTE format('DROP TRIGGER IF EXISTS phase26_notify_change ON public.%I',t);
 EXECUTE format('CREATE TRIGGER phase26_notify_change AFTER INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.phase26_notify_change()',t);
 END LOOP;
END; $$;
COMMIT;
