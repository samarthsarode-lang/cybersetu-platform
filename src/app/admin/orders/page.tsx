"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileText,
  Clock,
  Eye,
  CheckCircle2,
  AlertCircle,
  Upload,
  UserCheck,
  Search,
  Lock,
  ArrowRight,
  Filter,
  X,
  Wallet,
} from "lucide-react";
import { SecureDocumentViewer } from "@/components/SecureDocumentViewer";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function AdminOrdersQueuePage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Secure Document Viewer State
  const [viewerDoc, setViewerDoc] = useState<any | null>(null);

  // Delivery Modal State
  const [deliverModalOrder, setDeliverModalOrder] = useState<any | null>(null);
  const [deliveryFile, setDeliveryFile] = useState<File | null>(null);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [delivering, setDelivering] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordersRes, usersRes, meRes] = await Promise.all([
        fetch(`/api/orders?status=${activeFilter}`),
        fetch(`/api/admin/users`),
        fetch(`/api/auth/me`),
      ]);

      const ordersData = await ordersRes.json();
      const usersData = await usersRes.json();
      const meData = await meRes.json();

      if (ordersData.orders) setOrders(ordersData.orders);
      if (usersData.users) {
        setStaffList(
          usersData.users.filter((u: any) => u.role === "OPERATOR" || u.role === "ADMIN")
        );
      }
      if (meData.user) setCurrentUser(meData.user);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeFilter]);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        loadData();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to update status");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAssignStaff = async (orderId: string, staffId: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffId }),
      });
      if (res.ok) {
        loadData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRecordOfflinePayment = async (orderId: string, method: "CASH_AT_COUNTER" | "SHOP_OFFLINE_UPI") => {
    try {
      const res = await fetch("/api/admin/payments/offline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, paymentMethod: method }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record payment");
      loadData();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleDeliverCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliveryFile || !deliverModalOrder) return;

    setDelivering(true);
    try {
      // 1. Upload certificate to vault
      const formData = new FormData();
      formData.append("file", deliveryFile);
      formData.append("category", "OPERATOR_OUTPUT");

      const uploadRes = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadData.error || "Upload failed");

      // 2. Deliver and mark order as DELIVERED
      const deliverRes = await fetch(`/api/orders/${deliverModalOrder.id}/deliver`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          document: uploadData.document,
          note: deliveryNote || "Certificate processed and delivered",
        }),
      });

      const deliverData = await deliverRes.json();
      if (!deliverRes.ok) throw new Error(deliverData.error || "Delivery failed");

      setDeliverModalOrder(null);
      setDeliveryFile(null);
      setDeliveryNote("");
      loadData();
    } catch (err: any) {
      alert(err.message || "Failed to deliver certificate");
    } finally {
      setDelivering(false);
    }
  };

  const filteredOrders = orders.filter((o) =>
    o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
    (o.customer?.fullName || "").toLowerCase().includes(search.toLowerCase()) ||
    o.customer?.phone.includes(search) ||
    (o.service?.title || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Application Processing Queue
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Review citizen documents in the watermarked viewer, advance processing stages, and upload finished certificates.
        </p>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-3.5 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {["ALL", "SUBMITTED", "IN_REVIEW", "PROCESSING", "DELIVERED", "COMPLETED"].map((st) => (
            <button
              key={st}
              onClick={() => setActiveFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                activeFilter === st
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {st.replace(/_/g, " ")}
            </button>
          ))}
        </div>

        <div className="relative max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search order no, customer, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider">
              <tr>
                <th className="py-3 px-4">Order Details</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Current Status</th>
                <th className="py-3 px-4">Assigned Staff</th>
                <th className="py-3 px-4">Inspection</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Loading order queue...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No orders in queue.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-extrabold text-slate-900 block font-mono text-sm">
                        {order.orderNumber}
                      </span>
                      <span className="text-[11px] font-semibold text-blue-700 block truncate max-w-xs">
                        {order.service?.title || "Cyber Cafe Service"}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {formatDate(order.createdAt)} • {formatCurrency(order.totalAmount)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900 block">
                        {order.customer?.fullName || "Customer"}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        +91 {order.customer?.phone}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                        className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:bg-white focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="SUBMITTED">Submitted</option>
                        <option value="PAYMENT_PENDING">Payment Pending</option>
                        <option value="PAID">Paid</option>
                        <option value="IN_REVIEW">In Review</option>
                        <option value="NEEDS_MORE_INFO">Needs More Info</option>
                        <option value="PROCESSING">Processing</option>
                        <option value="DELIVERED">Delivered</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="REJECTED">Rejected</option>
                        <option value="CANCELLED">Cancelled</option>
                      </select>
                    </td>

                    <td className="py-3.5 px-4">
                      <select
                        value={order.assignedStaffId || ""}
                        onChange={(e) => handleAssignStaff(order.id, e.target.value)}
                        className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:bg-white focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Unassigned</option>
                        {staffList.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.fullName || st.phone}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3.5 px-4">
                      <Link
                        href={`/orders/${order.id}`}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-blue-100 hover:text-blue-700 text-slate-700 rounded-lg font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect ({order._count?.documents || 0})
                      </Link>
                    </td>

                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      {["SUBMITTED", "PAYMENT_PENDING"].includes(order.status) && (
                        <button
                          onClick={() => handleRecordOfflinePayment(order.id, "CASH_AT_COUNTER")}
                          className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold inline-flex items-center gap-1 shadow-sm transition-all"
                          title="Record Cash Payment at Counter"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          Collect Cash
                        </button>
                      )}
                      {order.status !== "DELIVERED" && order.status !== "COMPLETED" ? (
                        <button
                          onClick={() => setDeliverModalOrder(order)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold inline-flex items-center gap-1 shadow-sm transition-all"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Deliver Cert
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          Delivered
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Deliver Certificate Modal */}
      {deliverModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <button
              onClick={() => setDeliverModalOrder(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">
                Deliver Finished Certificate
              </span>
              <h2 className="text-lg font-black text-slate-900">
                {deliverModalOrder.orderNumber}
              </h2>
              <span className="text-xs text-slate-500">
                Customer: {deliverModalOrder.customer?.fullName} (+91 {deliverModalOrder.customer?.phone})
              </span>
            </div>

            <form onSubmit={handleDeliverCertificate} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Upload Finished PDF / Certificate
                </label>
                <input
                  type="file"
                  required
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setDeliveryFile(e.target.files?.[0] || null)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Delivery Note (Customer visible)
                </label>
                <textarea
                  rows={2}
                  value={deliveryNote}
                  placeholder="e.g. Your certificate is verified by Tahsildar with digital signature."
                  onChange={(e) => setDeliveryNote(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl resize-none text-xs"
                />
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800">
                🔒 Delivering will set an automatic 48-hour download TTL for the customer, after which input documents will be permanently purged under the DPDP Act 2023.
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeliverModalOrder(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={delivering || !deliveryFile}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-md shadow-emerald-500/20"
                >
                  {delivering ? "Encrypting & Delivering..." : "Confirm Delivery"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Secure Document Inspection Modal */}
      {viewerDoc && (
        <SecureDocumentViewer
          documentId={viewerDoc.id}
          fileName={viewerDoc.fileName}
          orderNumber={viewerDoc.orderNumber}
          viewerName={currentUser?.fullName || "Staff"}
          isOpen={Boolean(viewerDoc)}
          onClose={() => setViewerDoc(null)}
        />
      )}
    </div>
  );
}
