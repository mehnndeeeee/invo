export type TemplateType =
  | "tsw"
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

export interface TableColumn {
  id: string;
  label: string;
  align: "left" | "center" | "right";
  isCurrency?: boolean;
  isRowIndex?: boolean;
  width?: string;
}

export interface LineItem {
  id: string;
  cells: Record<string, string>;
  taxable: boolean;
  highlight?: "none" | "accent" | "subtle";
  bold?: boolean;
}

export interface UniversalTableData {
  columns: TableColumn[];
  rows: LineItem[];
  showHeader?: boolean;
  bordered?: boolean;
}

export interface CanvasElement {
  id: string;
  type: "image" | "text" | "divider" | "badge" | "table";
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
  tableData?: UniversalTableData;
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
  blockOffsets: Record<string, { x: number; y: number }>;
  freeElements: CanvasElement[];
  companyName: string;
  companyTagline: string;
  companySpecialty: string;
  companyAddress: string;
  companyEmail: string;
  companyPhone: string;
  companyWebsite: string;
  hstNumber: string;
  poNumber: string;
  clientName: string;
  clientAddress: string;
  metaFields: MetaFieldItem[];
  hstEnabled: boolean;
  hstLabel: string;
  hstRate: number;
  columns: TableColumn[];
  items: LineItem[];
  totalsTable: UniversalTableData;
  summaryRows: SummaryRow[];
  paymentDetails: string;
  notes: string;
  labels: Record<string, string>;
}

export const DEFAULT_COLUMNS: TableColumn[] = [
  { id: "col_sr", label: "SR#", align: "center", isRowIndex: true, width: "48px" },
  { id: "col_desc", label: "ITEM DESCRIPTION", align: "left" },
  { id: "col_qty", label: "QTY.", align: "center", width: "76px" },
  { id: "col_rate", label: "UNIT PRICE", align: "right", isCurrency: true, width: "110px" },
  { id: "col_total", label: "TOTAL", align: "right", isCurrency: true, width: "120px" },
];

export const DEFAULT_TOTALS_TABLE: UniversalTableData = {
  showHeader: false,
  bordered: true,
  columns: [
    { id: "tcol_label", label: "LABEL", align: "left" },
    { id: "tcol_val", label: "AMOUNT", align: "right", isCurrency: true, width: "132px" },
  ],
  rows: [
    {
      id: "trow_sub",
      taxable: false,
      bold: true,
      cells: { tcol_label: "Sub total", tcol_val: "=SUBTOTAL" },
    },
    {
      id: "trow_hst",
      taxable: false,
      bold: true,
      cells: { tcol_label: "HST (13%)", tcol_val: "=TAX" },
    },
    {
      id: "trow_tot",
      taxable: false,
      bold: true,
      highlight: "accent",
      cells: { tcol_label: "TOTAL:", tcol_val: "=B1+B2" },
    },
    {
      id: "trow_adv",
      taxable: false,
      bold: true,
      cells: { tcol_label: "TOTAL ADVANCE PAID:", tcol_val: "0" },
    },
    {
      id: "trow_bal",
      taxable: false,
      bold: true,
      highlight: "accent",
      cells: { tcol_label: "REMAINING BALANCE :", tcol_val: "=B3-B4" },
    },
  ],
};

export const DEFAULT_LABELS: Record<string, string> = {
  docTitle: "INVOICE",
  billToTitle: "BILLED TO",
  poLabel: "PO#",
  dateLabel: "Date :",
  hstTitleLabel: "HST#",
  companyFieldLabel: "Company:",
  customerFieldLabel: "Customer Name:",
  emailFieldLabel: "Email:",
  websiteFieldLabel: "Website:",
  subtotalLabel: "Sub total",
  grandTotalLabel: "TOTAL:",
  balanceDueLabel: "REMAINING BALANCE :",
  paymentHeading: "Payment terms:",
  notesHeading: "Terms & Notes",
  thankYouFooter:
    "Thanks for your business. Looking forward to building a long-term partnership.",
};

export const DEFAULT_DATA: InvoiceData = {
  id: "default-1",
  template: "tsw",
  globalFont: "var(--font-inter), sans-serif",
  baseFontSize: 13,
  accentColor: "#0c3b75",
  currency: "CAD",
  logo: "",
  logoWidth: 112,
  logoHeight: 54,
  sectionOrder: ["header", "meta_client", "items_table", "totals_terms"],
  textStyles: {
    docTitle: { fontFamily: "var(--font-jakarta), sans-serif", fontSize: 34, letterSpacing: 2 },
    companyName: { fontFamily: "var(--font-jakarta), sans-serif", fontSize: 21 },
  },
  blockOffsets: {},
  freeElements: [],
  companyName: "Toronto Sportswear Inc.",
  companyTagline:
    "BUSINESS AND TEAM BRANDING SOLUTIONS<br><i>Delivering uniforms and apparel on budget and on time</i><br>| <b>Name of Trust</b> |",
  companySpecialty:
    "MANUFACTURERS & SUPPLIER OF SPORTS WEARS, ACTIVEWEARS, STREETWEARS, FASHION WEARS & WORKWEAR",
  companyAddress: "1200 Bay Street, Suite 400 • Toronto, ON M5R 2A5",
  companyEmail: "email@gmail.com",
  companyPhone: "(416) 555-0194",
  companyWebsite: "www.torontosportswear.ca",
  hstNumber: "12345 6789 RT0001",
  poNumber: "PO-10492",
  clientName: "Maple Leaf Athletics",
  clientAddress: "Jordan Vance • 450 Industrial Pkwy, Pickering, ON",
  metaFields: [
    { id: "m1", label: "Invoice #", value: "INV-00128" },
    { id: "m2", label: "PO #", value: "PO-10492" },
    { id: "m3", label: "Issue Date", value: new Date().toISOString().split("T")[0] },
    { id: "m4", label: "Due Date", value: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0] },
  ],
  hstEnabled: true,
  hstLabel: "HST",
  hstRate: 13,
  columns: DEFAULT_COLUMNS,
  items: [
    {
      id: "1",
      cells: {
        col_sr: "1",
        col_desc: "Custom Sublimated Team Jerseys (Home & Away Pro Kit)",
        col_qty: "25",
        col_rate: "48",
        col_total: "=C1*D1",
      },
      taxable: true,
    },
    {
      id: "2",
      cells: {
        col_sr: "2",
        col_desc: "Embroidered Coaching Quarter-Zip Pullovers",
        col_qty: "10",
        col_rate: "55",
        col_total: "=C2*D2",
      },
      taxable: true,
    },
    {
      id: "3",
      cells: {
        col_sr: "3",
        col_desc: "Custom Screen-Printed Warmup Hoodies",
        col_qty: "20",
        col_rate: "42",
        col_total: "=C3*D3",
      },
      taxable: true,
    },
  ],
  totalsTable: DEFAULT_TOTALS_TABLE,
  summaryRows: [],
  paymentDetails:
    "<b>50% in advance and 50% before Shipping</b><br><b>PLEASE E-TRANSFER TO: email@gmail.com</b><br><b>Photos and videos will be shared before final payment.</b>",
  notes: "Thank you for your business!",
  labels: DEFAULT_LABELS,
};

/* ========================================================================= */
/* UNIVERSAL EXCEL / GOOGLE SHEETS EVALUATOR (Works for ANY Table)           */
/* ========================================================================= */
export function colIndexToLetter(idx: number): string {
  let s = "";
  let n = idx;
  while (n >= 0) {
    s = String.fromCharCode((n % 26) + 65) + s;
    n = Math.floor(n / 26) - 1;
  }
  return s;
}

export function letterToColIndex(letters: string): number {
  let res = 0;
  const up = letters.toUpperCase();
  for (let i = 0; i < up.length; i++) {
    res = res * 26 + (up.charCodeAt(i) - 64);
  }
  return res - 1;
}

export function evaluateSheetGrid(
  columns: TableColumn[],
  items: LineItem[],
  extraVars: Record<string, number> = {}
): {
  displayGrid: Record<string, Record<string, string | number>>;
  numericGrid: Record<string, Record<string, number>>;
  rowTotals: number[];
  rawSubtotal: number;
  rawTaxableSubtotal: number;
} {
  const numericGrid: Record<string, Record<string, number>> = {};
  const displayGrid: Record<string, Record<string, string | number>> = {};
  const visiting = new Set<string>();

  const getNumericCell = (rowIdx: number, colIdx: number): number => {
    const row = items[rowIdx];
    const col = columns[colIdx];
    if (!row || !col) return 0;

    if (numericGrid[row.id]?.[col.id] !== undefined) {
      return numericGrid[row.id][col.id];
    }

    const key = `${rowIdx}:${colIdx}`;
    if (visiting.has(key)) return 0;
    visiting.add(key);

    let val = 0;
    if (col.isRowIndex) {
      val = rowIdx + 1;
    } else {
      const raw = (row.cells?.[col.id] ?? "").trim();
      if (raw.startsWith("=")) {
        const evaluated = evalFormulaString(raw, getNumericCell, extraVars);
        val = typeof evaluated === "number" && Number.isFinite(evaluated) ? evaluated : 0;
      } else {
        const stripped = raw.replace(/<[^>]*>/g, "").replace(/[$,]/g, "").trim();
        const num = Number(stripped);
        val = stripped !== "" && !Number.isNaN(num) ? num : 0;
      }
    }

    visiting.delete(key);
    if (!numericGrid[row.id]) numericGrid[row.id] = {};
    numericGrid[row.id][col.id] = val;
    return val;
  };

  items.forEach((row, rIdx) => {
    displayGrid[row.id] = {};
    columns.forEach((col, cIdx) => {
      if (col.isRowIndex) {
        displayGrid[row.id][col.id] = rIdx + 1;
        getNumericCell(rIdx, cIdx);
        return;
      }
      const raw = (row.cells?.[col.id] ?? "").trim();
      if (raw.startsWith("=")) {
        const res = evalFormulaString(raw, getNumericCell, extraVars);
        displayGrid[row.id][col.id] = res;
        if (!numericGrid[row.id]) numericGrid[row.id] = {};
        numericGrid[row.id][col.id] = typeof res === "number" ? res : 0;
      } else {
        const numVal = getNumericCell(rIdx, cIdx);
        const stripped = raw.replace(/<[^>]*>/g, "").replace(/[$,]/g, "").trim();
        if (stripped !== "" && !Number.isNaN(Number(stripped))) {
          displayGrid[row.id][col.id] = numVal;
        } else {
          displayGrid[row.id][col.id] = raw;
        }
      }
    });
  });

  const totalColIdx = Math.max(0, columns.length - 1);
  const rowTotals = items.map((_, rIdx) => getNumericCell(rIdx, totalColIdx));
  const rawSubtotal = rowTotals.reduce((acc, v) => acc + v, 0);
  const rawTaxableSubtotal = items.reduce(
    (acc, item, rIdx) => acc + (item.taxable ? rowTotals[rIdx] : 0),
    0
  );

  return { displayGrid, numericGrid, rowTotals, rawSubtotal, rawTaxableSubtotal };
}

function evalFormulaString(
  formula: string,
  getCell: (r: number, c: number) => number,
  extraVars: Record<string, number>
): number | string {
  try {
    let expr = formula.trim();
    if (expr.startsWith("=")) expr = expr.slice(1);
    if (!expr) return 0;

    expr = expr.replace(
      /\b(SUM|AVERAGE|AVG|MIN|MAX)\(([A-Z]+)(\d+):([A-Z]+)(\d+)\)/gi,
      (_, fn, c1Str, r1Str, c2Str, r2Str) => {
        const c1 = letterToColIndex(c1Str);
        const r1 = parseInt(r1Str, 10) - 1;
        const c2 = letterToColIndex(c2Str);
        const r2 = parseInt(r2Str, 10) - 1;
        const vals: number[] = [];
        for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
          for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
            vals.push(getCell(r, c));
          }
        }
        if (vals.length === 0) return "0";
        const upperFn = fn.toUpperCase();
        if (upperFn === "SUM") return `(${vals.reduce((a, b) => a + b, 0)})`;
        if (upperFn === "AVERAGE" || upperFn === "AVG")
          return `(${vals.reduce((a, b) => a + b, 0) / vals.length})`;
        if (upperFn === "MIN") return `(${Math.min(...vals)})`;
        if (upperFn === "MAX") return `(${Math.max(...vals)})`;
        return "0";
      }
    );

    expr = expr.replace(/\bROUND\(([^,]+),(\d+)\)/gi, (_, valExpr, dec) => {
      return `(Math.round((${valExpr}) * Math.pow(10, ${dec})) / Math.pow(10, ${dec}))`;
    });

    const sortedKeys = Object.keys(extraVars).sort((a, b) => b.length - a.length);
    for (const key of sortedKeys) {
      const regex = new RegExp(`\\b${key}\\b`, "gi");
      expr = expr.replace(regex, `(${extraVars[key]})`);
    }

    expr = expr.replace(/\b([A-Z]+)(\d+)\b/gi, (_, colLetters, rowNumStr) => {
      const cIdx = letterToColIndex(colLetters);
      const rIdx = parseInt(rowNumStr, 10) - 1;
      return `(${getCell(rIdx, cIdx)})`;
    });

    const sanitized = expr.replace(/Math\.(round|pow)/g, "");
    if (!/^[0-9+\-*/().\s]+$/.test(sanitized)) {
      return "#ERR";
    }

    // eslint-disable-next-line no-new-func
    const res = Function(`"use strict"; return (${expr});`)();
    if (typeof res !== "number" || !Number.isFinite(res)) return "#ERR";
    return res;
  } catch {
    return "#ERR";
  }
}

export function createStarterElementTable(): UniversalTableData {
  const c1 = `c_${crypto.randomUUID().slice(0, 5)}`;
  const c2 = `c_${crypto.randomUUID().slice(0, 5)}`;
  const c3 = `c_${crypto.randomUUID().slice(0, 5)}`;
  return {
    showHeader: true,
    bordered: true,
    columns: [
      { id: c1, label: "ITEM / SPEC", align: "left" },
      { id: c2, label: "QTY", align: "center", width: "70px" },
      { id: c3, label: "AMOUNT", align: "right", isCurrency: true, width: "100px" },
    ],
    rows: [
      { id: crypto.randomUUID(), taxable: false, cells: { [c1]: "Custom Item 1", [c2]: "2", [c3]: "=B1*50" } },
      { id: crypto.randomUUID(), taxable: false, cells: { [c1]: "Total", [c2]: "", [c3]: "=SUM(C1:C1)" } },
    ],
  };
}

export function migrateInvoiceData(raw: Partial<InvoiceData>): InvoiceData {
  const merged = { ...DEFAULT_DATA, ...raw };
  const cols = merged.columns && merged.columns.length > 0 ? merged.columns : DEFAULT_COLUMNS;
  const migratedItems = (merged.items || []).map(
    (item: LineItem & { description?: string; qty?: number; rate?: number }, idx: number) => {
      if (item.cells && typeof item.cells === "object") return item;
      return {
        id: item.id || crypto.randomUUID(),
        taxable: item.taxable ?? true,
        cells: {
          col_sr: String(idx + 1),
          col_desc: item.description || "",
          col_qty: String(item.qty ?? 1),
          col_rate: String(item.rate ?? 0),
          col_total: `=C${idx + 1}*D${idx + 1}`,
        },
      };
    }
  );
  const totalsTable =
    merged.totalsTable && merged.totalsTable.columns && merged.totalsTable.rows
      ? merged.totalsTable
      : DEFAULT_TOTALS_TABLE;

  return { ...merged, columns: cols, items: migratedItems, totalsTable };
}
