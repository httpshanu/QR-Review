'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, MapPin, Search, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';
import Logo from '@/components/Logo';
import businessConfig from '@/config/business-types.json';
import { Language } from '@/types';

export default function SignupPage() {
  const router = useRouter();
  const [placesQuery, setPlacesQuery] = useState('');
  const [placesSuggestions, setPlacesSuggestions] = useState<Array<{
    placeId: string;
    name: string;
    city: string;
    category: string;
    address: string;
    googleReviewLink: string;
  }>>([]);
  const [searching, setSearching] = useState(false);

  const [shopName, setShopName] = useState('');
  const [businessType, setBusinessType] = useState('restaurant');
  const [city, setCity] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [googleReviewLink, setGoogleReviewLink] = useState('');
  const [defaultLanguage, setDefaultLanguage] = useState<Language>('english');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePlacesSearch = async (val: string) => {
    setPlacesQuery(val);
    if (val.trim().length < 2) {
      setPlacesSuggestions([]);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/places/search?query=${encodeURIComponent(val)}`);
      const data = await res.json();
      if (data?.success && data?.places) {
        setPlacesSuggestions(data.places);
      }
    } catch {
      // ignore search error
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopName,
          businessType,
          city: city || 'Mumbai',
          ownerName,
          ownerPhone,
          ownerEmail,
          googleReviewLink,
          defaultLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data?.error || 'Could not complete signup');
        setLoading(false);
        return;
      }
      router.push('/owner');
      router.refresh();
    } catch {
      setError('Network error during signup');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 flex flex-col items-center justify-center">
      <div className="max-w-lg w-full bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 p-7 text-white text-center">
          <div className="mb-3 flex justify-center">
            <Logo variant="dark" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>14-Day Free Trial • No Card Required</span>
          </div>
          <h1 className="text-xl font-black tracking-tight">Launch Your QR Review Booster</h1>
          <p className="text-xs text-slate-400 mt-1">
            Get your counter QR standee link &amp; AI review generator in 30 seconds
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-7 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Google Places Search Auto-Fill */}
          <div className="bg-blue-50/70 border border-blue-200/80 rounded-2xl p-3">
            <label className="text-[11px] font-bold text-blue-900 flex items-center gap-1.5 mb-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              <span>Find Your Business on Google Maps (Optional)</span>
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={placesQuery}
                onChange={(e) => handlePlacesSearch(e.target.value)}
                placeholder="Search cafe, salon, clinic, restaurant..."
                className="w-full pl-8 pr-3 py-2 bg-white border border-blue-200 rounded-xl text-xs outline-none focus:border-blue-500"
              />
              {searching && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-blue-600 font-bold">
                  Searching...
                </span>
              )}
            </div>
            {placesSuggestions.length > 0 && (
              <div className="mt-2 bg-white border border-blue-200 rounded-xl shadow-md max-h-40 overflow-y-auto divide-y divide-slate-100">
                {placesSuggestions.map((p) => (
                  <button
                    key={p.placeId}
                    type="button"
                    onClick={() => {
                      setShopName(p.name);
                      setCity(p.city || 'Mumbai');
                      setBusinessType(p.category || 'restaurant');
                      setGoogleReviewLink(p.googleReviewLink);
                      setPlacesSuggestions([]);
                      setPlacesQuery('');
                    }}
                    className="w-full p-2 text-left hover:bg-blue-50 text-xs"
                  >
                    <div className="font-bold text-slate-900">{p.name}</div>
                    <div className="text-[10px] text-slate-500 truncate">{p.address}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Business Name *</label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. Spice Garden Cafe"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
              <select
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500 bg-white"
              >
                {businessConfig.categories.map((bt) => (
                  <option key={bt.id} value={bt.id}>
                    {bt.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mumbai"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Owner Name *</label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
              <input
                type="tel"
                required
                maxLength={10}
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="10-digit mobile"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email (Optional)</label>
              <input
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder="owner@business.com"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Review Language</label>
              <select
                value={defaultLanguage}
                onChange={(e) => setDefaultLanguage(e.target.value as Language)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500 bg-white"
              >
                <option value="english">English</option>
                <option value="hindi">Hindi (हिन्दी)</option>
                <option value="hinglish">Hinglish</option>
                <option value="marathi">Marathi (मराठी)</option>
                <option value="gujarati">Gujarati (ગુજરાતી)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Google Review Link (Optional)
              </label>
              <input
                type="url"
                value={googleReviewLink}
                onChange={(e) => setGoogleReviewLink(e.target.value)}
                placeholder="https://g.page/r/.../review"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2"
          >
            <span>{loading ? 'Creating your workspace...' : 'Start 14-Day Free Trial'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-center gap-4 text-[11px] text-slate-500 pt-1">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Instant QR Code
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Cancel Anytime
            </span>
          </div>
        </form>

        <div className="bg-slate-50 p-4 text-center border-t border-slate-100 text-xs text-slate-500">
          Already registered?{' '}
          <Link href="/owner/login" className="text-emerald-600 font-bold hover:underline">
            Owner Login
          </Link>
        </div>
      </div>
    </div>
  );
}
