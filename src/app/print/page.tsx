"use client";

import React, { useState, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Printer,
  Upload,
  FileText,
  X,
  Loader2,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Trash2,
  Calculator,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface PrintQuote {
  breakdown: {
    pages: number;
    copies: number;
    colorMode: string;
    paperSize: string;
    duplexMode: string;
    finishing: string;
    ratePerPage: number;
    printCost: number;
    finishingCost: number;
  };
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
}

interface UploadedFile {
  file: File;
  id: string;
}

export default function PrintOrderPage() {
  const [step, setStep] = useState<"configure" | "upload" | "confirm" | "submitted">("configure");

  // Print configuration
  const [pages, setPages] = useState(10);
  const [copies, setCopies] = useState(1);
  const [colorMode, setColorMode] = useState<"BW" | "COLOR">("BW");
  const [paperSize, setPaperSize] = useState<"A4" | "A3" | "LEGAL">("A4");
  const [duplexMode, setDuplexMode] = useState<"SIMPLEX" | "DUPLEX">("SIMPLEX");
  const [finishing, setFinishing] = useState<"NONE" | "SPIRAL_BINDING" | "HARD_BINDING" | "LAMINATION">("NONE");
  const [customerNotes, setCustomerNotes] = useState("");

  // Quote
  const [quote, setQuote] = useState<PrintQuote | null>(null);
  const [quoteFetching, setQuoteFetching] = useState(false);

  // File upload
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Order submission
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<any>(null);

  const fetchQuote = useCallback(async () => {
    setQuoteFetching(true);
    try {
      const res = await fetch("/api/print/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pages, copies, colorMode, paperSize, duplexMode, finishing }),
      });
      const data = await res.json();
      if (data.success) setQuote(data.quote);
    } finally {
      setQuoteFetching(false);
    }
  }, [pages, copies, colorMode, paperSize, duplexMode, finishing]);

  // Auto-fetch quote when config changes
  React.useEffect(() => {
    const timer = setTimeout(fetchQuote, 300);
    return () => clearTimeout(timer);
  }, [fetchQuote]);

  function addFiles(newFiles: FileList | null) {
    if (!newFiles) return;
    const added: UploadedFile[] = Array.from(newFiles)
      .filter((f) => ["application/pdf", "image/jpeg", "image/png", "image/tiff"].includes(f.type))
      .map((f) => ({ file: f, id: Math.random().toString(36).slice(2) }));
    setFiles((prev) => [...prev, ...added].slice(0, 10)); // Max 10 files
  }

  function removeFile(id: string) {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }

  async function handleSubmit() {
    if (files.length === 0) {
      alert("Please upload at least one file");
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("pages", pages.toString());
      fd.append("copies", copies.toString());
      fd.append("colorMode", colorMode);
      fd.append("paperSize", paperSize);
      fd.append("duplexMode", duplexMode);
      fd.append("finishing", finishing);
      fd.append("customerNotes", customerNotes);
      files.forEach(({ file }) => fd.append("files", file));

      const res = await fetch("/api/print/order", { method: "POST", body: fd });
      const data = await res.json();

      if (data.success) {
        setOrderResult(data.order);
        setStep("submitted");
      } else {
        if (res.status === 401) {
          alert("Please log in to place a print order");
        } else {
          alert(data.error || "Failed to place order");
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <div className="min-h-screen bg-[#f7f6f2] text-[#0f223d] py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-2 glass-pill text-slate-600 hover:text-[#0f223d] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-extrabold text-[#0f223d] flex items-center gap-2">
              <Printer className="w-5 h-5 text-orange-600" />
              Remote Xerox & Print Order
            </h1>
            <p className="text-xs text-slate-500">
              Upload documents · Configure print settings · Processed at our cafe
            </p>
          </div>
        </div>

        {/* Step Indicator */}
        {step !== "submitted" && (
          <div className="flex items-center gap-2 text-xs">
            {["configure", "upload", "confirm"].map((s, i) => (
              <React.Fragment key={s}>
                <div
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold transition-all ${
                    step === s
                      ? "bg-[#0f223d] text-white shadow-sm"
                      : ["configure", "upload", "confirm"].indexOf(step) > i
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "glass-pill text-slate-500"
                  }`}
                >
                  {["configure", "upload", "confirm"].indexOf(step) > i ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[10px] font-bold">
                      {i + 1}
                    </span>
                  )}
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </div>
                {i < 2 && <div className="flex-1 h-px bg-slate-200" />}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* STEP 1: Configure */}
        {step === "configure" && (
          <div className="glass-panel rounded-3xl p-6 space-y-5">
            <h2 className="text-base font-bold text-[#0f223d] flex items-center gap-2">
              <Calculator className="w-4 h-4 text-orange-600" />
              Print Configuration
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Color Mode</label>
                <div className="flex gap-2">
                  {(["BW", "COLOR"] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setColorMode(m)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                        colorMode === m
                          ? m === "COLOR"
                            ? "bg-orange-600 border-orange-600 text-white shadow-sm"
                            : "bg-[#0f223d] border-[#0f223d] text-white shadow-sm"
                          : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {m === "BW" ? "B&W ₹2" : "Color ₹8"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Paper Size</label>
                <select
                  value={paperSize}
                  onChange={(e) => setPaperSize(e.target.value as any)}
                  className="w-full py-2.5 px-3 bg-white border border-slate-200 rounded-xl text-sm text-[#0f223d] focus:outline-none focus:ring-2 focus:ring-orange-400"
                >
                  <option value="A4">A4 (Standard)</option>
                  <option value="A3">A3 (Large — 2×)</option>
                  <option value="LEGAL">Legal (1.2×)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Pages per Set</label>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={pages}
                  onChange={(e) => setPages(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full py-2.5 px-3 bg-white border border-slate-200 rounded-xl text-sm text-[#0f223d] focus:outline-none focus:ring-2 focus:ring-orange-400 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Copies / Sets</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={copies}
                  onChange={(e) => setCopies(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full py-2.5 px-3 bg-white border border-slate-200 rounded-xl text-sm text-[#0f223d] focus:outline-none focus:ring-2 focus:ring-orange-400 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Print Sides</label>
                <select
                  value={duplexMode}
                  onChange={(e) => setDuplexMode(e.target.value as any)}
                  className="w-full py-2.5 px-3 bg-white border border-slate-200 rounded-xl text-sm text-[#0f223d] focus:outline-none focus:ring-2 focus:ring-orange-400"
                >
                  <option value="SIMPLEX">Single-Sided</option>
                  <option value="DUPLEX">Double-Sided</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Finishing</label>
                <select
                  value={finishing}
                  onChange={(e) => setFinishing(e.target.value as any)}
                  className="w-full py-2.5 px-3 bg-white border border-slate-200 rounded-xl text-sm text-[#0f223d] focus:outline-none focus:ring-2 focus:ring-orange-400"
                >
                  <option value="NONE">None</option>
                  <option value="SPIRAL_BINDING">Spiral Binding +₹50</option>
                  <option value="HARD_BINDING">Hard Binding +₹150</option>
                  <option value="LAMINATION">Lamination +₹15/pg</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Special Instructions (Optional)</label>
              <textarea
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="e.g. Print page 3 in color only, staple front cover separately..."
                rows={2}
                className="w-full py-2.5 px-3 bg-white border border-slate-200 rounded-xl text-sm text-[#0f223d] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none"
              />
            </div>

            {/* Live Quote */}
            <div className="p-4 bg-orange-50 border border-orange-200 rounded-2xl">
              <div className="flex items-center justify-between">
                <span className="text-xs text-orange-700 font-semibold uppercase tracking-wide">
                  {quoteFetching ? "Calculating..." : "Estimated Cost"}
                </span>
                {quoteFetching && <Loader2 className="w-3.5 h-3.5 text-orange-600 animate-spin" />}
              </div>
              {quote && !quoteFetching && (
                <>
                  <div className="text-3xl font-black text-[#0f223d] mt-1">
                    {formatCurrency(quote.totalAmount)}
                  </div>
                  <div className="flex flex-wrap gap-3 mt-2 text-[11px] text-slate-600">
                    <span>Print: {formatCurrency(quote.breakdown.printCost)}</span>
                    {quote.breakdown.finishingCost > 0 && (
                      <span>Finishing: {formatCurrency(quote.breakdown.finishingCost)}</span>
                    )}
                    <span>@ ₹{quote.breakdown.ratePerPage.toFixed(1)}/page</span>
                  </div>
                </>
              )}
            </div>

            <button
              onClick={() => setStep("upload")}
              className="w-full py-3 bg-[#0f223d] text-white font-extrabold rounded-2xl text-sm hover:bg-[#163156] flex items-center justify-center gap-2 shadow-md transition-all"
            >
              Continue to Upload
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 2: Upload Files */}
        {step === "upload" && (
          <div className="glass-panel rounded-3xl p-6 space-y-5">
            <h2 className="text-base font-bold text-[#0f223d] flex items-center gap-2">
              <Upload className="w-4 h-4 text-orange-600" />
              Upload Your Documents
            </h2>

            {/* Drop Zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                addFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                dragOver
                  ? "border-orange-500 bg-orange-50"
                  : "border-slate-300 bg-[#f7f6f2]/60 hover:border-orange-400 hover:bg-white"
              }`}
            >
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#0f223d]">
                Drag & drop files here, or click to browse
              </p>
              <p className="text-xs text-slate-500 mt-1">
                PDF, JPEG, PNG, TIFF · Max 50 MB per file · Up to 10 files
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.tiff,.tif"
                className="hidden"
                onChange={(e) => addFiles(e.target.files)}
              />
            </div>

            {/* File List */}
            {files.length > 0 && (
              <div className="space-y-2">
                {files.map(({ file, id }) => (
                  <div
                    key={id}
                    className="flex items-center gap-3 p-3 bg-[#f7f6f2] border border-slate-200 rounded-xl"
                  >
                    <FileText className="w-4 h-4 text-orange-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[#0f223d] truncate">{file.name}</p>
                      <p className="text-[10px] text-slate-500">{formatFileSize(file.size)}</p>
                    </div>
                    <button
                      onClick={() => removeFile(id)}
                      className="p-1.5 hover:bg-slate-200/70 rounded-lg transition-colors"
                    >
                      <X className="w-3.5 h-3.5 text-slate-500" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Privacy Notice */}
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex gap-2 text-xs text-emerald-800">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <div>
                <p className="font-semibold">Your documents are safe</p>
                <p className="text-emerald-700/80">
                  Files are encrypted with AES-256-GCM at rest. Permanently auto-deleted the moment your print job completes — DPDP Act 2023 compliant.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setStep("configure")}
                className="flex-1 py-3 glass-pill text-slate-600 hover:text-[#0f223d] font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                onClick={() => setStep("confirm")}
                disabled={files.length === 0}
                className="flex-1 py-3 bg-[#0f223d] text-white font-extrabold rounded-2xl text-sm hover:bg-[#163156] flex items-center justify-center gap-2 shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Review Order
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Confirm */}
        {step === "confirm" && quote && (
          <div className="glass-panel rounded-3xl p-6 space-y-5">
            <h2 className="text-base font-bold text-[#0f223d]">Review Your Order</h2>

            <div className="space-y-3">
              <div className="p-4 bg-[#f7f6f2] border border-slate-200 rounded-2xl space-y-2.5">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Print Config</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                  {[
                    ["Color Mode", colorMode === "COLOR" ? "Full Color" : "Black & White"],
                    ["Paper Size", paperSize],
                    ["Pages per Set", pages],
                    ["Copies / Sets", copies],
                    ["Print Sides", duplexMode === "DUPLEX" ? "Double-Sided" : "Single-Sided"],
                    ["Finishing", finishing === "NONE" ? "None" : finishing.replace(/_/g, " ")],
                  ].map(([label, value]) => (
                    <div key={String(label)} className="flex justify-between gap-2">
                      <span className="text-slate-500">{label}</span>
                      <span className="font-semibold text-[#0f223d]">{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-[#f7f6f2] border border-slate-200 rounded-2xl space-y-2">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  Files ({files.length})
                </p>
                {files.map(({ file, id }) => (
                  <div key={id} className="flex items-center gap-2 text-xs">
                    <FileText className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    <span className="text-[#0f223d] truncate">{file.name}</span>
                    <span className="text-slate-500 ml-auto shrink-0">{formatFileSize(file.size)}</span>
                  </div>
                ))}
              </div>

              {customerNotes && (
                <div className="p-3 bg-[#f7f6f2] border border-slate-200 rounded-xl text-xs text-slate-600">
                  <span className="font-semibold text-[#0f223d]">Note: </span>{customerNotes}
                </div>
              )}

              <div className="p-4 bg-orange-50 border border-orange-200 rounded-2xl">
                <div className="flex justify-between items-center text-sm mb-1">
                  <span className="text-slate-600">Print Cost</span>
                  <span className="font-bold text-[#0f223d]">{formatCurrency(quote.breakdown.printCost)}</span>
                </div>
                {quote.breakdown.finishingCost > 0 && (
                  <div className="flex justify-between items-center text-sm mb-1">
                    <span className="text-slate-600">Finishing</span>
                    <span className="font-bold text-[#0f223d]">{formatCurrency(quote.breakdown.finishingCost)}</span>
                  </div>
                )}
                <div className="border-t border-orange-200 pt-2 mt-2 flex justify-between items-center">
                  <span className="text-sm font-bold text-[#0f223d]">Total</span>
                  <span className="text-xl font-black text-orange-600">{formatCurrency(quote.totalAmount)}</span>
                </div>
                <p className="text-[10px] text-orange-700/80 mt-1">Pay at counter or online after confirmation</p>
              </div>
            </div>

            <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex gap-2 text-xs text-red-800">
              <Trash2 className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>
                All uploaded files will be <strong className="text-red-700">permanently deleted</strong> the
                moment your print job is completed. Zero copies retained.
              </span>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setStep("upload")}
                className="flex-1 py-3 glass-pill text-slate-600 hover:text-[#0f223d] font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 py-3 bg-orange-600 hover:bg-orange-700 text-white font-extrabold rounded-2xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-orange-600/20 disabled:opacity-50 transition-all"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Printer className="w-4 h-4" />
                )}
                {submitting ? "Placing Order..." : "Confirm & Place Order"}
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Submitted */}
        {step === "submitted" && orderResult && (
          <div className="glass-panel rounded-3xl p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-[#0f223d]">Order Placed!</h2>
              <p className="text-slate-600 text-sm mt-1">
                Your print job is in the queue at our cafe.
              </p>
            </div>

            <div className="p-4 bg-[#f7f6f2] border border-slate-200 rounded-2xl text-left space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Order Number</span>
                <span className="font-mono font-bold text-[#0f223d]">{orderResult.orderNumber}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Total Amount</span>
                <span className="font-bold text-orange-600">{formatCurrency(orderResult.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Status</span>
                <span className="font-semibold text-amber-700">In Queue</span>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 text-left flex gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>
                Your documents are encrypted and stored safely. They will be <strong>permanently auto-deleted</strong> once printing completes.
              </span>
            </div>

            <div className="flex gap-3">
              <Link
                href={`/orders/${orderResult.id}`}
                className="flex-1 py-3 bg-[#0f223d] text-white font-bold rounded-2xl text-sm text-center hover:bg-[#163156] transition-all"
              >
                Track Order
              </Link>
              <Link
                href="/"
                className="flex-1 py-3 glass-pill text-slate-600 hover:text-[#0f223d] font-semibold text-sm text-center transition-colors"
              >
                Back to Home
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
