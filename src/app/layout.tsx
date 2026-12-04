import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { DPDPConsentBanner } from "@/components/DPDPConsentBanner";
import { CyberSetuLogo } from "@/components/CyberSetuLogo";
import { ShieldCheck, Phone, MapPin, Mail, Lock, HeartHandshake } from "lucide-react";
import { APP_CONFIG } from "@/lib/constants";

export const metadata: Metadata = {
  title: "CyberSetu — Digital Cyber Cafe & Government E-Seva Platform",
  description:
    "Apply for Income, Caste, Domicile, PAN, Aadhaar updates, and remote Xerox printing from home. Zero permanent document storage, strictly compliant with DPDP Act 2023.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#f7f6f2",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#f7f6f2] text-[#0f223d] antialiased selection:bg-orange-500 selection:text-white">
        <DPDPConsentBanner />
        <Navbar />
        <main className="flex-1">{children}</main>

        {/* Global Off-White Footer */}
        <footer className="relative z-20 bg-[#efede8]/95 border-t border-slate-200/90 pt-16 pb-12 mt-16 backdrop-blur-xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
              {/* Brand Info */}
              <div className="space-y-4">
                <CyberSetuLogo variant="full" size="lg" showTagline={true} />
                <p className="text-xs text-slate-600 leading-relaxed">
                  {APP_CONFIG.shopName} — India's premier digital cyber cafe & e-Seva platform. Applying for government certificates and ordering remote prints, directly from home.
                </p>
                <div className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  DPDP Act 2023 Verified
                </div>
              </div>

              {/* Quick Links */}
              <div>
                <h4 className="text-xs font-bold text-[#0f223d] uppercase tracking-wider mb-4">
                  Government Services
                </h4>
                <ul className="text-xs space-y-2.5 text-slate-600">
                  <li><a href="/#services" className="hover:text-[#0f223d] transition-colors">Income Certificate (उत्पन्नाचा दाखला)</a></li>
                  <li><a href="/#services" className="hover:text-[#0f223d] transition-colors">Domicile & Nationality (अधिवास दाखला)</a></li>
                  <li><a href="/#services" className="hover:text-[#0f223d] transition-colors">Caste Certificate (जातीचा दाखला)</a></li>
                  <li><a href="/#services" className="hover:text-[#0f223d] transition-colors">PAN Card Apply & Corrections</a></li>
                  <li><a href="/print" className="hover:text-[#0f223d] transition-colors">Remote Xerox & Document Printing</a></li>
                </ul>
              </div>

              {/* Contact & Shop Hours */}
              <div>
                <h4 className="text-xs font-bold text-[#0f223d] uppercase tracking-wider mb-4">
                  Shop Counter
                </h4>
                <ul className="text-xs space-y-3 text-slate-600">
                  <li className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                    <span>{APP_CONFIG.shopAddress}</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Phone className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    <span>{APP_CONFIG.shopPhone}</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Mail className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    <span>{APP_CONFIG.shopEmail}</span>
                  </li>
                </ul>
              </div>

              {/* Privacy Guarantee */}
              <div>
                <h4 className="text-xs font-bold text-[#0f223d] uppercase tracking-wider mb-4">
                  Zero-Retention Privacy
                </h4>
                <div className="bg-white/90 border border-slate-200/80 rounded-2xl p-4 text-xs text-slate-600 space-y-2 shadow-sm">
                  <div className="flex items-center gap-1.5 font-bold text-[#0f223d]">
                    <Lock className="w-4 h-4 text-amber-600" />
                    Verified Ephemeral Purge
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Customer uploaded identity files and chat attachments are permanently auto-deleted immediately upon certificate delivery.
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-300/70 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
              <p>© {new Date().getFullYear()} CyberSetu. Official Commercial Platform for {APP_CONFIG.shopName}.</p>
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <HeartHandshake className="w-3.5 h-3.5 text-orange-600" />
                  Engineered for Indian Cyber Cafes & Citizens
                </span>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
