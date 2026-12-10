BEGIN;
ALTER TABLE public.village_admin_notifications ADD COLUMN IF NOT EXISTS record_id uuid, ADD COLUMN IF NOT EXISTS record_type text;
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
  INSERT INTO public.village_admin_notifications(village_id,event_type,record_id,record_type) VALUES(NEW.village_id,event_name,NEW.id,TG_TABLE_NAME);
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.phase26_notify_change() FROM PUBLIC,anon,authenticated;

-- Gallery upload / publication alerts. No approval is performed by a notification.
CREATE OR REPLACE FUNCTION public.phase28_media_alert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  INSERT INTO public.village_admin_notifications(village_id,event_type,record_id,record_type)
  VALUES(NEW.village_id,CASE WHEN TG_TABLE_NAME='village_gallery_media' THEN 'media_added' ELSE 'document_added' END,NEW.id,TG_TABLE_NAME);
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.phase28_media_alert() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS phase28_media_alert ON public.village_gallery_media;
CREATE TRIGGER phase28_media_alert AFTER INSERT ON public.village_gallery_media FOR EACH ROW EXECUTE FUNCTION public.phase28_media_alert();
DROP TRIGGER IF EXISTS phase28_media_alert ON public.village_documents;
CREATE TRIGGER phase28_media_alert AFTER INSERT ON public.village_documents FOR EACH ROW EXECUTE FUNCTION public.phase28_media_alert();
COMMIT;
NOTIFY pgrst,'reload schema';
