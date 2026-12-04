"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileText,
  Clock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Plus,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function CustomerDashboardPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [ordersRes, userRes] = await Promise.all([
          fetch("/api/orders"),
          fetch("/api/auth/me"),
        ]);
        const ordersData = await ordersRes.json();
        const userData = await userRes.json();

        if (ordersData.orders) setOrders(ordersData.orders);
        if (userData.user) setUser(userData.user);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            My Applications & Orders
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Track certificate processing status, download delivered files, and talk to your cyber cafe operator.
          </p>
        </div>

        <Link
          href="/"
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Apply For New Service
        </Link>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 bg-slate-100 rounded-3xl animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-md mx-auto">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No applications placed yet</h3>
          <p className="text-xs text-slate-500 mt-1 mb-6">
            Explore our service catalog to apply for government certificates or remote Xerox.
          </p>
          <Link
            href="/"
            className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold"
          >
            Browse Services
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isDelivered = order.status === "DELIVERED";
            const isCompleted = order.status === "COMPLETED";

            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-extrabold text-slate-900 text-base">
                      {order.orderNumber}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                        isDelivered
                          ? "bg-emerald-100 text-emerald-700"
                          : isCompleted
                          ? "bg-slate-100 text-slate-600"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {order.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-700">
                    {order.service?.title || "Cyber Cafe Service"}
                  </h3>
                  <div className="flex items-center gap-4 text-[11px] text-slate-400">
                    <span>Submitted on {formatDate(order.createdAt)}</span>
                    <span>•</span>
                    <span>{order._count?.documents || 0} document(s)</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 self-end sm:self-auto shrink-0">
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                      Total
                    </span>
                    <span className="text-base font-black text-slate-900">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>

                  <Link
                    href={`/orders/${order.id}`}
                    className="px-4 py-2 bg-slate-900 hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    View Details
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
