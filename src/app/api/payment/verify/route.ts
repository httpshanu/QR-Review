import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { requireShopAccess } from '@/lib/auth/admin-guard';
import { computeDaysRemaining } from '@/lib/plans';
import { computeSubscriptionPeriod } from '@/lib/subscription';
import { isRazorpayConfigured, verifyRazorpayPaymentSignature } from '@/lib/razorpay';

const verifySchema = z.object({
  orderId: z.string().min(1),
  gatewayPaymentId: z.string().min(1).optional(),
  gatewayOrderId: z.string().min(1).optional(),
  signature: z.string().min(1).optional(),
  shopId: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'orderId and shopId are required' },
        { status: 400 }
      );
    }

    const { orderId, gatewayPaymentId, gatewayOrderId, signature, shopId } = parsed.data;

    const access = await requireShopAccess(request, shopId, 'id');
    if (access.error) return access.error;

    const order = await prisma.paymentOrder.findUnique({ where: { id: orderId } });
    if (!order || order.shopId !== shopId) {
      return NextResponse.json(
        { success: false, error: 'Payment order not found for this shop' },
        { status: 404 }
      );
    }

    if (order.status === 'paid') {
      const latestSub = await prisma.subscription.findFirst({
        where: { shopId },
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json({
        success: true,
        invoiceNumber: order.invoiceNumber,
        message: 'Payment already verified',
        subscription: latestSub
          ? {
              id: latestSub.id,
              planMonths: latestSub.planMonths,
              endAt: latestSub.endAt.toISOString(),
              daysRemaining: computeDaysRemaining(latestSub.endAt),
              status: latestSub.status,
            }
          : null,
      });
    }

    // Real Razorpay cryptographic verification when secret is configured
    const razorpayLive = isRazorpayConfigured();
    if (razorpayLive) {
      if (!gatewayOrderId || !gatewayPaymentId || !signature) {
        return NextResponse.json(
          { success: false, error: 'Missing Razorpay payment signature fields' },
          { status: 400 }
        );
      }
      if (order.gatewayOrderId && gatewayOrderId !== order.gatewayOrderId) {
        return NextResponse.json(
          { success: false, error: 'Razorpay order ID mismatch' },
          { status: 400 }
        );
      }
      const sigOk = verifyRazorpayPaymentSignature({
        gatewayOrderId,
        gatewayPaymentId,
        signature,
      });
      if (!sigOk) {
        await prisma.paymentOrder.update({
          where: { id: order.id },
          data: { status: 'failed' },
        });
        return NextResponse.json(
          { success: false, error: 'Invalid payment signature' },
          { status: 400 }
        );
      }
    } else if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { success: false, error: 'Payment gateway secret is not configured' },
        { status: 500 }
      );
    }

    const invoiceNumber = `INV-${new Date().getFullYear()}-${order.id.slice(-6).toUpperCase()}`;

    const updatedSub = await prisma.$transaction(async (tx) => {
      await tx.paymentOrder.update({
        where: { id: order.id },
        data: {
          status: 'paid',
          gatewayPaymentId: gatewayPaymentId || `pay_sim_${Date.now().toString(36)}`,
          gatewaySignature: signature || null,
          invoiceNumber,
        },
      });

      const latestSub = await tx.subscription.findFirst({
        where: { shopId },
        orderBy: { createdAt: 'desc' },
      });

      const period = computeSubscriptionPeriod({
        planMonths: order.planMonths,
        existingEndAt: latestSub?.endAt ?? null,
        renewFrom: 'expiry',
      });

      const sub = await tx.subscription.create({
        data: {
          shopId,
          planMonths: order.planMonths,
          isTrial: false,
          startAt: period.startAt,
          endAt: period.endAt,
          amount: order.amount,
          status: 'active',
          daysRemaining: period.daysRemaining,
        },
      });

      await tx.shop.update({
        where: { id: shopId },
        data: { status: 'active' },
      });

      return sub;
    });

    return NextResponse.json({
      success: true,
      invoiceNumber,
      message: `Subscription renewed for ${order.planMonths} months!`,
      subscription: {
        id: updatedSub.id,
        planMonths: updatedSub.planMonths,
        endAt: updatedSub.endAt.toISOString(),
        daysRemaining: updatedSub.daysRemaining,
        status: updatedSub.status,
      },
    });
  } catch (error) {
    console.error('Failed to verify payment:', error);
    return NextResponse.json(
      { success: false, error: 'Payment verification failed' },
      { status: 500 }
    );
  }
}
