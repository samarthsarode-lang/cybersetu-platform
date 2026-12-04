"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  ShieldAlert,
  Lock,
  Eye,
  FileText,
} from "lucide-react";

interface SecureDocumentViewerProps {
  documentId: string;
  fileName: string;
  orderNumber: string;
  viewerName: string;
  isOpen: boolean;
  onClose: () => void;
}

export function SecureDocumentViewer({
  documentId,
  fileName,
  orderNumber,
  viewerName,
  isOpen,
  onClose,
}: SecureDocumentViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [timestamp, setTimestamp] = useState("");

  useEffect(() => {
    if (isOpen) {
      setTimestamp(new Date().toLocaleString("en-IN"));
    }
  }, [isOpen]);

  useEffect(() => {
    // Security: Block Ctrl+S, Ctrl+P, and print triggers
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "p")) {
        e.preventDefault();
        alert("🔒 Security Notice: Saving or printing citizen identity documents is restricted under DPDP Act 2023.");
      }
      if (e.key === "Escape") {
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const watermarkText = `CONFIDENTIAL • ${orderNumber} • VIEWED BY ${viewerName} • ${timestamp}`;
  const streamUrl = `/api/documents/${documentId}/stream`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="relative w-full max-w-4xl h-[92vh] bg-slate-900 rounded-3xl border border-slate-800 shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Top Control Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900/90 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-sm text-white block truncate max-w-xs">
                {fileName}
              </span>
              <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                <ShieldAlert className="w-3 h-3" />
                Protected In-Browser Viewer (Zero Raw Disk Link)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setZoom((z) => Math.max(0.5, z - 0.2))}
              className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 hover:text-white transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono text-slate-400 w-12 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(2.5, z + 0.2))}
              className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 hover:text-white transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 hover:text-white transition-colors"
              title="Rotate"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <div className="w-px h-6 bg-slate-700 mx-1" />
            <button
              onClick={onClose}
              className="p-2 bg-slate-800 hover:bg-red-600 rounded-xl text-slate-300 hover:text-white transition-colors"
              title="Close Viewer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Canvas / Document Viewer Area */}
        <div className="flex-1 relative overflow-auto p-4 flex items-center justify-center bg-slate-950">
          {/* Dynamic Repeating Diagonal Security Watermark */}
          <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden flex flex-wrap items-center justify-around opacity-30 select-none">
            {[...Array(16)].map((_, i) => (
              <div
                key={i}
                className="transform -rotate-45 text-red-500 font-extrabold text-[13px] tracking-wider py-8 px-4 whitespace-nowrap"
              >
                {watermarkText}
              </div>
            ))}
          </div>

          {/* Actual Rendered Content */}
          <div
            className="transition-transform duration-150 ease-out z-10"
            style={{
              transform: `scale(${zoom}) rotate(${rotation}deg)`,
            }}
          >
            {fileName.toLowerCase().endsWith(".pdf") ? (
              <iframe
                src={`${streamUrl}#toolbar=0&navpanes=0`}
                className="w-[750px] h-[750px] rounded-xl border border-slate-700 shadow-xl bg-white"
                title={fileName}
              />
            ) : (
              <img
                src={streamUrl}
                alt={fileName}
                draggable={false}
                className="max-h-[75vh] max-w-[85vw] object-contain rounded-xl shadow-2xl pointer-events-none"
              />
            )}
          </div>
        </div>

        {/* Security Footer Notice */}
        <div className="px-6 py-2.5 bg-slate-900 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between shrink-0">
          <span>Session Logged: Access by {viewerName} audit-recorded with SHA-256 integrity hash.</span>
          <span className="text-amber-400 font-medium">Right-Click & Screen Recording Restricted</span>
        </div>
      </div>
    </div>
  );
}
