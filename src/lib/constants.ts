export const APP_CONFIG = {
  name: "CyberSetu",
  tagline: "India's First Privacy-First Digital Cyber Cafe & E-Seva Platform",
  shopName: process.env.SHOP_NAME || "Shree Ganesh Cyber & E-Seva Kendra",
  shopPhone: process.env.SHOP_PHONE || "+91 98765 43210",
  shopEmail: process.env.SHOP_EMAIL || "support@shreeganeshcyber.in",
  shopAddress: process.env.SHOP_ADDRESS || "Shop No. 4, Grampanchayat Complex, Main Road, Pune, MH 411001",
  shopGstin: process.env.SHOP_GSTIN || "",
  shopUpiId: process.env.SHOP_UPI_ID || "shreeganesh@upi",
  certificateTtlHours: parseInt(process.env.DEFAULT_CERTIFICATE_TTL_HOURS || "48", 10),
};

export const ROLES = {
  CUSTOMER: "CUSTOMER",
  OPERATOR: "OPERATOR",
  ADMIN: "ADMIN",
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const ORDER_STATUSES = {
  SUBMITTED: { label: "Submitted", color: "bg-blue-100 text-blue-800" },
  PAYMENT_PENDING: { label: "Payment Pending", color: "bg-amber-100 text-amber-800" },
  PAID: { label: "Paid", color: "bg-emerald-100 text-emerald-800" },
  IN_REVIEW: { label: "In Review", color: "bg-indigo-100 text-indigo-800" },
  NEEDS_MORE_INFO: { label: "Needs More Info", color: "bg-orange-100 text-orange-800" },
  PROCESSING: { label: "Processing", color: "bg-purple-100 text-purple-800" },
  READY_FOR_PICKUP: { label: "Ready for Pickup", color: "bg-teal-100 text-teal-800" },
  OUT_FOR_DELIVERY: { label: "Out for Delivery", color: "bg-cyan-100 text-cyan-800" },
  DELIVERED: { label: "Delivered", color: "bg-green-100 text-green-800" },
  COMPLETED: { label: "Completed & Purged", color: "bg-slate-100 text-slate-800" },
  REJECTED: { label: "Rejected", color: "bg-red-100 text-red-800" },
  CANCELLED: { label: "Cancelled", color: "bg-gray-100 text-gray-800" },
  REFUNDED: { label: "Refunded", color: "bg-rose-100 text-rose-800" },
} as const;
