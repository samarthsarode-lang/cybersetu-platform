import { prisma } from "./prisma";

export const ORDER_STATUS_TRANSITIONS: Record<string, string[]> = {
  SUBMITTED: ["PAYMENT_PENDING", "PAID", "IN_REVIEW", "CANCELLED", "REJECTED"],
  PAYMENT_PENDING: ["PAID", "CANCELLED"],
  PAID: ["IN_REVIEW", "PROCESSING", "CANCELLED", "REFUNDED"],
  IN_REVIEW: ["NEEDS_MORE_INFO", "PROCESSING", "REJECTED", "CANCELLED"],
  NEEDS_MORE_INFO: ["IN_REVIEW", "PROCESSING", "REJECTED", "CANCELLED"],
  PROCESSING: ["READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "DELIVERED", "REJECTED"],
  READY_FOR_PICKUP: ["COMPLETED", "DELIVERED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "COMPLETED"],
  DELIVERED: ["COMPLETED"],
  COMPLETED: [], // Terminal state
  REJECTED: [],  // Terminal state
  CANCELLED: [], // Terminal state
  REFUNDED: [],  // Terminal state
};

export function canTransition(current: string, next: string): boolean {
  if (current === next) return true;
  const allowed = ORDER_STATUS_TRANSITIONS[current] || [];
  return allowed.includes(next);
}

export async function generateOrderNumber(): Promise<string> {
  const now = new Date();
  const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  
  // Count today's orders
  const count = await prisma.order.count();
  const sequence = String(count + 1).padStart(4, "0");
  return `ORD-${yearMonth}-${sequence}`;
}
