"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  FileCheck,
  Clock,
  ShieldCheck,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  ArrowRight,
} from "lucide-react";
import { DynamicFormRenderer } from "@/components/DynamicFormRenderer";
import { formatCurrency } from "@/lib/utils";
import { AuthModal } from "@/components/AuthModal";

export default function ServiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const [service, setService] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form values state
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    async function loadService() {
      try {
        const res = await fetch(`/api/services/${slug}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Service not found");
        setService(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadService();
  }, [slug]);

  const handleFieldChange = (fieldId: string, val: any) => {
    setFormData((prev) => ({ ...prev, [fieldId]: val }));
    if (formErrors[fieldId]) {
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy[fieldId];
        return copy;
      });
    }
  };

  const handleSubmitApplication = async () => {
    // Check if user is logged in
    const authRes = await fetch("/api/auth/me");
    const authData = await authRes.json();
    if (!authData.authenticated) {
      setAuthModalOpen(true);
      return;
    }

    // Validate required fields
    const errors: Record<string, string> = {};
    if (service.formSchema && Array.isArray(service.formSchema)) {
      for (const field of service.formSchema) {
        if (field.required && !formData[field.id]) {
          errors[field.id] = `${field.label} is required`;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    if (!consentChecked) {
      alert("Please accept the DPDP Act 2023 document auto-delete consent before submitting.");
      return;
    }

    // Seamlessly navigate to multi-step document upload wizard
    router.push(`/apply/${slug}`);
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="h-64 bg-slate-100 animate-pulse rounded-2xl" />
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-slate-900">Service Not Found</h2>
        <p className="text-sm text-slate-500 mt-1 mb-6">
          The requested service could not be located in our catalog.
        </p>
        <Link
          href="/"
          className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold"
        >
          Return to Catalog
        </Link>
      </div>
    );
  }

  const totalFee = service.officialFee + service.cafeCharge;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Back button */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Services
      </Link>

      {/* Service Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-full uppercase tracking-wider">
              {service.category?.name}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {service.title}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {service.description}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
              <span className="flex items-center gap-1 font-medium text-slate-700">
                <Clock className="w-4 h-4 text-blue-600" />
                Est. Turnaround: {service.estimatedDays} business days
              </span>
              <span className="flex items-center gap-1 font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Auto-Purged on Delivery
              </span>
            </div>
          </div>

          {/* Pricing Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 shrink-0 min-w-[240px] space-y-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Fee Breakdown
            </span>
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Government Portal Fee:</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(service.officialFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Cyber Cafe Service Charge:</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(service.cafeCharge)}
                </span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-extrabold text-slate-900">
                <span>Total Amount:</span>
                <span className="text-base text-blue-700">{formatCurrency(totalFee)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Required Checklist & Dynamic Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Checklist & Instructions */}
        <div className="lg:col-span-5 space-y-6">
          {/* Required Documents Checklist */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-emerald-600" />
              Required Document Checklist
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Please ensure you have clear mobile photos or scans of the following documents before proceeding:
            </p>
            <ul className="space-y-3">
              {service.requiredDocsList?.map((doc: string, idx: number) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Operator Instructions */}
          {service.instructions && (
            <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-5 text-xs text-amber-900 space-y-2">
              <span className="font-bold uppercase tracking-wider flex items-center gap-1.5 text-amber-800">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                Important Notice from Operator
              </span>
              <p className="leading-relaxed text-amber-800/90">{service.instructions}</p>
            </div>
          )}
        </div>

        {/* Right Column: Dynamic Form Application */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Application Details
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Fill in the required applicant information. This data will be used strictly for official government portal submission.
            </p>
          </div>

          <DynamicFormRenderer
            fields={service.formSchema || []}
            values={formData}
            onChange={handleFieldChange}
            errors={formErrors}
          />

          {/* DPDP Consent Checkbox */}
          <div className="pt-4 border-t border-slate-100">
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="w-4 h-4 mt-0.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
              />
              <span className="text-xs text-slate-600 leading-relaxed group-hover:text-slate-900">
                I hereby give consent under the <strong>Digital Personal Data Protection (DPDP) Act 2023</strong> to process my details solely for <em>{service.title}</em>. I acknowledge that my uploaded documents will be <strong>permanently auto-deleted</strong> immediately upon delivery of my certificate.
              </span>
            </label>
          </div>

          {/* Submit Action */}
          <button
            onClick={handleSubmitApplication}
            disabled={submitting}
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2"
          >
            Proceed to Document Upload
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          handleSubmitApplication();
        }}
      />
    </div>
  );
}
