"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer, ShieldCheck, AlertCircle, CheckCircle2 } from "lucide-react";
import { CyberSetuLogo } from "@/components/CyberSetuLogo";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function OrderInvoicePage() {
  const params = useParams();
  const orderId = params.id as string;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadInvoice() {
      try {
        const res = await fetch(`/api/invoices/${orderId}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Invoice unavailable");
        setData(json);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadInvoice();
  }, [orderId]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <div className="h-96 bg-white/80 border border-slate-200 rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-md mx-auto py-16 px-4 text-center space-y-3">
        <AlertCircle className="w-12 h-12 text-amber-500 mx-auto" />
        <h2 className="text-xl font-bold text-[#0f223d]">Invoice Unavailable</h2>
        <p className="text-xs text-slate-500">{error}</p>
        <Link
          href={`/orders/${orderId}`}
          className="inline-block px-4 py-2 bg-[#0f223d] text-white rounded-xl text-xs font-bold"
        >
          Back to Order
        </Link>
      </div>
    );
  }

  const { invoice, order, payment } = data;
  const shop = invoice.shopDetails || {};

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 sm:py-12 space-y-6">
      {/* Top Toolbar (Hidden when printing) */}
      <div className="flex items-center justify-between print:hidden">
        <Link
          href={`/orders/${orderId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0f223d]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Order {order.orderNumber}
        </Link>
        <button
          onClick={() => window.print()}
          className="px-4 py-2.5 bg-[#0f223d] hover:bg-[#163156] text-white text-xs font-bold rounded-full shadow-md flex items-center gap-2 transition-all"
        >
          <Printer className="w-4 h-4" />
          Print / Save PDF
        </button>
      </div>

      {/* Printable Invoice Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 shadow-sm space-y-8 print:shadow-none print:border-slate-300">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b border-slate-200 pb-6">
          <div className="space-y-2">
            <CyberSetuLogo variant="full" size="md" showTagline={true} />
            <div className="text-xs text-slate-600 pt-2 space-y-0.5">
              <p className="font-bold text-[#0f223d]">{shop.name}</p>
              <p>{shop.address}</p>
              <p>
                Phone: {shop.phone} • Email: {shop.email}
              </p>
              {invoice.shopGstin && <p className="font-mono">GSTIN: {invoice.shopGstin}</p>}
            </div>
          </div>

          <div className="sm:text-right space-y-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" />
              PAID RECEIPT
            </span>
            <h1 className="text-2xl font-black text-[#0f223d] pt-1">{invoice.invoiceNumber}</h1>
            <p className="text-xs text-slate-500">Issued: {formatDate(invoice.issuedAt)}</p>
            <p className="text-xs text-slate-500 font-mono">Order: {order.orderNumber}</p>
          </div>
        </div>

        {/* Bill To & Payment Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
          <div className="p-4 bg-[#f7f6f2] rounded-2xl border border-slate-200/80 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Billed To
            </span>
            <p className="font-bold text-sm text-[#0f223d]">{invoice.customerName}</p>
            <p className="font-mono text-slate-600">+91 {order.customerPhone}</p>
          </div>

          <div className="p-4 bg-[#f7f6f2] rounded-2xl border border-slate-200/80 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Payment Reference
            </span>
            <p className="font-bold text-sm text-[#0f223d]">
              {payment?.paymentMethod?.replace(/_/g, " ") || "Verified Payment"}
            </p>
            <p className="font-mono text-[11px] text-slate-600 break-all">
              Txn ID: {payment?.gatewayTxnId || "COUNTER-VERIFIED"}
            </p>
          </div>
        </div>

        {/* Line Items */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider">
                <th className="py-3">Description</th>
                <th className="py-3 text-center">Qty</th>
                <th className="py-3 text-right">Rate</th>
                <th className="py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoice.items?.map((item: any, i: number) => (
                <tr key={i}>
                  <td className="py-3.5 font-semibold text-[#0f223d]">{item.label}</td>
                  <td className="py-3.5 text-center text-slate-600">{item.quantity}</td>
                  <td className="py-3.5 text-right text-slate-600">
                    {formatCurrency(item.unitPrice)}
                  </td>
                  <td className="py-3.5 text-right font-bold text-[#0f223d]">
                    {formatCurrency(item.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="border-t border-slate-200 pt-4 flex justify-end">
          <div className="w-full sm:w-64 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold">{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Tax / GST</span>
              <span className="font-semibold">{formatCurrency(invoice.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-base font-black text-[#0f223d] border-t border-slate-200 pt-2">
              <span>Total Paid</span>
              <span className="text-orange-600">{formatCurrency(invoice.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Footer Note */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
            <ShieldCheck className="w-4 h-4" />
            DPDP Act 2023 Compliant Receipt • Zero Document Retention
          </span>
          <span>Computer-generated receipt</span>
        </div>
      </div>
    </div>
  );
}
