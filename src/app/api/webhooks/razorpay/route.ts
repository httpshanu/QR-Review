import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { computeSubscriptionPeriod } from '@/lib/subscription';
import { verifyRazorpayWebhookSignature } from '@/lib/razorpay';

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature');

    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { success: false, error: 'Invalid webhook signature' },
        { status: 401 }
      );
    }

    const event = JSON.parse(rawBody);
    const paymentEntity = event?.payload?.payment?.entity;
    const gatewayOrderId: string | undefined = paymentEntity?.order_id;
    const gatewayPaymentId: string | undefined = paymentEntity?.id;

    if (!gatewayOrderId) {
      return NextResponse.json({ success: true, ignored: true });
    }

    const order = await prisma.paymentOrder.findFirst({
      where: { gatewayOrderId },
    });

    if (!order) {
      return NextResponse.json({ success: true, ignored: true });
    }

    if (event.event === 'payment.captured' && order.status !== 'paid') {
      const invoiceNumber = `INV-${new Date().getFullYear()}-${order.id.slice(-6).toUpperCase()}`;

      await prisma.$transaction(async (tx) => {
        await tx.paymentOrder.update({
          where: { id: order.id },
          data: {
            status: 'paid',
            gatewayPaymentId: gatewayPaymentId || order.gatewayPaymentId,
            invoiceNumber,
          },
        });

        const latestSub = await tx.subscription.findFirst({
          where: { shopId: order.shopId },
          orderBy: { createdAt: 'desc' },
        });

        const period = computeSubscriptionPeriod({
          planMonths: order.planMonths,
          existingEndAt: latestSub?.endAt ?? null,
          renewFrom: 'expiry',
        });

        await tx.subscription.create({
          data: {
            shopId: order.shopId,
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
          where: { id: order.shopId },
          data: { status: 'active' },
        });
      });
    } else if (event.event === 'payment.failed' && order.status === 'created') {
      await prisma.paymentOrder.update({
        where: { id: order.id },
        data: { status: 'failed' },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Razorpay webhook error:', error);
    return NextResponse.json(
      { success: false, error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
