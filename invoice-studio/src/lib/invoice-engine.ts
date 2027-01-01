export type TemplateType =
  | "executive"
  | "corporate"
  | "swiss"
  | "editorial"
  | "modern"
  | "classic";
export type CalcMode = "fixed" | "percent" | "formula";
export type SectionId = "header" | "meta_client" | "items_table" | "totals_terms";

export interface FontOption {
  id: string;
  label: string;
  cssVar: string;
  category: "Sans" | "Serif" | "Display" | "Mono" | "Script";
}

export const FONT_LIBRARY: FontOption[] = [
  { id: "inter", label: "Inter (Clean UI)", cssVar: "var(--font-inter), sans-serif", category: "Sans" },
  { id: "jakarta", label: "Plus Jakarta Sans", cssVar: "var(--font-jakarta), sans-serif", category: "Sans" },
  { id: "dmsans", label: "DM Sans", cssVar: "var(--font-dmsans), sans-serif", category: "Sans" },
  { id: "montserrat", label: "Montserrat", cssVar: "var(--font-montserrat), sans-serif", category: "Sans" },
  { id: "space", label: "Space Grotesk", cssVar: "var(--font-space), sans-serif", category: "Display" },
  { id: "oswald", label: "Oswald Condensed", cssVar: "var(--font-oswald), sans-serif", category: "Display" },
  { id: "playfair", label: "Playfair Display", cssVar: "var(--font-playfair), serif", category: "Serif" },
  { id: "lora", label: "Lora Editorial", cssVar: "var(--font-lora), serif", category: "Serif" },
  { id: "merriweather", label: "Merriweather", cssVar: "var(--font-merriweather), serif", category: "Serif" },
  { id: "slab", label: "Roboto Slab", cssVar: "var(--font-slab), serif", category: "Serif" },
  { id: "mono", label: "JetBrains Mono", cssVar: "var(--font-mono), monospace", category: "Mono" },
  { id: "caveat", label: "Caveat Signature", cssVar: "var(--font-caveat), cursive", category: "Script" },
];

export interface TextStyleOverride {
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  letterSpacing?: number;
}

export interface CanvasElement {
  id: string;
  type: "image" | "text" | "divider" | "badge";
  x: number;
  y: number;
  width: number;
  height: number;
  content: string;
  fontFamily: string;
  fontSize: number;
  color: string;
  bgColor?: string;
  borderRadius?: number;
  opacity?: number;
}

export interface LineItem {
  id: string;
  description: string;
  qty: number;
  rate: number;
  taxable: boolean;
}

export interface SummaryRow {
  id: string;
  label: string;
  mode: CalcMode;
  value: number;
  formula: string;
  applyBeforeTax: boolean;
  bold?: boolean;
}

export interface MetaFieldItem {
  id: string;
  label: string;
  value: string;
}

export interface InvoiceData {
  id: string;
  template: TemplateType;
  globalFont: string;
  baseFontSize: number;
  accentColor: string;
  currency: string;
  logo: string;
  logoWidth: number;
  logoHeight: number;
  sectionOrder: SectionId[];
  textStyles: Record<string, TextStyleOverride>;
  freeElements: CanvasElement[];
  companyName: string;
  companyTagline: string;
  companyAddress: string;
  companyEmail: string;
  companyPhone: string;
  companyWebsite: string;
  hstNumber: string;
  clientName: string;
  clientAddress: string;
  metaFields: MetaFieldItem[];
  hstEnabled: boolean;
  hstLabel: string;
  hstRate: number;
  items: LineItem[];
  summaryRows: SummaryRow[];
  paymentDetails: string;
  notes: string;
  labels: Record<string, string>;
}

export const DEFAULT_LABELS: Record<string, string> = {
  docTitle: "INVOICE",
  billToTitle: "BILLED TO",
  colSr: "#",
  colDesc: "DESCRIPTION",
  colQty: "QTY",
  colRate: "UNIT PRICE",
  colTotal: "AMOUNT",
  subtotalLabel: "Subtotal",
  grandTotalLabel: "Total",
  balanceDueLabel: "Balance Due",
  paymentHeading: "Payment Instructions",
  notesHeading: "Terms & Notes",
};

export const DEFAULT_DATA: InvoiceData = {
  id: "default-1",
  template: "executive",
  globalFont: "var(--font-inter), sans-serif",
  baseFontSize: 13,
  accentColor: "#0f294a",
  currency: "CAD",
  logo: "",
  logoWidth: 120,
  logoHeight: 54,
  sectionOrder: ["header", "meta_client", "items_table", "totals_terms"],
  textStyles: {
    docTitle: { fontFamily: "var(--font-jakarta), sans-serif", fontSize: 34, letterSpacing: 6 },
    companyName: { fontFamily: "var(--font-jakarta), sans-serif", fontSize: 20 },
  },
  freeElements: [],
  companyName: "Toronto Sportswear Inc.",
  companyTagline: "Custom Team Apparel, Activewear & Corporate Branding",
  companyAddress: "1200 Bay Street, Suite 400 • Toronto, ON M5R 2A5",
  companyEmail: "billing@torontosportswear.ca",
  companyPhone: "(416) 555-0194",
  companyWebsite: "www.torontosportswear.ca",
  hstNumber: "12345 6789 RT0001",
  clientName: "Maple Leaf Athletics",
  clientAddress: "450 Industrial Pkwy<br>Pickering, ON L1V 1B5",
  metaFields: [
    { id: "m1", label: "Invoice #", value: "INV-00128" },
    { id: "m2", label: "PO #", value: "PO-10492" },
    { id: "m3", label: "Issue Date", value: new Date().toISOString().split("T")[0] },
    { id: "m4", label: "Due Date", value: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0] },
  ],
  hstEnabled: true,
  hstLabel: "HST",
  hstRate: 13,
  items: [
    {
      id: "1",
      description: "<b>Custom Sublimated Team Jerseys</b> — Home & Away Pro Kit",
      qty: 25,
      rate: 48,
      taxable: true,
    },
    {
      id: "2",
      description: "<b>Embroidered Coaching Quarter-Zips</b> — Performance Fleece",
      qty: 10,
      rate: 55,
      taxable: true,
    },
    {
      id: "3",
      description: "<b>Custom Screen-Printed Warmup Hoodies</b> — Heavyweight Cotton",
      qty: 20,
      rate: 42,
      taxable: true,
    },
  ],
  summaryRows: [
    {
      id: "sr-adv",
      label: "Advance Paid (50% Deposit)",
      mode: "formula",
      value: 0,
      formula: "=-TOTAL * 0.5",
      applyBeforeTax: false,
      bold: true,
    },
  ],
  paymentDetails:
    "<b>Terms:</b> 50% advance deposit, 50% prior to dispatch.<br><b>Interac e-Transfer:</b> billing@torontosportswear.ca<br>Production photos & tracking provided prior to final balance.",
  notes:
    "Thank you for your business! We look forward to a long-term partnership.",
  labels: DEFAULT_LABELS,
};

export function evaluateSpreadsheetFormula(
  formula: string,
  vars: Record<string, number>
): { amount: number; error: boolean } {
  try {
    let expr = formula.trim();
    if (expr.startsWith("=")) expr = expr.slice(1);
    if (!expr) return { amount: 0, error: false };

    const sortedKeys = Object.keys(vars).sort((a, b) => b.length - a.length);
    for (const key of sortedKeys) {
      const regex = new RegExp(`\\b${key}\\b`, "gi");
      expr = expr.replace(regex, `(${vars[key]})`);
    }

    if (!/^[0-9+\-*/().\s]+$/.test(expr)) {
      return { amount: 0, error: true };
    }

    // eslint-disable-next-line no-new-func
    const result = Function(`"use strict"; return (${expr});`)();
    if (typeof result !== "number" || !Number.isFinite(result)) {
      return { amount: 0, error: true };
    }
    return { amount: result, error: false };
  } catch {
    return { amount: 0, error: true };
  }
}
