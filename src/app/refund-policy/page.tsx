import Link from 'next/link';
import Logo from '@/components/Logo';

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 py-12 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 space-y-6">
        <Link href="/" className="inline-block">
          <Logo variant="light" />
        </Link>
        <h1 className="text-2xl font-black text-slate-900">Refund &amp; Cancellation Policy</h1>
        <p className="text-xs text-slate-500">Last updated: December 2026</p>
        <div className="space-y-4 text-sm leading-relaxed text-slate-600">
          <p>
            New accounts receive a 14-day free trial to evaluate QR standee scanning and AI review
            assistance before purchasing a paid plan.
          </p>
          <p>
            Paid subscriptions can be cancelled anytime before renewal. For duplicate charges or
            billing errors within 7 days of payment, contact support with your invoice number for a
            full refund to the original payment method within 5–7 business days.
          </p>
        </div>
        <Link href="/" className="inline-block text-xs font-bold text-emerald-600 hover:underline">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}
