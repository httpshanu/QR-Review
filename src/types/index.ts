export type ShopStatus = 'active' | 'disabled';
export type SubStatus = 'active' | 'expired' | 'cancelled';
export type Language = 'hinglish' | 'hindi' | 'english' | 'marathi' | 'gujarati';

export const SUPPORTED_LANGUAGES = ['english', 'hindi', 'hinglish', 'marathi', 'gujarati'] as const;

export interface PrivateFeedbackItem {
  id: string;
  shopId: string;
  rating: number;
  message: string;
  customerName?: string | null;
  customerPhone?: string | null;
  resolved: boolean;
  createdAt: string;
}

export interface PaymentOrderItem {
  id: string;
  shopId: string;
  amount: number;
  gstAmount: number;
  planMonths: number;
  currency: string;
  status: string;
  paymentGateway: string;
  gatewayPaymentId?: string | null;
  invoiceNumber?: string | null;
  createdAt: string;
}

export interface ActivityLogItem {
  id: string;
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  details?: string | null;
  createdAt: string;
}

export interface Shop {
  id: string;
  slug: string;
  name: string;
  businessType: string;
  city?: string;
  ownerId?: string | null;
  ownerName?: string;
  ownerPhone: string;
  ownerEmail?: string;
  googleReviewLink: string;
  defaultLanguage: Language;
  placeId?: string | null;
  googleRating?: number | null;
  googleReviewCount?: number | null;
  logoUrl?: string;
  bannerUrl?: string;
  status: ShopStatus;
  isExpired?: boolean;
  createdAt: string;
  updatedAt: string;
  totalReviews?: number;
  totalScans?: number;
  subscription?: Subscription;
}

export interface Subscription {
  id: string;
  shopId: string;
  planMonths: 0 | 3 | 6 | 8 | 12;
  isTrial?: boolean;
  startAt: string;
  endAt: string;
  amount?: number;
  status: SubStatus;
  daysRemaining: number;
  createdAt: string;
}

export interface Review {
  id: string;
  shopId: string;
  rating: number;
  generatedText: string;
  finalText?: string;
  language: Language;
  aiReply?: string;
  copiedAt?: string;
  createdAt: string;
}

export interface ScanStat {
  totalScans: number;
  totalReviewsGenerated: number;
  totalCopied: number;
  averageRating: number;
  conversionRate: number;
}
