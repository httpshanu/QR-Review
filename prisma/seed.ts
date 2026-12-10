import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding multi-tenant SaaS database...');

  // Clean old records in dependency order
  await prisma.activityLog.deleteMany();
  await prisma.privateFeedback.deleteMany();
  await prisma.scanEvent.deleteMany();
  await prisma.reminderLog.deleteMany();
  await prisma.paymentOrder.deleteMany();
  await prisma.review.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.shop.deleteMany();
  await prisma.otpCode.deleteMany();
  await prisma.user.deleteMany();

  const adminPasswordHash = await bcrypt.hash(
    process.env.ADMIN_SEED_PASSWORD || 'admin123',
    10
  );

  // Seed Super Admin
  await prisma.user.create({
    data: {
      id: 'user-admin-1',
      email: process.env.ADMIN_ALERT_EMAIL || 'admin@reviewbooster.local',
      name: 'Super Admin',
      passwordHash: adminPasswordHash,
      role: 'admin',
    },
  });

  // Seed Demo Shop Owners
  const owner1 = await prisma.user.create({
    data: {
      id: 'user-owner-1',
      phone: '+919876543210',
      email: 'ramesh.sharma@example.com',
      name: 'Ramesh Sharma',
      role: 'owner',
    },
  });

  const owner2 = await prisma.user.create({
    data: {
      id: 'user-owner-2',
      phone: '+919811223344',
      email: 'priya.glow@example.com',
      name: 'Priya Mehra',
      role: 'owner',
    },
  });

  const owner3 = await prisma.user.create({
    data: {
      id: 'user-owner-3',
      phone: '+919988776655',
      email: 'dr.vivek@pulsedental.com',
      name: 'Dr. Vivek Verma',
      role: 'owner',
    },
  });

  const owner4 = await prisma.user.create({
    data: {
      id: 'user-owner-4',
      phone: '+919755443322',
      name: 'Sunil Agrawal',
      role: 'owner',
    },
  });

  const now = new Date();

  // Shop 1: Rama's Restaurant (Active, 134 days left)
  const expiry1 = new Date(now);
  expiry1.setDate(expiry1.getDate() + 134);

  await prisma.shop.create({
    data: {
      id: 'shop-1',
      slug: 'k9x2mq7b',
      name: "Rama's Restaurant",
      businessType: 'restaurant',
      city: 'Mumbai',
      ownerId: owner1.id,
      ownerName: 'Ramesh Sharma',
      ownerPhone: '+919876543210',
      ownerEmail: 'ramesh.sharma@example.com',
      googleReviewLink: 'https://www.google.com/maps/search/?api=1&query=Ramas+Restaurant+Mumbai',
      defaultLanguage: 'english',
      googleRating: 4.8,
      googleReviewCount: 1420,
      logoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=150&auto=format&fit=crop&q=60',
      status: 'active',
      subscriptions: {
        create: {
          id: 'sub-1',
          planMonths: 6,
          startAt: new Date(now.getTime() - 46 * 24 * 60 * 60 * 1000),
          endAt: expiry1,
          amount: 4999,
          status: 'active',
          daysRemaining: 134,
        },
      },
      reviews: {
        create: [
          {
            rating: 5,
            generatedText: 'Delicious food, excellent service and a cozy ambience. Highly recommended!',
            finalText: 'Delicious food, excellent service and a cozy ambience. Highly recommended!',
            customerName: 'Priya K.',
            isPositive: true,
          },
          {
            rating: 5,
            generatedText: 'Outstanding taste and delightfully fresh food! The special curries were flavorful, and the staff was courteous and attentive.',
            finalText: 'Outstanding taste and delightfully fresh food! The special curries were flavorful, and the staff was courteous and attentive.',
            customerName: 'Amit S.',
            isPositive: true,
          },
          {
            rating: 4,
            generatedText: 'Great dining experience with pleasant ambience and prompt service even during busy hours. Definitely worth a visit!',
            finalText: 'Great dining experience with pleasant ambience and prompt service even during busy hours. Definitely worth a visit!',
            customerName: 'Kunal M.',
            isPositive: true,
          },
        ],
      },
    },
  });

  // Shop 2: Glow Salon (Active, 3 days left - Expiring Soon)
  const expiry2 = new Date(now);
  expiry2.setDate(expiry2.getDate() + 3);

  await prisma.shop.create({
    data: {
      id: 'shop-2',
      slug: 'glow99zx',
      name: 'Glow Unisex Luxury Salon',
      businessType: 'salon',
      city: 'Delhi',
      ownerId: owner2.id,
      ownerName: 'Priya Mehra',
      ownerPhone: '+919811223344',
      ownerEmail: 'priya.glow@example.com',
      googleReviewLink: 'https://search.google.com/local/writereview?placeid=ChIJo7YwX_8qDTkR2tX5Yyq4B44',
      defaultLanguage: 'english',
      logoUrl: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=150&auto=format&fit=crop&q=60',
      status: 'active',
      subscriptions: {
        create: {
          id: 'sub-2',
          planMonths: 3,
          startAt: new Date(now.getTime() - 87 * 24 * 60 * 60 * 1000),
          endAt: expiry2,
          amount: 2699,
          status: 'active',
          daysRemaining: 3,
        },
      },
    },
  });

  // Shop 3: Pulse Dental Clinic (Expiring in 5 days)
  const expiry3 = new Date(now);
  expiry3.setDate(expiry3.getDate() + 5);

  await prisma.shop.create({
    data: {
      id: 'shop-3',
      slug: 'pulse44d',
      name: 'Pulse Dental & Orthodontic Clinic',
      businessType: 'clinic',
      city: 'Mumbai',
      ownerId: owner3.id,
      ownerName: 'Dr. Vivek Verma',
      ownerPhone: '+919988776655',
      ownerEmail: 'dr.vivek@pulsedental.com',
      googleReviewLink: 'https://search.google.com/local/writereview?placeid=ChIJ8_283839209482',
      defaultLanguage: 'english',
      logoUrl: 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=150&auto=format&fit=crop&q=60',
      status: 'active',
      subscriptions: {
        create: {
          id: 'sub-3',
          planMonths: 8,
          startAt: new Date(now.getTime() - 235 * 24 * 60 * 60 * 1000),
          endAt: expiry3,
          amount: 6499,
          status: 'active',
          daysRemaining: 5,
        },
      },
    },
  });

  // Shop 4: Apna Super Bazar (Active, 331 days left)
  const expiry4 = new Date(now);
  expiry4.setDate(expiry4.getDate() + 331);

  await prisma.shop.create({
    data: {
      id: 'shop-4',
      slug: 'apna77kk',
      name: 'Apna Super Bazar',
      businessType: 'kirana',
      city: 'Indore',
      ownerId: owner4.id,
      ownerName: 'Sunil Agrawal',
      ownerPhone: '+919755443322',
      googleReviewLink: 'https://www.google.com/maps/search/?api=1&query=Apna+Super+Bazar+Indore',
      defaultLanguage: 'english',
      status: 'active',
      subscriptions: {
        create: {
          id: 'sub-4',
          planMonths: 12,
          startAt: new Date(now.getTime() - 34 * 24 * 60 * 60 * 1000),
          endAt: expiry4,
          amount: 8999,
          status: 'active',
          daysRemaining: 331,
        },
      },
    },
  });

  console.log('Seeding scan events, invoices, private feedback & activity log...');

  await prisma.scanEvent.createMany({
    data: [
      { shopId: 'shop-1', eventType: 'scan', createdAt: new Date(now.getTime() - 40 * 24 * 60 * 60 * 1000) },
      { shopId: 'shop-1', eventType: 'scan', createdAt: new Date(now.getTime() - 25 * 24 * 60 * 60 * 1000) },
      { shopId: 'shop-1', eventType: 'scan', createdAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000) },
      { shopId: 'shop-1', eventType: 'scan', createdAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000) },
      { shopId: 'shop-1', eventType: 'google_redirect', rating: 5, createdAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000) },
      { shopId: 'shop-2', eventType: 'scan', createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000) },
      { shopId: 'shop-2', eventType: 'google_redirect', rating: 5, createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000) },
      { shopId: 'shop-3', eventType: 'scan', createdAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000) },
      { shopId: 'shop-4', eventType: 'scan', createdAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000) },
    ],
  });

  await prisma.privateFeedback.create({
    data: {
      shopId: 'shop-1',
      rating: 2,
      message: 'Weekend evening waiting time was around 25 minutes; please add an extra counter.',
      customerPhone: '+919820011223',
      resolved: false,
    },
  });

  await prisma.paymentOrder.createMany({
    data: [
      {
        shopId: 'shop-1',
        amount: 4999,
        gstAmount: 763,
        planMonths: 6,
        status: 'paid',
        paymentGateway: 'razorpay',
        gatewayOrderId: 'order_seed_shop1',
        gatewayPaymentId: 'pay_seed_shop1',
        invoiceNumber: 'INV-2026-SEED01',
      },
      {
        shopId: 'shop-4',
        amount: 8999,
        gstAmount: 1373,
        planMonths: 12,
        status: 'paid',
        paymentGateway: 'razorpay',
        gatewayOrderId: 'order_seed_shop4',
        gatewayPaymentId: 'pay_seed_shop4',
        invoiceNumber: 'INV-2026-SEED04',
      },
    ],
  });

  await prisma.activityLog.createMany({
    data: [
      {
        actorId: 'user-admin-1',
        actorEmail: 'admin@reviewbooster.local',
        action: 'SHOP_CREATED',
        entity: 'shop',
        entityId: 'shop-1',
        details: 'Created "Rama\'s Restaurant" (/r/k9x2mq7b) with 6M plan',
      },
      {
        actorId: 'user-admin-1',
        actorEmail: 'admin@reviewbooster.local',
        action: 'SHOP_CREATED',
        entity: 'shop',
        entityId: 'shop-2',
        details: 'Created "Glow Unisex Luxury Salon" (/r/glow99zx) with 3M plan',
      },
    ],
  });

  console.log('Seeding finished successfully! Multi-tenant SaaS database is ready.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
