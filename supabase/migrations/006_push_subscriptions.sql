-- Web Push subscriptions for business owners
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.barbershops(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_business_id
  ON public.push_subscriptions (business_id);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner can view own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Owner can view own push subscriptions"
  ON public.push_subscriptions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND auth.uid() = business_id);

DROP POLICY IF EXISTS "Owner can insert own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Owner can insert own push subscriptions"
  ON public.push_subscriptions
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND auth.uid() = business_id);

DROP POLICY IF EXISTS "Owner can update own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Owner can update own push subscriptions"
  ON public.push_subscriptions
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND auth.uid() = business_id)
  WITH CHECK (auth.uid() = user_id AND auth.uid() = business_id);

DROP POLICY IF EXISTS "Owner can delete own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Owner can delete own push subscriptions"
  ON public.push_subscriptions
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id AND auth.uid() = business_id);
