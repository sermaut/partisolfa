GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_reviews TO authenticated;
GRANT ALL ON public.task_reviews TO service_role;

ALTER TABLE public.task_reviews
  DROP CONSTRAINT task_reviews_user_id_fkey;

CREATE INDEX IF NOT EXISTS task_reviews_user_id_idx
  ON public.task_reviews (user_id);

DROP POLICY IF EXISTS "Users read own reviews" ON public.task_reviews;
DROP POLICY IF EXISTS "Admins read all reviews" ON public.task_reviews;
DROP POLICY IF EXISTS "Users review own completed tasks" ON public.task_reviews;
DROP POLICY IF EXISTS "Users edit own reviews" ON public.task_reviews;
DROP POLICY IF EXISTS "Only admins delete reviews" ON public.task_reviews;

CREATE POLICY "Owners and admins read reviews"
  ON public.task_reviews
  FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

CREATE POLICY "Users review own completed tasks"
  ON public.task_reviews
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1
      FROM public.tasks
      WHERE tasks.id = task_id
        AND tasks.user_id = (select auth.uid())
        AND tasks.status = 'completed'::public.task_status
    )
  );

CREATE POLICY "Users edit own reviews"
  ON public.task_reviews
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1
      FROM public.tasks
      WHERE tasks.id = task_id
        AND tasks.user_id = (select auth.uid())
        AND tasks.status = 'completed'::public.task_status
    )
  );

CREATE POLICY "Only admins delete reviews"
  ON public.task_reviews
  FOR DELETE
  TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));