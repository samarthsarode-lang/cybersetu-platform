"use client";

import React, { useState } from "react";
import {
  X,
  CreditCard,
  Smartphone,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  Copy,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface PaymentCheckoutModalProps {
  orderId: string;
  orderNumber: string;
  amount: number;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function PaymentCheckoutModal({
  orderId,
  orderNumber,
  amount,
  isOpen,
  onClose,
  onSuccess,
}: PaymentCheckoutModalProps) {
  const [method, setMethod] = useState<"RAZORPAY_UPI" | "RAZORPAY_CARD">("RAZORPAY_UPI");
  const [step, setStep] = useState<"SELECT" | "CONFIRM" | "SUCCESS">("SELECT");
  const [intent, setIntent] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  if (!isOpen) return null;

  const handleStartPayment = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/create-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, paymentMethod: method }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start payment");
      setIntent(data);
      setStep("CONFIRM");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSandboxPayment = async () => {
    if (!intent?.paymentId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId: intent.paymentId,
          sandboxConfirm: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed");
      setStep("SUCCESS");
      setTimeout(() => {
        onSuccess();
        onClose();
        setStep("SELECT");
        setIntent(null);
      }, 1200);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-5 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-orange-600">
            Secure Checkout • {orderNumber}
          </span>
          <h3 className="text-xl font-extrabold text-[#0f223d] mt-0.5">
            Pay {formatCurrency(amount)}
          </h3>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        {step === "SELECT" && (
          <>
            <div className="space-y-2.5">
              <button
                onClick={() => setMethod("RAZORPAY_UPI")}
                className={`w-full p-4 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                  method === "RAZORPAY_UPI"
                    ? "border-orange-500 bg-orange-50/70"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-sm font-bold text-[#0f223d] block">
                    UPI (GPay, PhonePe, Paytm, BHIM)
                  </span>
                  <span className="text-xs text-slate-500">
                    Zero convenience fee • Instant verification
                  </span>
                </div>
              </button>

              <button
                onClick={() => setMethod("RAZORPAY_CARD")}
                className={`w-full p-4 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                  method === "RAZORPAY_CARD"
                    ? "border-orange-500 bg-orange-50/70"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-sm font-bold text-[#0f223d] block">
                    Debit / Credit Card & NetBanking
                  </span>
                  <span className="text-xs text-slate-500">
                    Visa, Mastercard, RuPay supported
                  </span>
                </div>
              </button>
            </div>

            <button
              onClick={handleStartPayment}
              disabled={loading}
              className="w-full py-3.5 bg-[#0f223d] hover:bg-[#163156] text-white font-bold text-sm rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Proceed to Pay {formatCurrency(amount)}
            </button>
          </>
        )}

        {step === "CONFIRM" && intent && (
          <div className="space-y-4">
            <div className="p-4 bg-[#f7f6f2] border border-slate-200 rounded-2xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Gateway Ref</span>
                <span className="font-mono font-semibold text-[#0f223d]">
                  {intent.gatewayOrderId}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Shop UPI ID</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold text-orange-700">{intent.upiId}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(intent.upiId);
                      setCopiedUpi(true);
                      setTimeout(() => setCopiedUpi(false), 1500);
                    }}
                    className="p-1 rounded hover:bg-slate-200"
                  >
                    <Copy className="w-3 h-3 text-slate-600" />
                  </button>
                </div>
              </div>
              {copiedUpi && <p className="text-[11px] text-emerald-700 text-right">Copied UPI ID</p>}
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {intent.mode === "SANDBOX"
                ? "Sandbox payment mode is active (no real money charged). Click below to confirm payment and generate your official invoice."
                : "Complete payment in your UPI app or card prompt, then verify below."}
            </p>

            <button
              onClick={handleConfirmSandboxPayment}
              disabled={loading}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              Confirm Payment & Generate Invoice
            </button>
          </div>
        )}

        {step === "SUCCESS" && (
          <div className="py-6 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-extrabold text-[#0f223d]">Payment Confirmed!</h4>
            <p className="text-xs text-slate-500">
              Invoice generated and added to your order receipt.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
