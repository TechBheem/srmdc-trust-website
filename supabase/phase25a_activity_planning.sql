BEGIN;
ALTER TABLE public.village_activities
 ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'other',
 ADD COLUMN IF NOT EXISTS end_date date,
 ADD COLUMN IF NOT EXISTS estimated_budget numeric(14,2),
 ADD COLUMN IF NOT EXISTS progress_percent integer NOT NULL DEFAULT 0;
ALTER TABLE public.village_activities DROP CONSTRAINT IF EXISTS village_activities_status_check;
ALTER TABLE public.village_activities ADD CONSTRAINT village_activities_status_check
 CHECK (status IN ('planned','active','completed','on_hold','cancelled'));
ALTER TABLE public.village_activities ADD CONSTRAINT phase25a_category_check
 CHECK (category IN ('construction','festival','development','charity','education','health','other'));
ALTER TABLE public.village_activities ADD CONSTRAINT phase25a_dates_check
 CHECK (end_date IS NULL OR (activity_date IS NOT NULL AND end_date >= activity_date));
ALTER TABLE public.village_activities ADD CONSTRAINT phase25a_budget_check
 CHECK (estimated_budget IS NULL OR estimated_budget >= 0);
ALTER TABLE public.village_activities ADD CONSTRAINT phase25a_progress_check
 CHECK (progress_percent BETWEEN 0 AND 100);
CREATE INDEX IF NOT EXISTS phase25a_expense_activity_idx ON public.village_expenses(village_id,activity_id);
COMMIT;
