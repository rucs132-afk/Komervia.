export interface SubscriptionStateInput {
  subscription_status?: string | null;
  trial_ends_at?: string | null;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Returns true only if the business has an active paid subscription
 * OR its 14-day free trial has not expired yet.
 */
export function isSubscriptionActiveOrTrialing(
  business: SubscriptionStateInput,
  nowMs: number = Date.now()
): boolean {
  const status = business.subscription_status ?? "trialing";

  if (status === "active") {
    return true;
  }

  if (status === "canceled" || status === "past_due") {
    return false;
  }

  if (!business.trial_ends_at) {
    return true;
  }

  const trialEndsAtMs = new Date(business.trial_ends_at).getTime();
  if (!Number.isFinite(trialEndsAtMs)) {
    return true;
  }

  return trialEndsAtMs > nowMs;
}

export function getTrialDaysRemaining(
  trialEndsAt: string | null | undefined,
  nowMs: number = Date.now()
): number {
  if (!trialEndsAt) {
    return 14;
  }
  const trialEndsAtMs = new Date(trialEndsAt).getTime();
  if (!Number.isFinite(trialEndsAtMs)) {
    return 14;
  }
  return Math.max(0, Math.ceil((trialEndsAtMs - nowMs) / MS_PER_DAY));
}
