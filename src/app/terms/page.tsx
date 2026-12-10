import Link from 'next/link';
import Logo from '@/components/Logo';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 py-12 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 space-y-6">
        <Link href="/" className="inline-block">
          <Logo variant="light" />
        </Link>
        <h1 className="text-2xl font-black text-slate-900">Terms of Service</h1>
        <p className="text-xs text-slate-500">Last updated: December 2026</p>
        <div className="space-y-4 text-sm leading-relaxed text-slate-600">
          <p>
            By creating a QR Review Booster account, you agree to collect authentic feedback from
            real customers who visited your business and comply with Google Maps review policies.
          </p>
          <p>
            Subscriptions are billed in INR for 3, 6, 8, or 12-month terms after any applicable
            14-day free trial. Expired or disabled shop links pause QR collection until renewed.
          </p>
        </div>
        <Link href="/" className="inline-block text-xs font-bold text-emerald-600 hover:underline">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}
