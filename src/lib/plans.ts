export interface PlanSpec {
  months: 3 | 6 | 8 | 12;
  priceInr: number;
  badge: string;
  popular: boolean;
  days: number;
}

export const SUBSCRIPTION_PLANS: readonly PlanSpec[] = [
  { months: 3, priceInr: 2699, badge: 'Starter', popular: false, days: 90 },
  { months: 6, priceInr: 4999, badge: 'Most Popular', popular: true, days: 180 },
  { months: 8, priceInr: 6499, badge: 'Value Pack', popular: false, days: 240 },
  { months: 12, priceInr: 8999, badge: 'Best Value', popular: false, days: 365 },
] as const;

export const TRIAL_DAYS = 14;

export function getPlanPrice(months: number): number | null {
  const plan = SUBSCRIPTION_PLANS.find((p) => p.months === months);
  return plan ? plan.priceInr : null;
}

export function computeDaysRemaining(endAt: Date, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((endAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
}
