export const PRINT_RATES = {
  BW: 2.0,       // ₹2 per page B&W
  COLOR: 8.0,    // ₹8 per page Color
  SPIRAL_BINDING: 50.0,
  HARD_BINDING: 150.0,
  LAMINATION_PER_PAGE: 15.0,
};

export const PAPER_SIZES: Record<string, { label: string; multiplier: number }> = {
  A4:    { label: "A4 (210×297mm)",  multiplier: 1.0 },
  A3:    { label: "A3 (297×420mm)",  multiplier: 2.0 },
  LEGAL: { label: "Legal (216×356mm)", multiplier: 1.2 },
};

export function calculatePrintQuote(config: {
  pages: number;
  copies: number;
  colorMode: "BW" | "COLOR";
  paperSize: "A4" | "A3" | "LEGAL";
  duplexMode: "SIMPLEX" | "DUPLEX";
  finishing: "NONE" | "SPIRAL_BINDING" | "HARD_BINDING" | "LAMINATION";
}) {
  const { pages, copies, colorMode, paperSize, duplexMode, finishing } = config;

  const paperMultiplier = PAPER_SIZES[paperSize]?.multiplier ?? 1.0;
  const ratePerPage = colorMode === "COLOR" ? PRINT_RATES.COLOR : PRINT_RATES.BW;

  const sheetsPerCopy = duplexMode === "DUPLEX" ? Math.ceil(pages / 2) : pages;
  const totalSheets = sheetsPerCopy * copies;

  const printCost = pages * copies * ratePerPage * paperMultiplier;

  let finishingCost = 0;
  if (finishing === "SPIRAL_BINDING") finishingCost = PRINT_RATES.SPIRAL_BINDING * copies;
  else if (finishing === "HARD_BINDING") finishingCost = PRINT_RATES.HARD_BINDING * copies;
  else if (finishing === "LAMINATION") finishingCost = pages * copies * PRINT_RATES.LAMINATION_PER_PAGE;

  const subtotal = printCost + finishingCost;
  const tax = 0;
  const total = subtotal + tax;

  return {
    breakdown: {
      pages,
      copies,
      colorMode,
      paperSize,
      duplexMode,
      finishing,
      sheetsPerCopy,
      totalSheets,
      ratePerPage: ratePerPage * paperMultiplier,
      printCost: parseFloat(printCost.toFixed(2)),
      finishingCost: parseFloat(finishingCost.toFixed(2)),
    },
    subtotal: parseFloat(subtotal.toFixed(2)),
    taxAmount: 0,
    totalAmount: parseFloat(total.toFixed(2)),
  };
}
