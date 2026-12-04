"use client";

import React from "react";
import Link from "next/link";
import { Clock, ArrowRight, FileCheck } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface ServiceCardProps {
  service: {
    id: string;
    title: string;
    slug: string;
    description: string;
    officialFee: number;
    cafeCharge: number;
    estimatedDays: number;
    requiredDocsList: string[];
    category?: {
      name: string;
      slug: string;
    };
  };
}

export function ServiceCard({ service }: ServiceCardProps) {
  const totalFee = service.officialFee + service.cafeCharge;

  return (
    <div className="group glass-panel glass-panel-hover rounded-3xl p-6 transition-all duration-300 flex flex-col justify-between relative overflow-hidden">
      <div>
        {/* Top Category Badge & SLA */}
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <span className="text-[10px] font-bold text-orange-700 bg-orange-50 border border-orange-200/80 px-3 py-1 rounded-full uppercase tracking-wider">
            {service.category?.name || "E-Seva"}
          </span>
          <span className="text-xs text-slate-500 flex items-center gap-1.5 font-medium">
            <Clock className="w-3.5 h-3.5 text-orange-600" />
            {service.estimatedDays} {service.estimatedDays === 1 ? "day" : "days"}
          </span>
        </div>

        {/* Title */}
        <h3 className="text-base sm:text-lg font-bold text-[#0f223d] group-hover:text-orange-700 transition-colors line-clamp-2 mb-2 tracking-tight">
          {service.title}
        </h3>

        {/* Description */}
        <p className="text-xs text-slate-600 line-clamp-2 mb-5 leading-relaxed">
          {service.description}
        </p>

        {/* Document Checklist Preview */}
        {service.requiredDocsList && service.requiredDocsList.length > 0 && (
          <div className="mb-5 bg-[#f7f6f2] border border-slate-200/80 rounded-2xl p-3.5 text-xs">
            <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block mb-2 flex items-center gap-1.5">
              <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
              Document Checklist:
            </span>
            <ul className="text-slate-600 space-y-1.5 text-[11px]">
              {service.requiredDocsList.slice(0, 2).map((doc, idx) => (
                <li key={idx} className="truncate flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
                  <span className="truncate">{doc}</span>
                </li>
              ))}
              {service.requiredDocsList.length > 2 && (
                <li className="text-[10px] text-orange-700 font-semibold pt-0.5">
                  +{service.requiredDocsList.length - 2} more required proof(s)
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      {/* Footer Price & Action */}
      <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between mt-auto">
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-500 block tracking-wider">
            Total Charge
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-black text-[#0f223d]">
              {formatCurrency(totalFee)}
            </span>
            {service.officialFee > 0 && (
              <span className="text-[10px] text-slate-500">
                (Govt: {formatCurrency(service.officialFee)})
              </span>
            )}
          </div>
        </div>

        <Link
          href={`/services/${service.slug}`}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0f223d] text-white text-xs font-bold hover:bg-[#163156] shadow-md shadow-slate-900/10 transition-all group-hover:scale-105"
        >
          Apply Online
          <ArrowRight className="w-3.5 h-3.5 text-white" />
        </Link>
      </div>
    </div>
  );
}
