import { customAlphabet } from 'nanoid';

// Unambiguous lowercase alphanumeric alphabet (excludes 0, o, 1, l, i)
const SLUG_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
const generateSlugId = customAlphabet(SLUG_ALPHABET, 8);

export function createPermanentSlug(): string {
  return generateSlugId();
}

/**
 * Add calendar months without overflowing past month-end (e.g. Jan 31 + 1m -> Feb 28/29).
 */
export function addMonthsSafe(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const originalDay = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDayOfTargetMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0
  ).getDate();
  result.setDate(Math.min(originalDay, lastDayOfTargetMonth));
  return result;
}

/**
 * Normalize an expiry timestamp to 23:59:59.999 IST of its IST calendar date.
 * IST is UTC+05:30.
 */
export function endOfDayIST(date: Date): Date {
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istShifted = new Date(date.getTime() + istOffsetMs);
  istShifted.setUTCHours(23, 59, 59, 999);
  return new Date(istShifted.getTime() - istOffsetMs);
}

/**
 * Compute renewal start, end (23:59:59 IST), and days remaining.
 */
export function computeSubscriptionPeriod(params: {
  planMonths: number;
  existingEndAt?: Date | null;
  renewFrom?: 'expiry' | 'today';
  now?: Date;
}): { startAt: Date; endAt: Date; daysRemaining: number } {
  const now = params.now ?? new Date();
  const useExistingExpiry =
    params.renewFrom !== 'today' &&
    params.existingEndAt &&
    params.existingEndAt.getTime() > now.getTime();

  const anchor = useExistingExpiry ? new Date(params.existingEndAt!) : new Date(now);
  const rawEnd = addMonthsSafe(anchor, params.planMonths);
  const endAt = endOfDayIST(rawEnd);
  const daysRemaining = Math.max(
    0,
    Math.ceil((endAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  );

  return {
    startAt: now,
    endAt,
    daysRemaining,
  };
}

export type ShopAccessState = 'ACTIVE' | 'EXPIRED' | 'DISABLED';

export interface ShopAccessInput {
  status: string;
  subscriptions?: Array<{
    status: string;
    endAt: Date | string;
  }>;
}

/**
 * Real-time access gate for /r/[slug] and review/AI endpoints.
 */
export function getShopAccess(
  shop: ShopAccessInput,
  now: Date = new Date()
): ShopAccessState {
  if (shop.status === 'disabled') {
    return 'DISABLED';
  }
  const latest = shop.subscriptions?.[0];
  if (!latest) {
    return 'EXPIRED';
  }
  if (latest.status !== 'active') {
    return 'EXPIRED';
  }
  const endAt = latest.endAt instanceof Date ? latest.endAt : new Date(latest.endAt);
  if (Number.isNaN(endAt.getTime()) || now.getTime() > endAt.getTime()) {
    return 'EXPIRED';
  }
  return 'ACTIVE';
}

const ALLOWED_GOOGLE_HOSTS = [
  'google.com',
  'www.google.com',
  'search.google.com',
  'maps.google.com',
  'g.page',
  'maps.app.goo.gl',
  'goo.gl',
];

/**
 * Validate a Google Review URL against trusted Google Maps / Review domains.
 */
export function validateGoogleReviewLink(rawUrl: string): {
  valid: boolean;
  normalized?: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: true, normalized: '' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Please enter a valid URL starting with https://' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, error: 'Google review link must use https://' };
  }

  const host = parsed.hostname.toLowerCase();
  const isGoogleHost = ALLOWED_GOOGLE_HOSTS.some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`)
  );

  if (!isGoogleHost) {
    return {
      valid: false,
      error:
        'Link must be a Google Maps / Review URL (google.com, g.page, maps.app.goo.gl, or goo.gl)',
    };
  }

  return { valid: true, normalized: parsed.toString() };
}

/**
 * True if the shop has a direct Google write-review / place link rather than a generic search fallback.
 */
export function isDirectGoogleReviewLink(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === 'https://search.google.com') return false;
  if (trimmed.includes('maps/search/?api=1&query=')) return false;
  if (trimmed.includes('sampleShortLink')) return false;
  return true;
}
