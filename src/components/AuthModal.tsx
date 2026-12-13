"use client";

import React, { useState } from "react";
import { X, Mail, Smartphone, ShieldAlert, CheckCircle2, ArrowRight } from "lucide-react";
import { CyberSetuLogo } from "./CyberSetuLogo";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email");
  const [step, setStep] = useState<"input" | "otp">("input");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [otp, setOtp] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [providerMsg, setProviderMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const switchMethod = (method: "email" | "phone") => {
    setAuthMethod(method);
    setStep("input");
    setOtp("");
    setDevOtpHint(null);
    setProviderMsg(null);
    setError(null);
  };

  const handleSendEmailOtp = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address");
      return;
    }

    setLoading(true);
    setError(null);
    setDevOtpHint(null);
    try {
      const res = await fetch("/api/auth/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, fullName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send verification email");

      setEmail(trimmed);
      setChallengeToken(data.challengeToken || null);
      setProviderMsg(data.message || null);
      if (data.devOtp) {
        setDevOtpHint(data.devOtp);
        setOtp(data.devOtp);
      } else {
        setOtp("");
      }
      setStep("otp");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendPhoneOtp = async (targetPhone?: string) => {
    const phoneToUse = targetPhone || phone;
    if (!phoneToUse || phoneToUse.replace(/\D/g, "").length !== 10) {
      setError("Please enter a valid 10-digit mobile number");
      return;
    }

    setLoading(true);
    setError(null);
    setDevOtpHint(null);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneToUse }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send OTP");

      setPhone(phoneToUse);
      if (data.devOtp) {
        setDevOtpHint(data.devOtp);
        setOtp(data.devOtp);
      } else {
        setOtp("");
      }
      setStep("otp");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp || otp.trim().length < 4) {
      setError("Please enter the 6-digit verification code");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const endpoint =
        authMethod === "email" ? "/api/auth/email/verify" : "/api/auth/otp/verify";
      const payload =
        authMethod === "email"
          ? { email, code: otp, fullName, challengeToken }
          : { phone, code: otp, fullName };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid verification code");

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (quickPhone: string) => {
    setAuthMethod("phone");
    setPhone(quickPhone);
    handleSendPhoneOtp(quickPhone);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 sm:p-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-5">
          <div className="flex justify-center mb-3">
            <CyberSetuLogo size="lg" showTagline={true} />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            {step === "input"
              ? "Sign in / Sign up to CyberSetu"
              : authMethod === "email"
              ? "Verify Your Email"
              : "Verify Mobile OTP"}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {step === "input"
              ? "Verify via Resend Email OTP or Indian Mobile OTP"
              : authMethod === "email"
              ? `Enter the 6-digit code sent to ${email}`
              : `Enter the verification code sent to +91 ${phone}`}
          </p>
        </div>

        {/* Auth Method Toggle */}
        {step === "input" && (
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl mb-4">
            <button
              type="button"
              onClick={() => switchMethod("email")}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                authMethod === "email"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-orange-600" />
              Email (Resend)
            </button>
            <button
              type="button"
              onClick={() => switchMethod("phone")}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                authMethod === "phone"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 text-blue-600" />
              Mobile OTP
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === "input" ? (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Your Full Name (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Ramesh Kadam"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            {authMethod === "email" ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <button
                  onClick={handleSendEmailOtp}
                  disabled={loading || !email.includes("@")}
                  className="w-full py-3 bg-[#0f223d] hover:bg-[#163156] disabled:bg-slate-300 text-white font-semibold text-sm rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  {loading ? "Sending Verification Email..." : "Send Email Verification Code"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Mobile Number
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3.5 bg-slate-100 border border-r-0 border-slate-200 rounded-l-xl text-sm font-medium text-slate-600">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      placeholder="98765 43210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-r-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                  </div>
                </div>

                <button
                  onClick={() => handleSendPhoneOtp()}
                  disabled={loading || phone.length !== 10}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium text-sm rounded-xl shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2"
                >
                  {loading ? "Sending OTP..." : "Get OTP Verification Code"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}

            {/* Quick Testing Dev Chips */}
            <div className="pt-4 border-t border-slate-100">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                ⚡ Quick Dev Switcher (Seed Accounts):
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickLogin("9876543210")}
                  className="p-2 text-left bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 rounded-lg text-xs transition-colors"
                >
                  <span className="block font-semibold text-slate-900">Admin</span>
                  <span className="text-[10px] text-slate-500">9876543210</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickLogin("9123456789")}
                  className="p-2 text-left bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-lg text-xs transition-colors"
                >
                  <span className="block font-semibold text-slate-900">Staff</span>
                  <span className="text-[10px] text-slate-500">9123456789</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickLogin("9999988888")}
                  className="p-2 text-left bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 rounded-lg text-xs transition-colors"
                >
                  <span className="block font-semibold text-slate-900">Customer</span>
                  <span className="text-[10px] text-slate-500">9999988888</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {providerMsg && !devOtpHint && (
              <div className="p-3 bg-blue-50 border border-blue-200 text-blue-800 text-xs rounded-xl flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                <span>{providerMsg}</span>
              </div>
            )}

            {devOtpHint && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>Dev Auto-fill:</strong> Code is{" "}
                  <span className="font-mono font-bold">{devOtpHint}</span>
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Enter 6-Digit Verification Code
              </label>
              <input
                type="text"
                maxLength={6}
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="w-full text-center tracking-[0.5em] text-xl font-bold py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono"
              />
            </div>

            <button
              onClick={handleVerifyOtp}
              disabled={loading || otp.length < 4}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white font-medium text-sm rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
            >
              {loading ? "Verifying..." : "Verify & Sign In"}
            </button>

            <button
              onClick={() => {
                setStep("input");
                setError(null);
              }}
              className="w-full text-center text-xs text-slate-500 hover:text-slate-800 font-medium py-1"
            >
              ← Change {authMethod === "email" ? "Email Address" : "Mobile Number"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
