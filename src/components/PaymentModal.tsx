'use client';

import React, { useState } from 'react';
import {
  CreditCard,
  CheckCircle2,
  X,
  IndianRupee,
  ShieldCheck,
  Zap,
  ArrowRight,
  Sparkles,
  Smartphone,
  Building2,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  shopId: string;
  shopName: string;
  currentPlanMonths?: number;
  onPaymentSuccess?: (newPlanMonths: number) => void;
}

const PLANS = [
  { months: 3, price: 2699, badge: 'Starter', popular: false, days: 90 },
  { months: 6, price: 4999, badge: 'Most Popular', popular: true, days: 180 },
  { months: 8, price: 6499, badge: 'Value Pack', popular: false, days: 240 },
  { months: 12, price: 8999, badge: 'Best Value', popular: false, days: 365 },
];

export default function PaymentModal({
  isOpen,
  onClose,
  shopId,
  shopName,
  currentPlanMonths = 6,
  onPaymentSuccess,
}: PaymentModalProps) {
  const [selectedMonths, setSelectedMonths] = useState<number>(currentPlanMonths || 6);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [upiId, setUpiId] = useState('shopowner@upi');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [invoiceId, setInvoiceId] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentPlan = PLANS.find((p) => p.months === selectedMonths) || PLANS[1];

  const loadRazorpayScript = (): Promise<boolean> => {
    if (typeof window !== 'undefined' && (window as unknown as { Razorpay?: unknown }).Razorpay) {
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const completeVerification = async (payload: {
    orderId: string;
    gatewayOrderId?: string;
    gatewayPaymentId?: string;
    signature?: string;
  }) => {
    const verifyRes = await fetch('/api/payment/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        shopId,
      }),
    });

    const verifyData = await verifyRes.json();
    setIsProcessing(false);
    if (!verifyRes.ok || !verifyData.success) {
      setErrorMessage(verifyData?.error || 'Payment verification failed');
      return;
    }

    setErrorMessage(null);
    setIsSuccess(true);
    setInvoiceId(verifyData.invoiceNumber || `INV-${Date.now().toString(36).toUpperCase()}`);
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });

    if (onPaymentSuccess) {
      onPaymentSuccess(selectedMonths);
    }
  };

  const handlePay = async () => {
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopId,
          planMonths: selectedMonths,
        }),
      });

      const orderData = await res.json();
      if (!res.ok || !orderData?.success || !orderData?.order?.id) {
        setIsProcessing(false);
        setErrorMessage(orderData?.error || 'Could not initialize payment order');
        return;
      }

      const orderId: string = orderData.order.id;
      const gatewayOrderId: string | undefined = orderData.order.gatewayOrderId;

      if (orderData.mode === 'razorpay') {
        const loaded = await loadRazorpayScript();
        const RazorpayCtor = (window as unknown as {
          Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
        }).Razorpay;

        if (!loaded || !RazorpayCtor) {
          setIsProcessing(false);
          setErrorMessage('Unable to load Razorpay Checkout. Check your network connection.');
          return;
        }

        const rzp = new RazorpayCtor({
          key: orderData.order.key,
          amount: orderData.order.amount * 100,
          currency: orderData.order.currency || 'INR',
          name: 'QR Review Booster',
          description: `${selectedMonths} Months Subscription - ${shopName}`,
          order_id: gatewayOrderId,
          prefill: {
            contact: orderData.order.ownerPhone || '',
            email: orderData.order.ownerEmail || '',
          },
          handler: async (response: {
            razorpay_payment_id: string;
            razorpay_order_id: string;
            razorpay_signature: string;
          }) => {
            await completeVerification({
              orderId,
              gatewayOrderId: response.razorpay_order_id,
              gatewayPaymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
          },
          modal: {
            ondismiss: () => setIsProcessing(false),
          },
        });
        rzp.open();
        return;
      }

      // Development simulated mode (only allowed server-side when RAZORPAY_KEY_SECRET is unset in dev)
      await completeVerification({
        orderId,
        gatewayOrderId,
        gatewayPaymentId: `pay_sim_${Date.now()}`,
      });
    } catch (e) {
      console.error('Payment error:', e);
      setIsProcessing(false);
      setErrorMessage('Payment processing failed. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl relative my-6">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {!isSuccess ? (
          <>
            {/* Header */}
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold mb-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>100% Secure Checkout • Instant Activation</span>
              </div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                Renew Subscription for {shopName}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select your preferred duration. Tabletop QR scanner stays active without interruption.
              </p>
            </div>

            {/* Plan Selector Grid */}
            <div className="grid grid-cols-2 gap-2.5 mb-5">
              {PLANS.map((plan) => {
                const isSelected = selectedMonths === plan.months;
                return (
                  <button
                    key={plan.months}
                    type="button"
                    onClick={() => setSelectedMonths(plan.months)}
                    className={`p-3.5 rounded-2xl border-2 text-left transition-all relative ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/60 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    {plan.popular && (
                      <span className="absolute -top-2.5 right-3 bg-emerald-600 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full shadow-xs">
                        Popular
                      </span>
                    )}
                    <div className="text-xs font-bold text-slate-600">{plan.months} Months</div>
                    <div className="text-lg font-black text-slate-900 mt-0.5">
                      ₹{plan.price.toLocaleString('en-IN')}
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium">
                      Valid for {plan.days} days
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Payment Method Tabs */}
            <div className="mb-5">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Choose Payment Method
              </label>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('upi')}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 text-xs font-bold transition-all ${
                    paymentMethod === 'upi'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Smartphone className="w-4 h-4 text-emerald-600" />
                  <span>Instant UPI</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 text-xs font-bold transition-all ${
                    paymentMethod === 'card'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-slate-700" />
                  <span>Debit/Credit Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('netbanking')}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 text-xs font-bold transition-all ${
                    paymentMethod === 'netbanking'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Building2 className="w-4 h-4 text-slate-700" />
                  <span>Net Banking</span>
                </button>
              </div>

              {/* UPI ID Input */}
              {paymentMethod === 'upi' && (
                <div className="mt-3">
                  <div className="relative">
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="e.g. mobile@paytm or upi@okaxis"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                      GPay / PhonePe / Paytm
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Price Breakdown */}
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 mb-5 text-xs space-y-1.5">
              <div className="flex justify-between text-slate-500">
                <span>{currentPlan.months} Months Plan:</span>
                <span>₹{currentPlan.price.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>GST (18% inclusive):</span>
                <span>₹{Math.round((currentPlan.price * 18) / 118).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-900 font-black pt-1.5 border-t border-slate-200 text-sm">
                <span>Total Payable:</span>
                <span className="text-emerald-700">₹{currentPlan.price.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Pay Button */}
            {errorMessage && (
              <div className="mb-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700">
                {errorMessage}
              </div>
            )}

            <button
              type="button"
              disabled={isProcessing}
              onClick={handlePay}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-sm rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <span>Processing Secure Payment...</span>
              ) : (
                <>
                  <span>Pay ₹{currentPlan.price.toLocaleString('en-IN')} &amp; Activate</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </>
        ) : (
          /* Payment Success State */
          <div className="text-center py-4 space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
            </div>

            <h3 className="text-2xl font-black text-slate-900 tracking-tight">
              Payment Successful!
            </h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Your subscription for <b>{shopName}</b> has been extended for{' '}
              <b>{selectedMonths} Months</b>. Your counter QR code is fully active.
            </p>

            {/* Receipt Card */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400">Transaction ID:</span>
                <span className="font-mono font-bold text-slate-700">{invoiceId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Amount Paid:</span>
                <span className="font-bold text-emerald-700">₹{currentPlan.price.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Duration Added:</span>
                <span className="font-bold text-slate-800">{selectedMonths} Months (+{currentPlan.days} Days)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Payment Gateway:</span>
                <span className="font-bold text-slate-800">Razorpay / UPI Verified</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 bg-slate-900 hover:bg-black text-white font-bold text-xs rounded-xl shadow-md transition-all"
            >
              Back to Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
