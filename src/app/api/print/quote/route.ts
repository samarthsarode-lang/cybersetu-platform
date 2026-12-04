import { NextRequest, NextResponse } from "next/server";
import { PRINT_RATES, PAPER_SIZES, calculatePrintQuote } from "@/lib/printPricing";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      pages = 1,
      copies = 1,
      colorMode = "BW",
      paperSize = "A4",
      duplexMode = "SIMPLEX",
      finishing = "NONE",
    } = body;

    if (pages < 1 || pages > 2000) {
      return NextResponse.json({ error: "Pages must be between 1 and 2000" }, { status: 400 });
    }
    if (copies < 1 || copies > 100) {
      return NextResponse.json({ error: "Copies must be between 1 and 100" }, { status: 400 });
    }
    if (!["BW", "COLOR"].includes(colorMode)) {
      return NextResponse.json({ error: "Invalid colorMode" }, { status: 400 });
    }
    if (!["A4", "A3", "LEGAL"].includes(paperSize)) {
      return NextResponse.json({ error: "Invalid paperSize" }, { status: 400 });
    }
    if (!["SIMPLEX", "DUPLEX"].includes(duplexMode)) {
      return NextResponse.json({ error: "Invalid duplexMode" }, { status: 400 });
    }
    if (!["NONE", "SPIRAL_BINDING", "HARD_BINDING", "LAMINATION"].includes(finishing)) {
      return NextResponse.json({ error: "Invalid finishing" }, { status: 400 });
    }

    const quote = calculatePrintQuote({
      pages: parseInt(pages),
      copies: parseInt(copies),
      colorMode,
      paperSize,
      duplexMode,
      finishing,
    });

    return NextResponse.json({ success: true, quote });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    rates: PRINT_RATES,
    paperSizes: PAPER_SIZES,
    finishingOptions: [
      { value: "NONE",           label: "No Binding",        price: 0 },
      { value: "SPIRAL_BINDING", label: "Spiral Binding",    price: "₹50/set" },
      { value: "HARD_BINDING",   label: "Hard Binding",      price: "₹150/set" },
      { value: "LAMINATION",     label: "Lamination",        price: "₹15/page" },
    ],
  });
}
