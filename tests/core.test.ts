import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addMonthsSafe,
  computeSubscriptionPeriod,
  createPermanentSlug,
  endOfDayIST,
  getShopAccess,
  isDirectGoogleReviewLink,
  validateGoogleReviewLink,
} from '../src/lib/subscription';
import { normalizeIndianPhone } from '../src/lib/phone';
import { getPlanPrice } from '../src/lib/plans';
import { sanitizeAiText } from '../src/lib/ai';

describe('subscription domain helpers', () => {
  it('clamps month-end additions safely without rolling into next month', () => {
    const jan31 = new Date('2026-01-31T10:00:00.000Z');
    const feb = addMonthsSafe(jan31, 1);
    assert.equal(feb.getMonth(), 1); // February (0-indexed)
    assert.equal(feb.getDate(), 28);

    const leapFeb = addMonthsSafe(new Date('2024-01-31T10:00:00.000Z'), 1);
    assert.equal(leapFeb.getMonth(), 1);
    assert.equal(leapFeb.getDate(), 29);
  });

  it('sets endOfDayIST to 23:59:59.999 IST (18:29:59.999 UTC)', () => {
    const input = new Date('2026-06-15T10:00:00.000Z'); // 15:30 IST
    const end = endOfDayIST(input);
    assert.equal(end.toISOString(), '2026-06-15T18:29:59.999Z');
  });

  it('computes renewal from existing expiry when active and from today when requested', () => {
    const now = new Date('2026-06-01T10:00:00.000Z');
    const activeExpiry = new Date('2026-06-11T18:29:59.999Z');

    const extended = computeSubscriptionPeriod({
      planMonths: 3,
      existingEndAt: activeExpiry,
      renewFrom: 'expiry',
      now,
    });
    assert.ok(extended.daysRemaining > 90);

    const fresh = computeSubscriptionPeriod({
      planMonths: 3,
      existingEndAt: activeExpiry,
      renewFrom: 'today',
      now,
    });
    assert.ok(fresh.daysRemaining <= 93 && fresh.daysRemaining >= 90);
  });

  it('evaluates getShopAccess accurately for active, expired, missing sub, and disabled', () => {
    const now = new Date('2026-06-10T12:00:00.000Z');

    assert.equal(
      getShopAccess({ status: 'disabled', subscriptions: [{ status: 'active', endAt: new Date('2026-12-01') }] }, now),
      'DISABLED'
    );
    assert.equal(getShopAccess({ status: 'active', subscriptions: [] }, now), 'EXPIRED');
    assert.equal(
      getShopAccess({ status: 'active', subscriptions: [{ status: 'active', endAt: new Date('2026-06-09T18:29:59.999Z') }] }, now),
      'EXPIRED'
    );
    assert.equal(
      getShopAccess({ status: 'active', subscriptions: [{ status: 'active', endAt: new Date('2026-06-11T18:29:59.999Z') }] }, now),
      'ACTIVE'
    );
  });

  it('generates 8-char unambiguous lowercase permanent slugs', () => {
    const slug = createPermanentSlug();
    assert.equal(slug.length, 8);
    assert.match(slug, /^[23456789abcdefghjkmnpqrstuvwxyz]{8}$/);
  });

  it('validates Google Review URLs and detects generic search fallbacks', () => {
    assert.equal(validateGoogleReviewLink('').valid, true);
    assert.equal(
      validateGoogleReviewLink('https://search.google.com/local/writereview?placeid=abc').valid,
      true
    );
    assert.equal(validateGoogleReviewLink('https://g.page/r/xyz/review').valid, true);
    assert.equal(validateGoogleReviewLink('https://maps.app.goo.gl/xyz').valid, true);
    assert.equal(validateGoogleReviewLink('https://evil.example.com/phish').valid, false);

    assert.equal(
      isDirectGoogleReviewLink('https://www.google.com/maps/search/?api=1&query=Cafe'),
      false
    );
    assert.equal(
      isDirectGoogleReviewLink('https://search.google.com/local/writereview?placeid=123'),
      true
    );
  });
});

describe('phone, plans, and AI sanitizer', () => {
  it('normalizes valid Indian mobile numbers to E.164', () => {
    assert.equal(normalizeIndianPhone('9876543210'), '+919876543210');
    assert.equal(normalizeIndianPhone('+91 98765-43210'), '+919876543210');
    assert.equal(normalizeIndianPhone('09876543210'), '+919876543210');
    assert.equal(normalizeIndianPhone('1234567890'), null);
  });

  it('returns correct INR plan pricing', () => {
    assert.equal(getPlanPrice(3), 2699);
    assert.equal(getPlanPrice(6), 4999);
    assert.equal(getPlanPrice(8), 6499);
    assert.equal(getPlanPrice(12), 8999);
    assert.equal(getPlanPrice(5), null);
  });

  it('sanitizes AI quotes and preambles', () => {
    const cleaned = sanitizeAiText('Here is a review: **"Great food and friendly staff!"**');
    assert.equal(cleaned, 'Great food and friendly staff!');
  });
});
