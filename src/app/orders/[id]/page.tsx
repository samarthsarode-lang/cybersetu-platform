"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FileCheck,
  Clock,
  ShieldCheck,
  Download,
  AlertCircle,
  FileText,
  Trash2,
  ArrowLeft,
  CheckCircle2,
  Lock,
  CreditCard,
  Receipt,
} from "lucide-react";
import { OrderTimeline } from "@/components/OrderTimeline";
import { OrderChat } from "@/components/OrderChat";
import { PaymentCheckoutModal } from "@/components/PaymentCheckoutModal";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function OrderTrackingPage() {
  const params = useParams();
  const orderId = params.id as string;

  const [order, setOrder] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payModalOpen, setPayModalOpen] = useState(false);

  const loadOrder = async () => {
    try {
      const [orderRes, userRes] = await Promise.all([
        fetch(`/api/orders/${orderId}`),
        fetch(`/api/auth/me`),
      ]);

      const orderData = await orderRes.json();
      const userData = await userRes.json();

      if (!orderRes.ok) throw new Error(orderData.error || "Order not found");

      setOrder(orderData.order);
      if (userData.user) setCurrentUser(userData.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
    const interval = setInterval(loadOrder, 5000); // Poll for live status changes
    return () => clearInterval(interval);
  }, [orderId]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <div className="h-64 bg-slate-100 rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-md mx-auto py-16 px-4 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-slate-900">Order Not Found</h2>
        <p className="text-xs text-slate-500 mt-1 mb-6">
          {error || "We could not find the requested order."}
        </p>
        <Link
          href="/"
          className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold"
        >
          Return Home
        </Link>
      </div>
    );
  }

  // Find finished certificate (if delivered)
  const deliveredCertificate = order.documents?.find(
    (d: any) => d.category === "OPERATOR_OUTPUT"
  );
  const successfulPayment = order.payments?.find(
    (p: any) => p.paymentStatus === "SUCCESS"
  );
  const isPaid = !!successfulPayment || !!order.invoice;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors mb-1"
          >
            <ArrowLeft className="w-4 h-4" />
            My Orders Dashboard
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {order.orderNumber}
            </h1>
            <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-full uppercase">
              {order.service?.title || "Cyber Cafe Service"}
            </span>
          </div>
          <span className="text-xs text-slate-500 block">
            Submitted on {formatDate(order.createdAt)} • Delivery: {order.deliveryMethod}
          </span>
        </div>

        <div className="text-left sm:text-right space-y-2">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">
              Total Charge
            </span>
            <span className="text-2xl font-black text-slate-900">
              {formatCurrency(order.totalAmount)}
            </span>
          </div>
          <div className="flex sm:justify-end items-center gap-2">
            {isPaid ? (
              <>
                <span className="text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                  PAID ({successfulPayment?.paymentMethod?.replace(/_/g, " ") || "Verified"})
                </span>
                <Link
                  href={`/orders/${order.id}/invoice`}
                  className="px-3.5 py-1.5 bg-[#0f223d] hover:bg-[#163156] text-white text-xs font-bold rounded-full inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  View Invoice
                </Link>
              </>
            ) : (
              <button
                onClick={() => setPayModalOpen(true)}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold rounded-full inline-flex items-center gap-1.5 shadow-md shadow-orange-600/20 transition-all"
              >
                <CreditCard className="w-3.5 h-3.5" />
                Pay Online Now
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Finished Certificate Delivery Box (if available!) */}
      {deliveredCertificate && (
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-3xl p-6 sm:p-8 shadow-xl space-y-4 animate-in fade-in">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                Work Completed & Delivered
              </span>
              <h2 className="text-xl sm:text-2xl font-black">
                Your Official Certificate is Ready!
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100 max-w-xl">
                The cyber cafe has finalized your application. Download and save your official document before the secure 48-hour auto-purge expires.
              </p>
            </div>

            <a
              href={`/api/documents/${deliveredCertificate.id}/stream?download=true`}
              className="px-6 py-3.5 bg-white text-emerald-900 font-extrabold text-sm rounded-2xl shadow-lg hover:bg-emerald-50 transition-all flex items-center gap-2 shrink-0"
            >
              <Download className="w-4 h-4" />
              Download Certificate PDF
            </a>
          </div>

          <div className="pt-2 border-t border-emerald-500/50 flex items-center justify-between text-xs text-emerald-200">
            <span>File: {deliveredCertificate.fileName}</span>
            <span className="font-mono">
              Auto-purges on: {formatDate(order.outputExpiryAt || new Date())}
            </span>
          </div>
        </div>
      )}

      {/* Visual Timeline Stepper */}
      <OrderTimeline currentStatus={order.status} history={order.statusHistory} />

      {/* Two Column Grid: Documents & Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Uploaded Documents */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-blue-600" />
                Attached Documents ({order.documents?.length || 0})
              </h3>
              <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                AES-256 Vault Encrypted
              </span>
            </div>

            <p className="text-xs text-slate-500">
              Identity files submitted for this application. These files are accessible only to the assigned cafe operator and will be automatically purged upon completion.
            </p>

            <div className="space-y-2.5">
              {order.documents?.map((doc: any) => {
                const isPurged = doc.purgeStatus === "PERMANENTLY_PURGED";
                return (
                  <div
                    key={doc.id}
                    className={`p-3 rounded-2xl flex items-center justify-between text-xs border ${
                      isPurged
                        ? "bg-emerald-50/50 border-emerald-200 text-emerald-950"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div className="flex items-center gap-3 truncate">
                      {isPurged ? (
                        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <FileText className="w-5 h-5 text-blue-600 shrink-0" />
                      )}
                      <div className="truncate">
                        <span className="font-bold text-slate-800 block truncate">
                          {doc.fileName}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {isPurged
                            ? `Purged on ${formatDate(doc.purgedAt || new Date())}`
                            : `${(doc.fileSize / 1024).toFixed(0)} KB • ${doc.category.replace(/_/g, " ")}`}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                        isPurged
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {isPurged ? "Permanently Purged" : doc.purgeStatus}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Customer Right to Erasure (DPDP Act 2023) */}
            {order.documents?.some((d: any) => d.category === "CUSTOMER_INPUT" && d.purgeStatus !== "PERMANENTLY_PURGED") && (
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  DPDP Act 2023 Right to Erasure:
                </span>
                <button
                  onClick={async () => {
                    if (confirm("Are you sure you want to permanently delete all your uploaded identity documents from the server right now?")) {
                      const res = await fetch(`/api/orders/${order.id}/delete-now`, { method: "POST" });
                      if (res.ok) {
                        alert("Your documents have been permanently purged from the storage vault!");
                        loadOrder();
                      }
                    }
                  }}
                  className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete My Documents Now
                </button>
              </div>
            )}
          </div>

          {/* Applicant Info Summary */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Submitted Details
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {Object.entries(order.formData || {}).map(([key, val]) => (
                <div key={key} className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-semibold text-slate-400 block uppercase">
                    {key}
                  </span>
                  <span className="font-bold text-slate-800 truncate block">
                    {String(val)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Direct Per-Order Chat */}
        <div className="lg:col-span-6">
          <OrderChat orderId={order.id} currentUserId={currentUser?.id || ""} />
        </div>
      </div>
      <PaymentCheckoutModal
        orderId={order.id}
        orderNumber={order.orderNumber}
        amount={order.totalAmount}
        isOpen={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        onSuccess={() => loadOrder()}
      />
    </div>
  );
}
