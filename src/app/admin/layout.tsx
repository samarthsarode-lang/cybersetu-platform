import React from "react";
import Link from "next/link";
import { CyberSetuLogo } from "@/components/CyberSetuLogo";
import {
  LayoutDashboard,
  Layers,
  Users,
  Printer,
  FileText,
  ArrowLeft,
  ShieldCheck,
  Wallet,
} from "lucide-react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-100/70 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <CyberSetuLogo variant="reversed" size="sm" showTagline={false} />
          <span className="text-[9px] font-bold px-2 py-0.5 bg-purple-900/80 text-purple-300 rounded-md uppercase">
            Admin
          </span>
        </div>

        <nav className="p-3 space-y-1 flex-1 text-xs font-medium">
          <Link
            href="/admin"
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <LayoutDashboard className="w-4 h-4 text-blue-400" />
            Overview Dashboard
          </Link>
          <Link
            href="/admin/services"
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <Layers className="w-4 h-4 text-emerald-400" />
            Service Catalog & Pricing
          </Link>
          <Link
            href="/admin/orders"
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <FileText className="w-4 h-4 text-cyan-400" />
            Application Orders Queue
          </Link>
          <Link
            href="/admin/users"
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <Users className="w-4 h-4 text-amber-400" />
            Staff & User Roles
          </Link>
          <Link
            href="/admin/print-queue"
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <Printer className="w-4 h-4 text-orange-400" />
            Print Queue & Agents
          </Link>
          <Link
            href="/admin/cashbook"
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <Wallet className="w-4 h-4 text-emerald-400" />
            Daily CashBook & Payments
          </Link>
          <Link
            href="/admin/audit-logs"
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            DPDP Verified Audit Logs
          </Link>
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Exit to Customer Store
          </Link>
          <div className="text-[10px] text-slate-500 pt-2 border-t border-slate-800/60">
            DPDP Act 2023 Enforcement Active
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-y-auto">
        <main className="flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
