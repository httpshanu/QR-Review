import crypto from 'crypto';

export function isRazorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export async function createRazorpayOrder(params: {
  amountInr: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{
  gatewayOrderId: string;
  mode: 'razorpay' | 'simulated';
  keyId: string;
}> {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';

  if (!keyId || !keySecret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Razorpay credentials are not configured in production');
    }
    return {
      gatewayOrderId: `order_sim_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      mode: 'simulated',
      keyId: keyId || 'rzp_test_simulated',
    };
  }

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${authHeader}`,
    },
    body: JSON.stringify({
      amount: params.amountInr * 100, // paise
      currency: 'INR',
      receipt: params.receipt,
      notes: params.notes || {},
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Razorpay order creation failed (${res.status}): ${errBody}`);
  }

  const data = await res.json();
  return {
    gatewayOrderId: data.id,
    mode: 'razorpay',
    keyId,
  };
}

export function verifyRazorpayPaymentSignature(params: {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  signature: string;
}): boolean {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) return false;

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${params.gatewayOrderId}|${params.gatewayPaymentId}`)
    .digest('hex');

  const sigBuf = Buffer.from(params.signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const sigBuf = Buffer.from(signatureHeader);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
