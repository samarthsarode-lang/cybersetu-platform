"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  Trash2,
  Eye,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  Lock,
  FileCheck,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterAction, setFilterAction] = useState("ALL");
  const [runningSweeper, setRunningSweeper] = useState(false);
  const [sweeperResult, setSweeperResult] = useState<any | null>(null);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/audit-logs?action=${filterAction}`);
      const data = await res.json();
      if (data.logs) setLogs(data.logs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [filterAction]);

  const handleRunSweeper = async () => {
    setRunningSweeper(true);
    setSweeperResult(null);
    try {
      const res = await fetch("/api/admin/purge/run-sweeper", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setSweeperResult(data.summary);
        loadLogs();
      } else {
        alert(data.error || "Sweeper run failed");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setRunningSweeper(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Verified Deletion & Security Audit Trail
            </h1>
            <span className="text-[10px] font-bold px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full uppercase tracking-wider flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              DPDP Act 2023 Verified
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Immutable, zero-PII cryptographic audit log tracking document access, watermarked views, and permanent unlinking from disk storage.
          </p>
        </div>

        <button
          onClick={handleRunSweeper}
          disabled={runningSweeper}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-2 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${runningSweeper ? "animate-spin" : ""}`} />
          {runningSweeper ? "Sweeping Vault..." : "Run Sweeper Now"}
        </button>
      </div>

      {sweeperResult && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Sweeper Completed:</strong> Purged {sweeperResult.expiredCertificatesPurged} expired certificates and {sweeperResult.orphanedUploadsPurged} abandoned uploads.
            </span>
          </div>
          <span className="text-[10px] text-emerald-700 font-mono">
            {formatDate(sweeperResult.timestamp)}
          </span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200 overflow-x-auto">
        {[
          { key: "ALL", label: "All Audit Events" },
          { key: "PERMANENT_PURGE", label: "Permanent Purges Only" },
          { key: "VIEW_DOCUMENT", label: "Document Views Only" },
          { key: "UPDATE_ORDER_STATUS", label: "Order Status Updates" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilterAction(tab.key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
              filterAction === tab.key
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Audit Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider">
              <tr>
                <th className="py-3 px-4">Event & Action</th>
                <th className="py-3 px-4">Order / Resource</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Cryptographic Checksum / Proof</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4 text-right">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Loading audit trail...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No audit records found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const isPurge = log.action === "PERMANENT_PURGE";
                  const isView = log.action === "VIEW_DOCUMENT";

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            isPurge
                              ? "bg-red-100 text-red-700"
                              : isView
                              ? "bg-blue-100 text-blue-700"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {isPurge ? (
                            <Trash2 className="w-3 h-3" />
                          ) : isView ? (
                            <Eye className="w-3 h-3" />
                          ) : (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          {log.action.replace(/_/g, " ")}
                        </span>
                        {log.metadata?.triggerType && (
                          <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">
                            Trigger: {log.metadata.triggerType}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        {log.metadata?.orderNumber || log.resourceId.slice(0, 12)}
                      </td>

                      <td className="py-3.5 px-4 text-slate-700">
                        <span className="font-semibold block">
                          {log.actor?.fullName || "System Engine"}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {log.actor?.role || "AUTO_SWEEPER"}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600 max-w-xs truncate">
                        {log.metadata?.sha256 ? (
                          <span title={log.metadata.sha256}>
                            SHA-256: {log.metadata.sha256.slice(0, 18)}...
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                        {formatDate(log.timestamp)}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {log.metadata?.verification || "LOGGED_OK"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
