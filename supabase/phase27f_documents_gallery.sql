BEGIN;
-- Existing registers retained. New files remain private until a separate public release.
ALTER TABLE public.village_documents ADD COLUMN IF NOT EXISTS activity_id uuid REFERENCES public.village_activities(id), ADD COLUMN IF NOT EXISTS deleted_at timestamptz, ADD COLUMN IF NOT EXISTS storage_path text;
ALTER TABLE public.village_gallery_events ADD COLUMN IF NOT EXISTS activity_id uuid REFERENCES public.village_activities(id), ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE public.village_gallery_media ADD COLUMN IF NOT EXISTS deleted_at timestamptz, ADD COLUMN IF NOT EXISTS storage_path text, ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.village_documents ALTER COLUMN is_published SET DEFAULT false;
ALTER TABLE public.village_gallery_events ALTER COLUMN is_published SET DEFAULT false;
ALTER TABLE public.village_gallery_media ALTER COLUMN is_published SET DEFAULT false;
CREATE OR REPLACE FUNCTION public.phase27f_register_guard() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF TG_OP='UPDATE' AND OLD.village_id IS DISTINCT FROM NEW.village_id THEN RAISE EXCEPTION 'Village cannot be changed'; END IF;
 IF TG_TABLE_NAME IN ('village_documents','village_gallery_events') THEN
   IF NEW.activity_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.village_activities a WHERE a.id=NEW.activity_id AND a.village_id=NEW.village_id) THEN RAISE EXCEPTION 'Invalid activity'; END IF;
 ELSE
   IF NOT EXISTS(SELECT 1 FROM public.village_gallery_events e WHERE e.id=NEW.event_id AND e.village_id=NEW.village_id) THEN RAISE EXCEPTION 'Invalid gallery event'; END IF;
 END IF;
 IF TG_TABLE_NAME IN ('village_documents','village_gallery_media') THEN
   IF NEW.storage_path IS NOT NULL AND split_part(NEW.storage_path,'/',1)<>NEW.village_id::text THEN RAISE EXCEPTION 'Invalid storage path'; END IF;
 END IF;
 NEW.updated_at=clock_timestamp();
 RETURN NEW;
END; $$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['village_documents','village_gallery_events','village_gallery_media'] LOOP
 EXECUTE format('DROP TRIGGER IF EXISTS phase27f_register_guard ON public.%I',t);
 EXECUTE format('CREATE TRIGGER phase27f_register_guard BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.phase27f_register_guard()',t);
 END LOOP;
END $$;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES ('village-records-private','village-records-private',false,20971520,ARRAY['application/pdf','image/jpeg','image/png','image/webp','video/mp4','video/webm'])
ON CONFLICT(id) DO NOTHING;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM storage.buckets WHERE id='village-records-private' AND public) THEN RAISE EXCEPTION 'Records bucket must be private'; END IF; END $$;
-- No public read or overwrite/delete policy. Files persist for restoration.
DROP POLICY IF EXISTS phase27f_storage_read ON storage.objects;
CREATE POLICY phase27f_storage_read ON storage.objects FOR SELECT TO authenticated
USING(bucket_id='village-records-private' AND EXISTS(SELECT 1 FROM public.villages v WHERE v.id::text=split_part(storage.objects.name,'/',1) AND public.is_village_admin(v.id)));
DROP POLICY IF EXISTS phase27f_storage_insert ON storage.objects;
CREATE POLICY phase27f_storage_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK(bucket_id='village-records-private' AND EXISTS(SELECT 1 FROM public.villages v WHERE v.id::text=split_part(storage.objects.name,'/',1) AND public.is_village_admin(v.id)));
-- The previous broad table grants are narrowed for irreversible deletion.
REVOKE DELETE ON public.village_documents,public.village_gallery_events,public.village_gallery_media FROM authenticated,anon;
COMMIT;
