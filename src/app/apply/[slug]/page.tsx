"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  FileCheck,
  UploadCloud,
  CheckCircle2,
  Trash2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  FileText,
  Lock,
} from "lucide-react";
import { DynamicFormRenderer } from "@/components/DynamicFormRenderer";
import { formatCurrency } from "@/lib/utils";
import { AuthModal } from "@/components/AuthModal";

export default function ApplicationWizardPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [service, setService] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Form State
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Documents Uploaded State
  const [uploadedDocs, setUploadedDocs] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);

  // Delivery & Notes State
  const [deliveryMethod, setDeliveryMethod] = useState("DIGITAL");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/services/${slug}`);
        const data = await res.json();
        if (data) setService(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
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

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>, expectedLabel?: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("category", "CUSTOMER_INPUT");

      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: form,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      setUploadedDocs((prev) => [
        ...prev,
        {
          ...data.document,
          label: expectedLabel || file.name,
        },
      ]);
    } catch (err: any) {
      alert(err.message || "Failed to upload document");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveDoc = (index: number) => {
    setUploadedDocs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleNextStep1 = () => {
    const errors: Record<string, string> = {};
    if (service?.formSchema) {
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
    setStep(2);
  };

  const handleNextStep2 = () => {
    if (uploadedDocs.length === 0) {
      alert("Please upload at least one document from the required checklist.");
      return;
    }
    setStep(3);
  };

  const handleSubmitFinalOrder = async () => {
    // Check if user is logged in
    const authRes = await fetch("/api/auth/me");
    const authData = await authRes.json();
    if (!authData.authenticated) {
      setAuthModalOpen(true);
      return;
    }

    if (!consentChecked) {
      alert("Please accept the DPDP Act 2023 permanent auto-deletion consent to proceed.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: service.id,
          formData,
          uploadedDocuments: uploadedDocs,
          deliveryMethod,
          deliveryAddress: deliveryMethod === "HOME_DELIVERY" ? deliveryAddress : null,
          customerNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to place order");

      // Redirect directly to the live Order Tracker page
      router.push(`/orders/${data.order.id}`);
    } catch (err: any) {
      alert(err.message || "Order submission failed");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <div className="h-64 bg-slate-100 rounded-3xl animate-pulse" />
      </div>
    );
  }

  const totalFee = (service?.officialFee || 0) + (service?.cafeCharge || 0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Wizard Header Stepper */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div>
          <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider block">
            {service?.category?.name || "E-Seva Service"}
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Apply: {service?.title}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {[1, 2, 3].map((num) => (
            <div
              key={num}
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${
                step === num
                  ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                  : step > num
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-400"
              }`}
            >
              {step > num ? <CheckCircle2 className="w-4 h-4" /> : num}
            </div>
          ))}
        </div>
      </div>

      {/* Step 1: Dynamic Form Details */}
      {step === 1 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6 animate-in fade-in">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Step 1: Fill Applicant Information
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter your details accurately as they appear on your government records.
            </p>
          </div>

          <DynamicFormRenderer
            fields={service?.formSchema || []}
            values={formData}
            onChange={handleFieldChange}
            errors={formErrors}
          />

          <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
            <Link
              href={`/services/${slug}`}
              className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Cancel
            </Link>
            <button
              onClick={handleNextStep1}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 flex items-center gap-2 transition-all"
            >
              Next: Upload Documents
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Document Upload */}
      {step === 2 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6 animate-in fade-in">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Step 2: Upload Required Documents
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Capture from mobile camera or upload PDF / JPG scans (Max 15MB per file). All files are encrypted at rest with AES-256.
            </p>
          </div>

          {/* Checklist helpers */}
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
            <span className="text-xs font-bold text-slate-700 block mb-2">
              Checklist for {service?.title}:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {service?.requiredDocsList?.map((docName: string, i: number) => {
                const isUploaded = uploadedDocs.some(
                  (d) => d.label === docName || d.fileName.toLowerCase().includes(docName.toLowerCase())
                );
                return (
                  <div
                    key={i}
                    className={`p-2.5 rounded-xl border flex items-center justify-between ${
                      isUploaded ? "bg-emerald-50 border-emerald-200 text-emerald-900 font-medium" : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    <span className="truncate pr-2">{docName}</span>
                    <label className="shrink-0 cursor-pointer text-xs font-bold px-2 py-1 bg-slate-100 hover:bg-blue-100 hover:text-blue-700 rounded-md transition-colors">
                      {isUploaded ? "Replace" : "Upload"}
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => handleDocumentUpload(e, docName)}
                        className="hidden"
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Generic Upload Box */}
          <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:border-blue-400 transition-colors">
            <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <span className="text-xs font-bold text-slate-700 block">
              {uploading ? "Encrypting and uploading document..." : "Click or tap to upload additional file"}
            </span>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              Supports PDF, PNG, JPG files
            </span>
            <label className="mt-3 inline-block px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl cursor-pointer">
              Choose File
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                disabled={uploading}
                onChange={handleDocumentUpload}
                className="hidden"
              />
            </label>
          </div>

          {/* Uploaded Files List */}
          {uploadedDocs.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                Attached Files ({uploadedDocs.length})
              </span>
              <div className="space-y-2">
                {uploadedDocs.map((doc, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                      <div>
                        <span className="font-bold text-slate-900 block truncate">{doc.label || doc.fileName}</span>
                        <span className="text-[10px] text-slate-400">
                          {(doc.fileSize / 1024).toFixed(0)} KB • SHA-256 Verified
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveDoc(idx)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
            <button
              onClick={() => setStep(1)}
              className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <button
              onClick={handleNextStep2}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 flex items-center gap-2 transition-all"
            >
              Next: Review & Submit
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Review, Delivery & DPDP Consent */}
      {step === 3 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6 animate-in fade-in">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Step 3: Review & Delivery Selection
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Verify your order details and confirm how you wish to receive your final certificate.
            </p>
          </div>

          {/* Delivery Method Selection */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Certificate Delivery Method
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                  deliveryMethod === "DIGITAL"
                    ? "bg-blue-50 border-blue-400 text-blue-900 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                <input
                  type="radio"
                  name="delivery"
                  value="DIGITAL"
                  checked={deliveryMethod === "DIGITAL"}
                  onChange={() => setDeliveryMethod("DIGITAL")}
                  className="hidden"
                />
                <span className="font-bold block text-sm mb-0.5">Digital Download</span>
                <span className="text-[11px] text-slate-500 block">Download from your phone dashboard</span>
              </label>

              <label
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                  deliveryMethod === "PICKUP"
                    ? "bg-blue-50 border-blue-400 text-blue-900 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                <input
                  type="radio"
                  name="delivery"
                  value="PICKUP"
                  checked={deliveryMethod === "PICKUP"}
                  onChange={() => setDeliveryMethod("PICKUP")}
                  className="hidden"
                />
                <span className="font-bold block text-sm mb-0.5">Counter Pickup</span>
                <span className="text-[11px] text-slate-500 block">Collect printed copy from cyber cafe</span>
              </label>

              <label
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                  deliveryMethod === "HOME_DELIVERY"
                    ? "bg-blue-50 border-blue-400 text-blue-900 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                <input
                  type="radio"
                  name="delivery"
                  value="HOME_DELIVERY"
                  checked={deliveryMethod === "HOME_DELIVERY"}
                  onChange={() => setDeliveryMethod("HOME_DELIVERY")}
                  className="hidden"
                />
                <span className="font-bold block text-sm mb-0.5">Home Delivery</span>
                <span className="text-[11px] text-slate-500 block">Doorstep dispatch by courier</span>
              </label>
            </div>

            {deliveryMethod === "HOME_DELIVERY" && (
              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Postal Delivery Address
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Street, Landmark, Village/City, District, PIN Code"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            )}
          </div>

          {/* Pricing Summary */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-xs space-y-2">
            <span className="font-bold uppercase tracking-wider text-slate-500 block">
              Fee Summary
            </span>
            <div className="flex justify-between text-slate-600">
              <span>Govt Official Fee:</span>
              <span>{formatCurrency(service?.officialFee || 0)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Cyber Cafe Service Charge:</span>
              <span>{formatCurrency(service?.cafeCharge || 0)}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between font-extrabold text-sm text-slate-900">
              <span>Total Payable:</span>
              <span className="text-blue-700">{formatCurrency(totalFee)}</span>
            </div>
          </div>

          {/* DPDP Consent */}
          <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="w-4 h-4 mt-0.5 text-emerald-600 rounded border-emerald-300 focus:ring-emerald-500"
              />
              <span className="text-xs text-emerald-950 leading-relaxed">
                <strong>DPDP Act 2023 Explicit Consent:</strong> I verify that all uploaded documents belong to me and give permission for official government submission. I understand that all my uploaded identity files will be <strong>permanently deleted from the system</strong> once my certificate is delivered.
              </span>
            </label>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
            <button
              onClick={() => setStep(2)}
              className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <button
              onClick={handleSubmitFinalOrder}
              disabled={submitting}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-500/20 flex items-center gap-2 transition-all"
            >
              {submitting ? "Placing Order..." : "Confirm & Submit Application"}
              <CheckCircle2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          handleSubmitFinalOrder();
        }}
      />
    </div>
  );
}
