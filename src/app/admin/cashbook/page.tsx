"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  RefreshCw,
  Loader2,
  X,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function AdminCashBookPage() {
  const [entries, setEntries] = useState<any[]>([]);
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    netBalance: 0,
    incomeCount: 0,
    expenseCount: 0,
  });
  const [filterType, setFilterType] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [entryType, setEntryType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [category, setCategory] = useState("PAPER_STOCK");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const loadCashBook = useCallback(async () => {
    setLoading(true);
    try {
      const qs = filterType ? `?entryType=${filterType}` : "";
      const res = await fetch(`/api/admin/cashbook${qs}`);
      const data = await res.json();
      if (data.entries) setEntries(data.entries);
      if (data.summary) setSummary(data.summary);
    } catch (e) {
      console.error("Failed to fetch cashbook", e);
    } finally {
      setLoading(false);
    }
  }, [filterType]);

  useEffect(() => {
    loadCashBook();
  }, [loadCashBook]);

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0 || !description.trim()) return;

    setSaving(true);
    try {
      const res = await fetch("/api/admin/cashbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entryType,
          category,
          amount: numAmount,
          description,
        }),
      });
      if (res.ok) {
        setModalOpen(false);
        setAmount("");
        setDescription("");
        loadCashBook();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to add entry");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Wallet className="w-7 h-7 text-emerald-600" />
            Daily CashBook & Ledger
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Automated revenue logs from online/counter payments + manual shop expenses.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadCashBook}
            className="p-2 border border-slate-300 rounded-xl hover:bg-white transition-colors"
          >
            <RefreshCw className={`w-4 h-4 text-slate-600 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Record Expense / Entry
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4" />
            Total Income ({summary.incomeCount})
          </span>
          <div className="text-2xl font-black text-slate-900">
            {formatCurrency(summary.totalIncome)}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs font-semibold text-red-600 flex items-center gap-1.5">
            <TrendingDown className="w-4 h-4" />
            Total Expenses ({summary.expenseCount})
          </span>
          <div className="text-2xl font-black text-slate-900">
            {formatCurrency(summary.totalExpense)}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <span className="text-xs font-semibold text-blue-600 flex items-center gap-1.5">
            <Wallet className="w-4 h-4" />
            Net Cash Balance
          </span>
          <div className="text-2xl font-black text-slate-900">
            {formatCurrency(summary.netBalance)}
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2">
        {[
          { label: "All Entries", value: "" },
          { label: "Income Only", value: "INCOME" },
          { label: "Expenses Only", value: "EXPENSE" },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setFilterType(f.value)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
              filterType === f.value
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-300"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Entries Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Description</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Loading ledger...
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    No cashbook entries recorded yet.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                      {formatDate(entry.entryDate)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                          entry.entryType === "INCOME"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-red-50 text-red-700 border border-red-200"
                        }`}
                      >
                        {entry.entryType}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">
                      {entry.category.replace(/_/g, " ")}
                    </td>
                    <td className="py-3.5 px-4 text-slate-800">{entry.description}</td>
                    <td
                      className={`py-3.5 px-4 text-right font-black ${
                        entry.entryType === "INCOME" ? "text-emerald-700" : "text-red-600"
                      }`}
                    >
                      {entry.entryType === "INCOME" ? "+" : "-"}
                      {formatCurrency(entry.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Entry Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 relative">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="text-lg font-extrabold text-slate-900">Record CashBook Entry</h2>

            <form onSubmit={handleAddEntry} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Entry Type</label>
                <select
                  value={entryType}
                  onChange={(e) => {
                    const val = e.target.value as "EXPENSE" | "INCOME";
                    setEntryType(val);
                    setCategory(val === "EXPENSE" ? "PAPER_STOCK" : "SERVICE_FEE");
                  }}
                  className="w-full p-2.5 border border-slate-300 rounded-xl"
                >
                  <option value="EXPENSE">Expense</option>
                  <option value="INCOME">Manual Income</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl"
                >
                  {entryType === "EXPENSE" ? (
                    <>
                      <option value="PAPER_STOCK">Paper Stock</option>
                      <option value="ELECTRICITY">Electricity / Internet</option>
                      <option value="TONER_MAINTENANCE">Toner & Printer Maintenance</option>
                      <option value="MISC_EXPENSE">Misc Shop Expense</option>
                    </>
                  ) : (
                    <>
                      <option value="SERVICE_FEE">Walk-in Service Fee</option>
                      <option value="PRINTING">Walk-in Xerox / Print</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount (INR)</label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 450"
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. JK Copier A4 5-Ream Box"
                  className="w-full p-2.5 border border-slate-300 rounded-xl"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Ledger Entry
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
