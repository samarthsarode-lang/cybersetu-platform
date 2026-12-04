"use client";

import React, { useState, useEffect } from "react";
import { ShieldCheck, X, Info } from "lucide-react";

export function DPDPConsentBanner() {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    const isDismissed = localStorage.getItem("cybersetu_dpdp_notice");
    if (!isDismissed) {
      setDismissed(false);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem("cybersetu_dpdp_notice", "true");
    setDismissed(true);
  };

  if (dismissed) return null;

  return (
    <div className="bg-[#efede8] text-[#0f223d] text-xs sm:text-sm py-2.5 px-4 border-b border-slate-200/90">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            <strong className="text-emerald-700">DPDP Act 2023 Compliant:</strong> We practice zero permanent document retention. Your uploaded identity cards are encrypted and permanently deleted immediately after your order is processed.
          </span>
        </div>
        <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
          <button
            onClick={handleDismiss}
            className="text-slate-500 hover:text-[#0f223d] transition-colors"
            title="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
