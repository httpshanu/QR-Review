import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { requireShopAccess } from '@/lib/auth/admin-guard';
import { getPlanPrice } from '@/lib/plans';
import { createRazorpayOrder } from '@/lib/razorpay';

const createOrderSchema = z.object({
  shopId: z.string().min(1),
  planMonths: z.number().int(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createOrderSchema.safeParse({
      shopId: body?.shopId,
      planMonths: Number(body?.planMonths),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Valid shopId and planMonths (3, 6, 8, or 12) required' },
        { status: 400 }
      );
    }

    const { shopId, planMonths } = parsed.data;
    const amount = getPlanPrice(planMonths);
    if (!amount) {
      return NextResponse.json(
        { success: false, error: 'Invalid plan duration. Choose 3, 6, 8, or 12 months.' },
        { status: 400 }
      );
    }

    const access = await requireShopAccess(request, shopId, 'id');
    if (access.error) return access.error;
    const shop = access.shop!;

    const gstAmount = Math.round(amount - amount / 1.18); // 18% GST included in INR price
    const receipt = `rcpt_${shop.slug}_${Date.now().toString(36)}`;

    const gateway = await createRazorpayOrder({
      amountInr: amount,
      receipt,
      notes: {
        shopId: shop.id,
        shopSlug: shop.slug,
        planMonths: String(planMonths),
      },
    });

    const order = await prisma.paymentOrder.create({
      data: {
        shopId: shop.id,
        amount,
        gstAmount,
        planMonths,
        currency: 'INR',
        status: 'created',
        paymentGateway: 'razorpay',
        gatewayOrderId: gateway.gatewayOrderId,
      },
    });

    return NextResponse.json({
      success: true,
      mode: gateway.mode,
      order: {
        id: order.id,
        gatewayOrderId: order.gatewayOrderId,
        amount: order.amount,
        gstAmount: order.gstAmount,
        planMonths: order.planMonths,
        currency: order.currency,
        key: gateway.keyId,
        shopName: shop.name,
        ownerPhone: shop.ownerPhone,
        ownerEmail: shop.ownerEmail,
      },
    });
  } catch (error) {
    console.error('Failed to create payment order:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create payment order' },
      { status: 500 }
    );
  }
}
