"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  Printer,
  ShieldCheck,
  Trash2,
  Clock,
  ArrowRight,
} from "lucide-react";
import { ServiceCard } from "@/components/ServiceCard";
import { FluidBackground } from "@/components/FluidBackground";

interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  _count: { services: number };
}

interface Service {
  id: string;
  title: string;
  slug: string;
  description: string;
  officialFee: number;
  cafeCharge: number;
  estimatedDays: number;
  requiredDocsList: string[];
  category: { name: string; slug: string };
}

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState(true);

  // Live Print Price Calculator State
  const [printPages, setPrintPages] = useState<number>(10);
  const [printColor, setPrintColor] = useState<"BW" | "COLOR">("BW");
  const [printDuplex, setPrintDuplex] = useState<boolean>(true);
  const [printCopies, setPrintCopies] = useState<number>(1);

  const calculatePrintPrice = () => {
    const rate = printColor === "BW" ? 2.0 : 8.0;
    return printPages * rate * printCopies;
  };

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const queryParams = new URLSearchParams();
        if (activeCategory !== "all") queryParams.set("category", activeCategory);
        if (searchQuery.trim()) queryParams.set("q", searchQuery.trim());

        const res = await fetch(`/api/services?${queryParams.toString()}`);
        const data = await res.json();
        if (data.categories) setCategories(data.categories);
        if (data.services) setServices(data.services);
      } catch (err) {
        console.error("Failed to load services", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [activeCategory, searchQuery]);

  return (
    <div className="space-y-16 sm:space-y-24 pb-20 overflow-hidden bg-[#f7f6f2]">
      {/* Immersive Off-White Fluid Hero Section */}
      <section className="relative min-h-[86vh] flex flex-col items-center justify-center text-center px-4 sm:px-6 lg:px-8 overflow-hidden border-b border-slate-200/70">
        {/* 1. Full-Bleed Off-White WebGL Fluid Canvas */}
        <FluidBackground />

        {/* 2. Soft Off-White Radial Scrim for Crisp Typography */}
        <div className="absolute inset-0 pointer-events-none hero-scrim z-[1]" />

        {/* 3. Hero Center Content */}
        <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center pt-8 pb-12">
          {/* Badge Pill */}
          <div className="glass-pill px-4 py-1.5 text-xs font-semibold text-slate-700 mb-6 flex items-center gap-2 animate-in fade-in duration-700">
            <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
            <span>DPDP Act 2023 Compliant • Zero Permanent Storage</span>
          </div>

          {/* Heading */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-[#0f223d] tracking-tight leading-[1.12] mb-5 max-w-3xl">
            Every Net Cafe & E-Seva Service,{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500">
              Directly From Home.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-lg text-slate-600 font-normal leading-relaxed max-w-2xl mb-8">
            Apply for Tahsil certificates, PAN cards, or order remote Xerox prints. Processed digitally by verified cafe staff, delivered to your phone, and permanently auto-deleted.
          </p>

          {/* Frosted Light Glass Search Bar */}
          <div className="w-full max-w-xl mx-auto relative mb-6">
            <div className="relative flex items-center bg-white/95 border border-slate-200/90 backdrop-blur-xl rounded-full p-1.5 shadow-xl shadow-slate-900/5 focus-within:border-orange-500 transition-all">
              <Search className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
              <input
                type="text"
                placeholder="Search service e.g. Income, Domicile, Caste, PAN, Xerox..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent px-3 py-2.5 text-sm sm:text-base text-[#0f223d] placeholder-slate-400 focus:outline-none"
              />
              <button
                onClick={() => {}}
                className="px-5 py-2.5 bg-[#0f223d] text-white text-xs font-bold rounded-full hover:bg-[#163156] shadow-md transition-all shrink-0"
              >
                Search
              </button>
            </div>
          </div>

          {/* Trust Highlights */}
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs text-slate-600 font-medium pt-2">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              DPDP Act 2023 Compliant
            </span>
            <span className="flex items-center gap-1.5">
              <Trash2 className="w-4 h-4 text-red-600" />
              Auto-Purged on Delivery
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-orange-600" />
              Same-Day Turnaround
            </span>
          </div>
        </div>
      </section>

      {/* Services Marketplace */}
      <section id="services" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold text-orange-600 uppercase tracking-wider block mb-1">
              Dynamic Catalog & E-Seva
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f223d] tracking-tight">
              Select Your Application
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            {services.length} services available for online submission
          </span>
        </div>

        {/* Category Filter Glass Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 scrollbar-none">
          <button
            onClick={() => setActiveCategory("all")}
            className={`px-4 py-2 rounded-full text-xs font-bold shrink-0 transition-all ${
              activeCategory === "all"
                ? "bg-[#0f223d] text-white shadow-md shadow-slate-900/10"
                : "glass-panel text-slate-600 hover:text-[#0f223d]"
            }`}
          >
            All Services
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.slug)}
              className={`px-4 py-2 rounded-full text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 ${
                activeCategory === cat.slug
                  ? "bg-[#0f223d] text-white shadow-md shadow-slate-900/10"
                  : "glass-panel text-slate-600 hover:text-[#0f223d]"
              }`}
            >
              {cat.name}
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  activeCategory === cat.slug
                    ? "bg-orange-500 text-white"
                    : "bg-slate-200/80 text-slate-700"
                }`}
              >
                {cat._count.services}
              </span>
            </button>
          ))}
        </div>

        {/* Services Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-72 bg-white/70 border border-slate-200/60 rounded-3xl animate-pulse"
              />
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="text-center py-16 glass-panel rounded-3xl p-8 max-w-md mx-auto">
            <Search className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-[#0f223d]">No services found</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Try searching with another keyword or pick another category.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("all");
              }}
              className="px-4 py-2 bg-[#0f223d] text-white text-xs font-bold rounded-full"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </section>

      {/* Remote Xerox / Print Studio Section */}
      <section id="xerox" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="glass-panel rounded-3xl p-6 sm:p-10 lg:p-12 relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Info */}
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-orange-50 border border-orange-200/80 rounded-full text-xs font-semibold text-orange-700">
                <Printer className="w-3.5 h-3.5 text-orange-600" />
                <span>Zero Hard Drive Persistence • Physical Purge</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0f223d] tracking-tight">
                Remote Xerox & Document Printing
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                Upload your college project reports, exam hall tickets, or legal contracts. Pick color or crisp B&W printing, select spiral or hard binding. Print jobs are dispatched straight to our shop hardware and purged immediately after printing.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-xs">
                <div className="p-3.5 bg-[#f7f6f2] border border-slate-200/80 rounded-2xl">
                  <span className="text-slate-500 block text-[11px] mb-0.5">B&W Xerox</span>
                  <span className="text-base font-black text-[#0f223d]">₹2 / page</span>
                </div>
                <div className="p-3.5 bg-[#f7f6f2] border border-slate-200/80 rounded-2xl">
                  <span className="text-slate-500 block text-[11px] mb-0.5">Color Printing</span>
                  <span className="text-base font-black text-orange-600">₹8 / page</span>
                </div>
                <div className="p-3.5 bg-[#f7f6f2] border border-slate-200/80 rounded-2xl col-span-2 sm:col-span-1">
                  <span className="text-slate-500 block text-[11px] mb-0.5">Finishing</span>
                  <span className="text-base font-black text-emerald-700">Spiral & Lamination</span>
                </div>
              </div>
            </div>

            {/* Right Live Calculator */}
            <div className="lg:col-span-5 bg-[#f7f6f2] border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Instant Print Quote
                </span>
                <span className="text-xs text-orange-600 font-semibold">Live Estimator</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Color Mode</label>
                  <select
                    value={printColor}
                    onChange={(e) => setPrintColor(e.target.value as any)}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-[#0f223d] focus:outline-none focus:ring-2 focus:ring-orange-400 text-xs"
                  >
                    <option value="BW">Black & White (₹2)</option>
                    <option value="COLOR">Full Color (₹8)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Page Count</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={printPages}
                    onChange={(e) => setPrintPages(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-[#0f223d] focus:outline-none focus:ring-2 focus:ring-orange-400 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Copies / Sets</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={printCopies}
                    onChange={(e) => setPrintCopies(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-[#0f223d] focus:outline-none focus:ring-2 focus:ring-orange-400 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sides</label>
                  <select
                    value={printDuplex ? "duplex" : "simplex"}
                    onChange={(e) => setPrintDuplex(e.target.value === "duplex")}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-[#0f223d] focus:outline-none focus:ring-2 focus:ring-orange-400 text-xs"
                  >
                    <option value="duplex">Double-Sided</option>
                    <option value="simplex">Single-Sided</option>
                  </select>
                </div>
              </div>

              <div className="p-4 bg-orange-50 border border-orange-200 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-orange-700 uppercase font-bold block">
                    Estimated Cost
                  </span>
                  <span className="text-2xl font-black text-[#0f223d]">
                    ₹{calculatePrintPrice().toFixed(2)}
                  </span>
                </div>
                <Link
                  href="/print"
                  className="px-5 py-2.5 bg-[#0f223d] text-white rounded-full text-xs font-extrabold hover:bg-[#163156] shadow-md flex items-center gap-1.5 transition-all"
                >
                  Order Print
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DPDP Act 2023 Privacy Section */}
      <section id="privacy-pledge" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="glass-panel rounded-3xl p-6 sm:p-10 lg:p-12">
          <div className="max-w-2xl mb-8">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-200 rounded-full text-xs font-semibold text-emerald-700 mb-3">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>India's DPDP Act 2023 Enforced</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f223d] tracking-tight">
              Our Zero-Retention Privacy Guarantee
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Citizen identity cards (Aadhaar, Ration card, Marksheets) deserve military-grade privacy. We designed our storage engine so customer privacy is mathematically guaranteed by code.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-[#f7f6f2] border border-slate-200/80 rounded-2xl space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-orange-100 border border-orange-200 text-orange-700 flex items-center justify-center font-bold text-sm">
                1
              </div>
              <h3 className="font-bold text-[#0f223d] text-base">Encrypted Storage & Watermark</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Files live in private AES-256 encrypted vaults. Operators inspect documents inside an anti-leak watermarked viewer with direct downloads blocked.
              </p>
            </div>

            <div className="p-6 bg-[#f7f6f2] border border-slate-200/80 rounded-2xl space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-100 border border-blue-200 text-blue-700 flex items-center justify-center font-bold text-sm">
                2
              </div>
              <h3 className="font-bold text-[#0f223d] text-base">Automatic Verified Purge</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                The exact second your certificate is delivered or your print finishes, our engine permanently erases all input documents, previews, and chat attachments.
              </p>
            </div>

            <div className="p-6 bg-[#f7f6f2] border border-slate-200/80 rounded-2xl space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center font-bold text-sm">
                3
              </div>
              <h3 className="font-bold text-[#0f223d] text-base">Zero-PII Audit Ledger</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Every deletion is verified against disk storage and recorded with SHA-256 integrity hashes in a public verification ledger with zero customer PII.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
