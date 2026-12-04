"use client";

import React from "react";
import { CheckCircle2, Clock, AlertCircle, FileCheck, Trash2 } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface StatusHistoryItem {
  status: string;
  timestamp: string;
  updatedBy: string;
  note?: string;
}

interface OrderTimelineProps {
  currentStatus: string;
  history: StatusHistoryItem[];
}

const STEPS = [
  { key: "SUBMITTED", label: "Submitted", desc: "Documents uploaded" },
  { key: "IN_REVIEW", label: "In Review", desc: "Operator inspecting docs" },
  { key: "PROCESSING", label: "Processing", desc: "Govt portal submission" },
  { key: "DELIVERED", label: "Delivered", desc: "Certificate ready" },
  { key: "COMPLETED", label: "Completed", desc: "Documents purged" },
];

export function OrderTimeline({ currentStatus, history }: OrderTimelineProps) {
  const getStepIndex = (status: string) => {
    if (status === "PAYMENT_PENDING" || status === "PAID") return 0;
    if (status === "NEEDS_MORE_INFO") return 1;
    if (status === "READY_FOR_PICKUP" || status === "OUT_FOR_DELIVERY") return 2;
    return STEPS.findIndex((s) => s.key === status);
  };

  const activeIdx = getStepIndex(currentStatus);
  const isTerminated = ["REJECTED", "CANCELLED", "REFUNDED"].includes(currentStatus);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
          Order Progress Stepper
        </h3>
        <span
          className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
            isTerminated
              ? "bg-red-100 text-red-700"
              : currentStatus === "COMPLETED"
              ? "bg-slate-100 text-slate-700"
              : currentStatus === "DELIVERED"
              ? "bg-emerald-100 text-emerald-700"
              : "bg-blue-100 text-blue-700"
          }`}
        >
          {currentStatus.replace(/_/g, " ")}
        </span>
      </div>

      {/* Progress Bars / Steps */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {STEPS.map((step, idx) => {
          const isDone = !isTerminated && idx <= activeIdx;
          const isCurrent = !isTerminated && idx === activeIdx;

          return (
            <div
              key={step.key}
              className={`p-3 rounded-2xl border transition-all ${
                isCurrent
                  ? "bg-blue-50/80 border-blue-400 shadow-sm"
                  : isDone
                  ? "bg-emerald-50/50 border-emerald-200 text-emerald-900"
                  : "bg-slate-50 border-slate-200 text-slate-400"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Step 0{idx + 1}
                </span>
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <div className="w-2 h-2 rounded-full bg-slate-300" />
                )}
              </div>
              <span className="text-xs font-bold text-slate-900 block truncate">
                {step.label}
              </span>
              <span className="text-[10px] text-slate-500 block truncate">
                {step.desc}
              </span>
            </div>
          );
        })}
      </div>

      {/* Recent Activity Log */}
      {history && history.length > 0 && (
        <div className="pt-4 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-3">
            Activity Trail
          </span>
          <div className="space-y-3">
            {history.slice(-3).reverse().map((item, i) => (
              <div key={i} className="flex items-start gap-2.5 text-xs text-slate-600">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                <div className="flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-slate-800">
                      {item.note || item.status}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {formatDate(item.timestamp)}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 block">
                    Updated by: {item.updatedBy}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
