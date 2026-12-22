BEGIN;

ALTER TABLE public.village_documents
  ADD COLUMN IF NOT EXISTS member_published boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.village_member_documents()
RETURNS TABLE (title text, category text, document_date date, description text, object_path text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT d.title, d.category, d.document_date, d.description, d.storage_path
  FROM public.village_documents d
  WHERE d.village_id = public.phase28_member_village()
    AND d.member_published AND d.is_published AND d.deleted_at IS NULL
    AND split_part(d.storage_path, '/', 1) = d.village_id::text
  ORDER BY d.document_date DESC NULLS LAST, d.title, d.id;
$$;

CREATE OR REPLACE FUNCTION public.can_read_village_document(p_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.village_documents d
    WHERE d.village_id = public.phase28_member_village()
      AND d.member_published AND d.is_published AND d.deleted_at IS NULL
      AND split_part(d.storage_path, '/', 1) = d.village_id::text
      AND d.storage_path = p_path
  );
$$;

REVOKE ALL ON FUNCTION public.village_member_documents(), public.can_read_village_document(text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.village_member_documents(), public.can_read_village_document(text)
  TO authenticated;

DROP POLICY IF EXISTS village_member_document_read ON storage.objects;
CREATE POLICY village_member_document_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'village-records-private' AND public.can_read_village_document(name));

NOTIFY pgrst, 'reload schema';
COMMIT;
