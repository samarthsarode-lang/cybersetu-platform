"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Printer,
  ShieldCheck,
  User as UserIcon,
  LogOut,
  LayoutDashboard,
  Menu,
  X,
} from "lucide-react";
import { AuthModal } from "./AuthModal";
import { CyberSetuLogo } from "./CyberSetuLogo";
import { NotificationBell } from "./NotificationBell";

interface UserProfile {
  id: string;
  phone: string;
  fullName: string | null;
  role: string;
}

export function Navbar() {
  const pathname = usePathname();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      if (data.authenticated && data.user) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.location.href = "/";
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#f7f6f2]/88 backdrop-blur-xl border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Official CyberSetu Brand Logo */}
            <Link href="/" className="flex items-center group py-1">
              <CyberSetuLogo variant="full" size="md" showTagline={true} />
            </Link>

            {/* Desktop Center Floating Glass Pill */}
            <nav className="hidden lg:flex items-center gap-6 glass-pill px-6 py-2">
              <Link
                href="/#services"
                className={`text-xs font-semibold tracking-wide transition-colors ${
                  pathname === "/" ? "text-[#0f223d]" : "text-slate-600 hover:text-[#0f223d]"
                }`}
              >
                Services
              </Link>
              <Link
                href="/print"
                className={`text-xs font-semibold tracking-wide transition-colors flex items-center gap-1.5 ${
                  pathname === "/print" ? "text-orange-600 font-bold" : "text-slate-600 hover:text-[#0f223d]"
                }`}
              >
                <Printer className="w-3.5 h-3.5 text-orange-600" />
                Order Prints
              </Link>
              <Link
                href="/#privacy-pledge"
                className="text-xs font-semibold tracking-wide text-slate-600 hover:text-[#0f223d] transition-colors flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                DPDP Privacy
              </Link>

              {user && (
                <Link
                  href="/dashboard"
                  className={`text-xs font-semibold tracking-wide transition-colors ${
                    pathname === "/dashboard" ? "text-[#0f223d] font-bold" : "text-slate-600 hover:text-[#0f223d]"
                  }`}
                >
                  My Orders
                </Link>
              )}

              {user?.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="text-xs font-bold px-2.5 py-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-full flex items-center gap-1.5 hover:bg-purple-100 transition-colors"
                >
                  <LayoutDashboard className="w-3 h-3" />
                  Admin Console
                </Link>
              )}
            </nav>

            {/* Right User Action Button */}
            <div className="hidden sm:flex items-center gap-3">
              {loading ? (
                <div className="w-24 h-9 bg-slate-200/70 animate-pulse rounded-full" />
              ) : user ? (
                <div className="flex items-center gap-3">
                  <NotificationBell />
                  <div className="flex items-center gap-2 glass-panel px-3 py-1.5 rounded-full">
                    <div className="w-6 h-6 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold text-[11px]">
                      {user.fullName ? user.fullName[0].toUpperCase() : "U"}
                    </div>
                    <span className="text-xs font-semibold text-[#0f223d] max-w-[140px] truncate">
                      {user.fullName || (user as any).email || `+91 ${user.phone}`}
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded uppercase bg-orange-50 text-orange-700 border border-orange-200">
                      {user.role}
                    </span>
                  </div>
                  <button
                    onClick={handleLogout}
                    title="Sign Out"
                    className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="px-5 py-2.5 rounded-full bg-[#0f223d] text-white text-xs font-bold hover:bg-[#163156] shadow-md shadow-slate-900/10 transition-all flex items-center gap-2"
                >
                  <UserIcon className="w-3.5 h-3.5 text-white" />
                  Sign In
                </button>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <div className="flex lg:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-xl text-slate-600 hover:text-[#0f223d] hover:bg-slate-200/60 transition-colors"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-[#f7f6f2]/98 backdrop-blur-2xl px-5 pt-4 pb-6 space-y-3">
            <Link
              href="/#services"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:text-[#0f223d] hover:bg-white"
            >
              Services Catalog
            </Link>
            <Link
              href="/print"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-orange-600 hover:bg-white flex items-center gap-2"
            >
              <Printer className="w-4 h-4 text-orange-600" />
              Order Prints / Remote Xerox
            </Link>
            <Link
              href="/#privacy-pledge"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:text-[#0f223d] hover:bg-white"
            >
              Privacy Pledge (DPDP 2023)
            </Link>

            {user && (
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-xl text-sm font-semibold text-[#0f223d] hover:bg-white"
              >
                My Applications & Orders
              </Link>
            )}

            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-xl text-sm font-bold bg-purple-50 text-purple-800 border border-purple-200"
              >
                Admin Console
              </Link>
            )}

            <div className="pt-4 border-t border-slate-200">
              {user ? (
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-sm text-[#0f223d] block">
                      {user.fullName || `+91 ${user.phone}`}
                    </span>
                    <span className="text-xs text-orange-600 capitalize">{user.role}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="px-3 py-1.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl font-bold"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthModalOpen(true);
                  }}
                  className="w-full py-3 bg-[#0f223d] text-white font-bold text-sm rounded-full text-center shadow-lg hover:bg-[#163156]"
                >
                  Sign In with Mobile OTP
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => checkAuth()}
      />
    </>
  );
}
