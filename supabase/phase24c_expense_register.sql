BEGIN;
ALTER TABLE public.village_expenses ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Other';
CREATE OR REPLACE FUNCTION public.phase24_expense_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE a public.village_activities%ROWTYPE;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Expense records cannot be permanently deleted';
  END IF;
  SELECT * INTO a FROM public.village_activities
    WHERE id = NEW.activity_id AND village_id = NEW.village_id FOR SHARE;
  IF NOT FOUND OR a.deleted_at IS NOT NULL OR a.status = 'cancelled' THEN
    RAISE EXCEPTION 'Select a non-deleted, non-cancelled activity in the same village';
  END IF;
  IF NEW.expense_amount <= 0 OR NEW.amount_paid < 0 OR NEW.amount_paid > NEW.expense_amount THEN
    RAISE EXCEPTION 'Invalid expense or payment amount';
  END IF;
  IF NEW.status = 'cancelled' THEN
    IF NEW.amount_paid <> 0 THEN RAISE EXCEPTION 'Paid expenses cannot be cancelled'; END IF;
  ELSE
    NEW.status := CASE WHEN NEW.amount_paid = 0 THEN 'pending'
      WHEN NEW.amount_paid = NEW.expense_amount THEN 'paid' ELSE 'part_paid' END;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF NEW.village_id IS DISTINCT FROM OLD.village_id OR
       NEW.amount_paid < OLD.amount_paid OR
       (OLD.amount_paid > 0 AND NEW.activity_id IS DISTINCT FROM OLD.activity_id) THEN
      RAISE EXCEPTION 'Existing payments cannot be reduced or transferred';
    END IF;
  END IF;
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.phase24_expense_guard() FROM PUBLIC;
DROP TRIGGER IF EXISTS phase24_expense_guard ON public.village_expenses;
CREATE TRIGGER phase24_expense_guard BEFORE INSERT OR UPDATE OR DELETE ON public.village_expenses
FOR EACH ROW EXECUTE FUNCTION public.phase24_expense_guard();

CREATE OR REPLACE FUNCTION public.phase24_expense_audit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.village_audit_log (village_id,user_id,action,table_name,record_id,old_data,new_data)
  VALUES (NEW.village_id,auth.uid(),
    CASE WHEN TG_OP='INSERT' THEN 'insert'
         WHEN NEW.status='cancelled' AND OLD.status<>'cancelled' THEN 'cancel'
         WHEN NEW.status<>'cancelled' AND OLD.status='cancelled' THEN 'restore' ELSE 'update' END,
    'village_expenses',NEW.id::text,
    CASE WHEN TG_OP='INSERT' THEN NULL ELSE to_jsonb(OLD) END,to_jsonb(NEW));
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.phase24_expense_audit() FROM PUBLIC;
DROP TRIGGER IF EXISTS phase24_expense_audit ON public.village_expenses;
CREATE TRIGGER phase24_expense_audit AFTER INSERT OR UPDATE ON public.village_expenses
FOR EACH ROW EXECUTE FUNCTION public.phase24_expense_audit();
COMMIT;
