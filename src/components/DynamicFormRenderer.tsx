"use client";

import React, { useState } from "react";
import { maskAadhaar } from "@/lib/utils";

export interface FormField {
  id: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "textarea";
  required?: boolean;
  placeholder?: string;
  options?: string[];
  pattern?: string;
}

interface DynamicFormRendererProps {
  fields: FormField[];
  values: Record<string, any>;
  onChange: (fieldId: string, value: any) => void;
  errors?: Record<string, string>;
}

export function DynamicFormRenderer({
  fields,
  values,
  onChange,
  errors = {},
}: DynamicFormRendererProps) {
  if (!fields || fields.length === 0) {
    return (
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500">
        No specific form fields defined for this service. Standard applicant details will be used.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {fields.map((field) => {
        const val = values[field.id] ?? "";
        const err = errors[field.id];

        // Special handling for Aadhaar fields
        const isAadhaar =
          field.id.toLowerCase().includes("aadhaar") ||
          field.label.toLowerCase().includes("aadhaar");

        return (
          <div
            key={field.id}
            className={field.type === "textarea" ? "sm:col-span-2 space-y-1" : "space-y-1"}
          >
            <label className="block text-xs font-semibold text-slate-700">
              {field.label}
              {field.required && <span className="text-red-500 ml-0.5">*</span>}
            </label>

            {field.type === "select" ? (
              <select
                value={val}
                onChange={(e) => onChange(field.id, e.target.value)}
                className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${
                  err ? "border-red-400 bg-red-50" : "border-slate-200"
                }`}
              >
                <option value="">Select an option...</option>
                {field.options?.map((opt, i) => (
                  <option key={i} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : field.type === "textarea" ? (
              <textarea
                rows={3}
                placeholder={field.placeholder || ""}
                value={val}
                onChange={(e) => onChange(field.id, e.target.value)}
                className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors resize-none ${
                  err ? "border-red-400 bg-red-50" : "border-slate-200"
                }`}
              />
            ) : (
              <input
                type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
                placeholder={field.placeholder || ""}
                value={isAadhaar ? val : val}
                onChange={(e) => {
                  let newVal = e.target.value;
                  if (isAadhaar) {
                    // Only allow numbers and limit to 4 if last 4 digits
                    newVal = newVal.replace(/\D/g, "");
                    if (field.pattern?.includes("{4}")) {
                      newVal = newVal.slice(0, 4);
                    }
                  }
                  onChange(field.id, newVal);
                }}
                className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${
                  err ? "border-red-400 bg-red-50" : "border-slate-200"
                }`}
              />
            )}

            {isAadhaar && (
              <span className="text-[10px] text-slate-400 block">
                🔒 Protected by Aadhaar Act: Never share full 12 digits or biometrics.
              </span>
            )}

            {err && <span className="text-[11px] text-red-600 font-medium block">{err}</span>}
          </div>
        );
      })}
    </div>
  );
}
