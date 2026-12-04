"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Printer,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Eye,
  Play,
  RotateCcw,
  Wifi,
  WifiOff,
  Plus,
  FileText,
  AlertTriangle,
  Copy,
  Zap,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface PrintJob {
  id: string;
  orderId: string;
  totalPages: number;
  totalCopies: number;
  colorMode: string;
  paperSize: string;
  duplexMode: string;
  printStatus: "QUEUED" | "SPOOLING" | "PRINTED" | "FAILED";
  errorLog: string | null;
  printerName: string | null;
  queuedAt: string;
  printedAt: string | null;
  order: {
    orderNumber: string;
    status: string;
    totalAmount: number;
    customerNotes: string | null;
    printConfig: any;
    createdAt: string;
    customer: { phone: string; fullName: string | null };
    documents: Array<{
      id: string;
      fileName: string;
      fileSize: number;
      purgeStatus: string;
    }>;
  };
  agentDevice: { deviceName: string; isOnline: boolean; lastSeenAt: string } | null;
}

interface AgentDevice {
  id: string;
  deviceName: string;
  isOnline: boolean;
  lastSeenAt: string | null;
  registeredAt: string;
  _count: { printJobs: number };
}

const STATUS_COLORS: Record<string, string> = {
  QUEUED:   "bg-amber-100 text-amber-800 border-amber-200",
  SPOOLING: "bg-blue-100 text-blue-800 border-blue-200",
  PRINTED:  "bg-emerald-100 text-emerald-800 border-emerald-200",
  FAILED:   "bg-red-100 text-red-800 border-red-200",
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  QUEUED:   <Clock className="w-3 h-3" />,
  SPOOLING: <Loader2 className="w-3 h-3 animate-spin" />,
  PRINTED:  <CheckCircle2 className="w-3 h-3" />,
  FAILED:   <XCircle className="w-3 h-3" />,
};

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function RegisterAgentModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [deviceName, setDeviceName] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ deviceToken: string; deviceName: string } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleRegister() {
    if (!deviceName.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/print-queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceName }),
      });
      const data = await res.json();
      if (data.success) {
        setResult({ deviceToken: data.device.deviceToken, deviceName: data.device.deviceName });
        onSuccess();
      } else {
        alert(data.error || "Failed to register device");
      }
    } finally {
      setLoading(false);
    }
  }

  function copyToken() {
    if (result) {
      navigator.clipboard.writeText(result.deviceToken);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-slate-900 text-lg">
          <Printer className="w-5 h-5 text-blue-600" />
          Register Print Agent Device
        </div>

        {!result ? (
          <>
            <p className="text-xs text-slate-500">
              Register a new local print agent. The device token will be shown once — save it immediately.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Device Name (e.g. Counter-1-HP-LaserJet)
              </label>
              <input
                type="text"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                placeholder="e.g. Front Desk Canon MF3010"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-xl hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleRegister}
                disabled={loading || !deviceName.trim()}
                className="px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1.5"
              >
                {loading && <Loader2 className="w-3 h-3 animate-spin" />}
                Register Device
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              Device <strong>{result.deviceName}</strong> registered successfully!
            </div>
            <div>
              <label className="block text-xs font-semibold text-red-700 mb-1 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                Device Token — SAVE NOW (shown only once!)
              </label>
              <div className="flex items-center gap-2">
                <code className="flex-1 p-3 bg-slate-900 text-green-400 rounded-xl text-[11px] font-mono break-all">
                  {result.deviceToken}
                </code>
                <button
                  onClick={copyToken}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition-colors"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              {copied && <p className="text-xs text-emerald-600 mt-1 font-medium">✓ Copied to clipboard</p>}
            </div>
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-800 space-y-1">
              <p className="font-semibold">Run the Print Agent:</p>
              <code className="block bg-blue-900 text-blue-100 px-2 py-1.5 rounded text-[11px] font-mono">
                node print-agent/agent.js --token {result.deviceToken.slice(0, 12)}...
              </code>
            </div>
            <button
              onClick={onClose}
              className="w-full px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-xl hover:bg-slate-800"
            >
              Close
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function BrowserPrintModal({
  job,
  onClose,
  onPrinted,
}: {
  job: PrintJob;
  onClose: () => void;
  onPrinted: () => void;
}) {
  const [dispatching, setDispatching] = useState(false);
  const [marking, setMarking] = useState(false);

  async function dispatch() {
    setDispatching(true);
    try {
      const res = await fetch(`/api/admin/print-queue/${job.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "DISPATCH" }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
    } finally {
      setDispatching(false);
    }
  }

  async function openDoc(docId: string) {
    window.open(`/api/admin/print-queue/${job.id}?action=stream-doc&docId=${docId}`, "_blank");
  }

  async function markPrinted() {
    setMarking(true);
    try {
      const res = await fetch(`/api/admin/print-queue/${job.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "MARK_PRINTED" }),
      });
      const data = await res.json();
      if (data.success) onPrinted();
      else alert(data.error);
    } finally {
      setMarking(false);
    }
  }

  const cfg = job.order.printConfig;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-slate-900 text-lg">
            <Printer className="w-5 h-5 text-blue-600" />
            Browser Print — {job.order.orderNumber}
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg">
            <XCircle className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        {/* Config summary */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          {[
            { label: "Color", value: cfg?.colorMode === "COLOR" ? "Full Color" : "B&W" },
            { label: "Paper", value: cfg?.paperSize || "A4" },
            { label: "Sides", value: cfg?.duplexMode === "DUPLEX" ? "Duplex" : "Simplex" },
            { label: "Pages", value: cfg?.pages || job.totalPages },
            { label: "Copies", value: cfg?.copies || job.totalCopies },
            { label: "Finishing", value: cfg?.finishing || "NONE" },
          ].map(({ label, value }) => (
            <div key={label} className="p-2.5 bg-slate-50 rounded-xl">
              <span className="text-slate-500 block text-[10px]">{label}</span>
              <span className="font-bold text-slate-900">{value}</span>
            </div>
          ))}
        </div>

        {job.order.customerNotes && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
            <strong>Customer Note:</strong> {job.order.customerNotes}
          </div>
        )}

        {/* Documents list */}
        <div>
          <p className="text-xs font-semibold text-slate-700 mb-2">
            Documents to Print ({job.order.documents.length})
          </p>
          <div className="space-y-2">
            {job.order.documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-500" />
                  <div>
                    <p className="text-xs font-medium text-slate-800 truncate max-w-[200px]">
                      {doc.fileName}
                    </p>
                    <p className="text-[10px] text-slate-500">{formatFileSize(doc.fileSize)}</p>
                  </div>
                </div>
                <button
                  onClick={() => openDoc(doc.id)}
                  className="px-3 py-1.5 bg-blue-600 text-white text-[11px] font-bold rounded-lg hover:bg-blue-700 flex items-center gap-1 shadow-sm"
                >
                  <Eye className="w-3 h-3" />
                  View & Print
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 space-y-1">
          <p className="font-semibold text-slate-700">Instructions:</p>
          <ol className="list-decimal list-inside space-y-0.5">
            <li>Click "View & Print" to open the document in a new tab</li>
            <li>Use Ctrl+P (or browser print) to send to your physical printer</li>
            <li>Once all documents are printed, click "Mark as Printed" below</li>
          </ol>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 text-xs font-semibold text-slate-600 border border-slate-300 rounded-xl hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            onClick={markPrinted}
            disabled={marking}
            className="flex-1 px-4 py-2.5 text-xs font-bold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-md"
          >
            {marking ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            Mark as Printed & Auto-Purge Docs
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PrintQueuePage() {
  const [jobs, setJobs] = useState<PrintJob[]>([]);
  const [agents, setAgents] = useState<AgentDevice[]>([]);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [printingJob, setPrintingJob] = useState<PrintJob | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : "";
      const res = await fetch(`/api/admin/print-queue${qs}`);
      const data = await res.json();
      setJobs(data.printJobs || []);
      setAgents(data.agentDevices || []);
      setStats(data.stats || {});
    } catch (err) {
      console.error("Failed to load print queue", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000); // Auto-refresh every 15s
    return () => clearInterval(interval);
  }, [fetchData]);

  async function handleAction(jobId: string, action: string) {
    setActionLoading(jobId + action);
    try {
      const res = await fetch(`/api/admin/print-queue/${jobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (data.success) {
        await fetchData();
      } else {
        alert(data.error || "Action failed");
      }
    } finally {
      setActionLoading(null);
    }
  }

  const totalQueued = stats["QUEUED"] || 0;
  const totalSpooling = stats["SPOOLING"] || 0;
  const totalPrinted = stats["PRINTED"] || 0;
  const totalFailed = stats["FAILED"] || 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Printer className="w-7 h-7 text-blue-600" />
            Print Queue Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage remote Xerox jobs · Dispatch to hardware agents · DPDP auto-purge on completion
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className="p-2 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 text-slate-600 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={() => setShowRegisterModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Register Agent Device
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Queued", value: totalQueued, color: "amber", icon: <Clock className="w-4 h-4" /> },
          { label: "Spooling", value: totalSpooling, color: "blue", icon: <Loader2 className="w-4 h-4" /> },
          { label: "Printed", value: totalPrinted, color: "emerald", icon: <CheckCircle2 className="w-4 h-4" /> },
          { label: "Failed", value: totalFailed, color: "red", icon: <XCircle className="w-4 h-4" /> },
        ].map(({ label, value, color, icon }) => (
          <div key={label} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className={`flex items-center gap-1.5 text-${color}-600 text-xs font-semibold mb-1`}>
              {icon}
              {label}
            </div>
            <div className="text-2xl font-black text-slate-900">{value}</div>
          </div>
        ))}
      </div>

      {/* Connected Agents */}
      {agents.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
          <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-600" />
            Hardware Print Agents
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {agents.map((agent) => (
              <div
                key={agent.id}
                className={`flex items-center gap-3 p-3 rounded-xl border ${
                  agent.isOnline ? "bg-emerald-50 border-emerald-200" : "bg-slate-50 border-slate-200"
                }`}
              >
                {agent.isOnline ? (
                  <Wifi className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <WifiOff className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">{agent.deviceName}</p>
                  <p className="text-[10px] text-slate-500">
                    {agent.isOnline ? "Online" : "Offline"} · {agent._count.printJobs} jobs total
                  </p>
                </div>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                    agent.isOnline
                      ? "bg-emerald-200 text-emerald-800"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {agent.isOnline ? "LIVE" : "OFFLINE"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {["", "QUEUED", "SPOOLING", "PRINTED", "FAILED"].map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-4 py-2 rounded-full text-xs font-bold shrink-0 transition-all ${
              statusFilter === status
                ? "bg-slate-900 text-white shadow"
                : "bg-white text-slate-600 border border-slate-300 hover:border-slate-400"
            }`}
          >
            {status || "All Jobs"}
          </button>
        ))}
      </div>

      {/* Print Jobs List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 bg-slate-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
          <Printer className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No print jobs</h3>
          <p className="text-xs text-slate-500 mt-1">
            {statusFilter ? `No ${statusFilter.toLowerCase()} jobs found` : "Print orders will appear here"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
            >
              {/* Job Row */}
              <div className="p-4 flex flex-wrap items-center gap-4">
                {/* Status badge */}
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                    STATUS_COLORS[job.printStatus]
                  }`}
                >
                  {STATUS_ICONS[job.printStatus]}
                  {job.printStatus}
                </span>

                {/* Order info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{job.order.orderNumber}</span>
                    <span className="text-xs text-slate-500">
                      · {job.totalPages} pages · {job.totalCopies} copies ·{" "}
                      {job.colorMode === "COLOR" ? "Color" : "B&W"} · {job.paperSize} ·{" "}
                      {job.duplexMode === "DUPLEX" ? "Duplex" : "Simplex"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-500">
                    <span>
                      {job.order.customer.fullName || job.order.customer.phone}
                    </span>
                    <span className="font-semibold text-slate-700">
                      {formatCurrency(job.order.totalAmount)}
                    </span>
                    <span>
                      {new Date(job.queuedAt).toLocaleString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                        day: "2-digit",
                        month: "short",
                      })}
                    </span>
                    {job.order.documents.length > 0 && (
                      <span className="flex items-center gap-1">
                        <FileText className="w-3 h-3" />
                        {job.order.documents.length} file{job.order.documents.length > 1 ? "s" : ""}
                      </span>
                    )}
                    {job.agentDevice && (
                      <span className="flex items-center gap-1 text-blue-600">
                        <Printer className="w-3 h-3" />
                        {job.agentDevice.deviceName}
                      </span>
                    )}
                  </div>
                  {job.errorLog && (
                    <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      {job.errorLog}
                    </p>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-2 shrink-0">
                  {job.printStatus === "QUEUED" && (
                    <>
                      <button
                        onClick={() => setPrintingJob(job)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Browser Print
                      </button>
                      <button
                        onClick={() => handleAction(job.id, "DISPATCH")}
                        disabled={actionLoading === job.id + "DISPATCH"}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50"
                      >
                        {actionLoading === job.id + "DISPATCH" ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        Send to Agent
                      </button>
                    </>
                  )}

                  {job.printStatus === "SPOOLING" && (
                    <>
                      <button
                        onClick={() => handleAction(job.id, "MARK_PRINTED")}
                        disabled={actionLoading === job.id + "MARK_PRINTED"}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50"
                      >
                        {actionLoading === job.id + "MARK_PRINTED" ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        Mark Printed
                      </button>
                      <button
                        onClick={() => handleAction(job.id, "MARK_FAILED")}
                        disabled={actionLoading === job.id + "MARK_FAILED"}
                        className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-800 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Fail
                      </button>
                    </>
                  )}

                  {job.printStatus === "FAILED" && (
                    <button
                      onClick={() => handleAction(job.id, "REQUEUE")}
                      disabled={actionLoading === job.id + "REQUEUE"}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50"
                    >
                      {actionLoading === job.id + "REQUEUE" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RotateCcw className="w-3.5 h-3.5" />
                      )}
                      Requeue
                    </button>
                  )}

                  {job.printStatus === "PRINTED" && (
                    <span className="flex items-center gap-1 text-xs text-emerald-700 font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Docs Auto-Purged
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      {showRegisterModal && (
        <RegisterAgentModal
          onClose={() => setShowRegisterModal(false)}
          onSuccess={() => {
            fetchData();
          }}
        />
      )}

      {printingJob && (
        <BrowserPrintModal
          job={printingJob}
          onClose={() => setPrintingJob(null)}
          onPrinted={() => {
            setPrintingJob(null);
            fetchData();
          }}
        />
      )}
    </div>
  );
}
