export type Role =
  | "SUPER_ADMIN" | "DISTRICT_MANAGER" | "MANDAL_COORDINATOR" | "VILLAGE_COORDINATOR" | "SALES_ASSOCIATE"
  | "CUSTOMER" | "DELIVERY_PARTNER" | "WAREHOUSE_MANAGER" | "ACCOUNTS_MANAGER";

export const ALL_ROLES: Role[] = [
  "SUPER_ADMIN", "DISTRICT_MANAGER", "MANDAL_COORDINATOR", "VILLAGE_COORDINATOR", "SALES_ASSOCIATE",
  "CUSTOMER", "DELIVERY_PARTNER", "WAREHOUSE_MANAGER", "ACCOUNTS_MANAGER",
];

export interface User {
  id: string; email: string; name: string; phone?: string | null; avatarUrl?: string | null; role: Role;
  referralCode: string; loyaltyPoints: number; monthlyTarget?: string | null; addressLine?: string | null;
  pincode?: string | null; preferredLang: string; districtId?: string | null; mandalId?: string | null;
  villageId?: string | null; isActive: boolean; createdAt: string;
  phoneVerifiedAt?: string | null; latitude?: number | null; longitude?: number | null;
  warehouseId?: string | null; warehouse?: { id: string; name: string; code: string } | null;
  deliveryZones?: { id: string; name: string; color?: string }[];
  district?: { id: string; name: string } | null; mandal?: { id: string; name: string } | null; village?: { id: string; name: string } | null;
  _count?: { orders: number; referrals: number };
}

export interface Category { id: string; name: string; nameTe?: string | null; slug: string; icon?: string | null; sortOrder: number; _count?: { products: number } }

export interface Product {
  id: string; sku: string; barcode?: string | null; name: string; nameTe?: string | null; description?: string | null;
  unit: string; mrp: string; price: string; groupPrice?: string | null; purchasePrice?: string | null; stock: number;
  lowStockThreshold: number; imageUrl?: string | null; isActive: boolean; commissionEligible: boolean; categoryId: string;
  category?: { id: string; name: string; nameTe?: string | null; slug: string };
}

export type OrderStatus = "PAYMENT_REVIEW" | "PENDING" | "CONFIRMED" | "PACKED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED" | "RETURNED";
export type PaymentStatus = "PENDING" | "SUBMITTED" | "PAID" | "FAILED" | "REFUNDED";

export interface OrderItem { id: string; productId: string; name: string; unit: string; qty: number; mrp: string; price: string; total: string }

export interface Order {
  id: string; orderNo: string; userId: string; type: "INDIVIDUAL" | "GROUP"; status: OrderStatus; paymentStatus: PaymentStatus;
  paymentMethod: "COD" | "UPI"; subtotal: string; discount: string; deliveryFee: string; total: string; pointsUsed: number;
  pointsEarned: number; couponCode?: string | null; customerName: string; phone: string; addressLine: string; pincode?: string | null;
  notes?: string | null; createdAt: string; deliveredAt?: string | null; items: OrderItem[];
  payments?: { id: string; status: PaymentStatus; utr?: string | null; amount: string; method: string; verifiedAt?: string | null; note?: string | null; _count?: { proofs: number } }[];
  delivery?: { id: string; status: string; scheduledAt?: string | null; reportedAt?: string | null; partner?: { id?: string; name: string; phone?: string | null } | null } | null;
  user?: { id: string; name: string; email: string; phone?: string | null };
  createdBy?: { name: string; referralCode: string } | null; referrer?: { name: string; referralCode: string } | null;
  village?: { name: string; mandal?: { name: string; district?: { name: string } } } | null;
  groupOrder?: { id: string; name: string; code: string } | null;
  returns?: { id: string; status: string; reason: string }[];
  latitude?: number | null; longitude?: number | null;
  deliveryMethod?: "DOORSTEP" | "COLLECTION" | "SHOP_PICKUP";
  zone?: { id: string; name: string } | null;
  warehouse?: { id: string; name: string; code: string } | null;
  pickupPoint?: { id: string; name: string; type: "COLLECTION" | "SHOP"; address?: string | null; latitude: number; longitude: number; phone?: string | null; hours?: string | null } | null;
  invoiceNo?: string | null; invoiceSentAt?: string | null;
  invoice?: { sent: boolean; invoiceNo: string | null; to?: string; reason?: string } | null;
}

export interface Warehouse {
  id: string; name: string; code: string; latitude: number; longitude: number; address?: string | null; phone?: string | null; isActive: boolean;
  zones?: { id: string; name: string; color: string; isActive: boolean }[]; staff?: { id: string; name: string; role: Role }[]; _count?: { orders: number };
}

export interface Identity { provider: "GOOGLE" | "EMAIL" | "PHONE"; identifier: string; verified: boolean; lastUsedAt?: string | null }

export interface District { id: string; name: string; nameTe?: string | null; mandals: Mandal[] }
export interface Mandal { id: string; name: string; districtId: string; villages: Village[] }
export interface Village { id: string; name: string; mandalId: string; pincode?: string | null; mandal?: { name: string; district?: { name: string } } }

export type Settings = Record<string, string>;
