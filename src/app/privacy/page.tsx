import Link from 'next/link';
import Logo from '@/components/Logo';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 py-12 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 space-y-6">
        <Link href="/" className="inline-block">
          <Logo variant="light" />
        </Link>
        <h1 className="text-2xl font-black text-slate-900">Privacy Policy</h1>
        <p className="text-xs text-slate-500">Last updated: December 2026</p>
        <div className="space-y-4 text-sm leading-relaxed text-slate-600">
          <p>
            QR Review Booster collects business contact information (business name, owner name,
            phone number, optional email, and public Google Maps link) solely to provide QR review
            collection, standee generation, and subscription management services.
          </p>
          <p>
            Customer scan analytics store hashed IP addresses for rate limiting and aggregate
            conversion metrics without selling personal data to third parties.
          </p>
          <p>
            Payment transactions are processed securely through Razorpay. We do not store raw card
            or UPI PIN credentials on our servers.
          </p>
        </div>
        <Link href="/" className="inline-block text-xs font-bold text-emerald-600 hover:underline">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}
