"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Printer,
  Plus,
  Trash2,
  Upload,
  LayoutTemplate,
  RotateCcw,
  Percent,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Calculator,
  Coins,
  FolderOpen,
  Download,
  Type,
  ArrowUp,
  ArrowDown,
  Highlighter,
  Check,
  X,
  Shapes,
  ImagePlus,
  Square,
  Minus,
  Eye,
  Pencil,
  ClipboardPaste,
} from "lucide-react";
import {
  TemplateType,
  CalcMode,
  SummaryRow,
  CanvasElement,
  InvoiceData,
  DEFAULT_DATA,
  FONT_LIBRARY,
  colIndexToLetter,
  evaluateSheetGrid,
  evaluateSpreadsheetFormula,
  migrateInvoiceData,
} from "@/lib/invoice-engine";
import { CanvaInvoiceSheet } from "@/components/CanvaCanvas";

export default function IndustrialInvoiceStudio() {
  const [data, setData] = useState<InvoiceData>(DEFAULT_DATA);
  const [savedVault, setSavedVault] = useState<InvoiceData[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isDraggingLogo, setIsDraggingLogo] = useState(false);
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
  const [activeTab, setActiveTab] = useState<"design" | "elements" | "calc" | "vault">("design");
  const [selectedBlock, setSelectedBlock] = useState<string | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [toolbarPos, setToolbarPos] = useState<{ top: number; left: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportFileName, setExportFileName] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    try {
      const current = localStorage.getItem("invoice_studio_tsw_v3");
      if (current) setData(migrateInvoiceData(JSON.parse(current)));
      const vault = localStorage.getItem("invoice_studio_vault_tsw_v3");
      if (vault) {
        const parsedVault = JSON.parse(vault);
        setSavedVault(Array.isArray(parsedVault) ? parsedVault.map(migrateInvoiceData) : []);
      }
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem("invoice_studio_tsw_v3", JSON.stringify(data));
    }
  }, [data, loaded]);

  useEffect(() => {
    const handleSelection = () => {
      if (previewMode) {
        setToolbarPos(null);
        return;
      }
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.toString().trim()) {
        setToolbarPos(null);
        return;
      }
      const node = sel.anchorNode;
      const el =
        node?.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node?.parentElement;
      if (!el?.closest("#invoice-sheet")) {
        setToolbarPos(null);
        return;
      }
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      setToolbarPos({
        top: Math.max(12, rect.top + window.scrollY - 48),
        left: Math.max(16, rect.left + window.scrollX + rect.width / 2 - 130),
      });
    };
    document.addEventListener("selectionchange", handleSelection);
    return () => document.removeEventListener("selectionchange", handleSelection);
  }, [previewMode]);

  const execFormat = (cmd: string, value?: string) => document.execCommand(cmd, false, value);

  const updateField = <K extends keyof InvoiceData>(field: K, value: InvoiceData[K]) => {
    setData((prev) => ({ ...prev, [field]: value }));
  };

  const updateBlockStyle = (
    blockKey: string,
    patch: { fontFamily?: string; fontSize?: number; color?: string; letterSpacing?: number }
  ) => {
    setData((prev) => ({
      ...prev,
      textStyles: {
        ...prev.textStyles,
        [blockKey]: { ...(prev.textStyles?.[blockKey] || {}), ...patch },
      },
    }));
  };

  const resetSingleBlockOffset = (blockKey: string) => {
    setData((prev) => {
      const nextOffsets = { ...(prev.blockOffsets || {}) };
      delete nextOffsets[blockKey];
      return { ...prev, blockOffsets: nextOffsets };
    });
  };

  const processLogoFile = useCallback((file: File | null | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setData((prev) => ({ ...prev, logo: reader.result as string }));
      notify("Logo added — drag to move, pull 4 corners to resize!");
    };
    reader.readAsDataURL(file);
  }, []);

  const addFreeImageFile = useCallback((file: File | null | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const newEl: CanvasElement = {
        id: crypto.randomUUID(),
        type: "image",
        x: 240,
        y: 220,
        width: 180,
        height: 110,
        content: reader.result as string,
        fontFamily: DEFAULT_DATA.globalFont,
        fontSize: 14,
        color: "#0f172a",
      };
      setData((prev) => ({ ...prev, freeElements: [...prev.freeElements, newEl] }));
      setSelectedElementId(newEl.id);
      notify("Image added — drag to move, pull corners to resize!");
    };
    reader.readAsDataURL(file);
  }, []);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith("image/")) {
          e.preventDefault();
          const file = items[i].getAsFile();
          if (!data.logo) processLogoFile(file);
          else addFreeImageFile(file);
          break;
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [data.logo, processLogoFile, addFreeImageFile]);

  const handleUniversalClipboardPaste = async () => {
    try {
      if (!navigator.clipboard?.read) {
        notify("Tap & hold any text box to Paste, or use + Image");
        return;
      }
      const clipboardItems = await navigator.clipboard.read();
      for (const item of clipboardItems) {
        const imageType = item.types.find((t) => t.startsWith("image/"));
        if (imageType) {
          const blob = await item.getType(imageType);
          const file = new File([blob], "pasted-image.png", { type: imageType });
          if (!data.logo) processLogoFile(file);
          else addFreeImageFile(file);
          return;
        }
        if (item.types.includes("text/plain")) {
          const blob = await item.getType("text/plain");
          const text = await blob.text();
          if (text.trim()) {
            const el: CanvasElement = {
              id: crypto.randomUUID(),
              type: "text",
              x: 200,
              y: 240,
              width: 260,
              height: 44,
              content: text,
              fontFamily: data.globalFont,
              fontSize: 13,
              color: "#0f172a",
            };
            setData((prev) => ({ ...prev, freeElements: [...prev.freeElements, el] }));
            setSelectedElementId(el.id);
            notify("Pasted text box onto invoice!");
            return;
          }
        }
      }
      notify("Clipboard is empty");
    } catch {
      notify("Tap & hold any text field to Paste, or tap + Image");
    }
  };

  const addFreeText = () => {
    const el: CanvasElement = {
      id: crypto.randomUUID(),
      type: "text",
      x: 220,
      y: 260,
      width: 240,
      height: 44,
      content: "<b>Double-tap to edit text</b><br>Drag anywhere on invoice",
      fontFamily: data.globalFont,
      fontSize: 13,
      color: "#0f172a",
    };
    setData((prev) => ({ ...prev, freeElements: [...prev.freeElements, el] }));
    setSelectedElementId(el.id);
  };

  const addFreeBadge = () => {
    const el: CanvasElement = {
      id: crypto.randomUUID(),
      type: "badge",
      x: 540,
      y: 130,
      width: 150,
      height: 40,
      content: "PAID IN FULL",
      fontFamily: "var(--font-jakarta), sans-serif",
      fontSize: 13,
      color: "#ffffff",
      bgColor: "#059669",
      borderRadius: 6,
    };
    setData((prev) => ({ ...prev, freeElements: [...prev.freeElements, el] }));
    setSelectedElementId(el.id);
  };

  const addFreeDivider = () => {
    const el: CanvasElement = {
      id: crypto.randomUUID(),
      type: "divider",
      x: 48,
      y: 420,
      width: 720,
      height: 3,
      content: "",
      fontFamily: data.globalFont,
      fontSize: 12,
      color: data.accentColor,
    };
    setData((prev) => ({ ...prev, freeElements: [...prev.freeElements, el] }));
    setSelectedElementId(el.id);
  };

  const updateFreeElement = (id: string, patch: Partial<CanvasElement>) => {
    setData((prev) => ({
      ...prev,
      freeElements: prev.freeElements.map((el) => (el.id === id ? { ...el, ...patch } : el)),
    }));
  };

  const deleteFreeElement = (id: string) => {
    setData((prev) => ({
      ...prev,
      freeElements: prev.freeElements.filter((el) => el.id !== id),
    }));
    if (selectedElementId === id) setSelectedElementId(null);
  };

  const duplicateFreeElement = (el: CanvasElement) => {
    const copy = { ...el, id: crypto.randomUUID(), x: el.x + 24, y: el.y + 24 };
    setData((prev) => ({ ...prev, freeElements: [...prev.freeElements, copy] }));
    setSelectedElementId(copy.id);
  };

  // =========================================================================
  // DYNAMIC SPREADSHEET COLUMNS & CELLS HANDLERS
  // =========================================================================
  const addColumn = () => {
    const nextIdx = data.columns.length;
    const letter = colIndexToLetter(nextIdx);
    const newColId = `col_${crypto.randomUUID().slice(0, 6)}`;
    setData((prev) => ({
      ...prev,
      columns: [
        ...prev.columns,
        { id: newColId, label: `COL ${letter}`, align: "right", isCurrency: false, width: "92px" },
      ],
      items: prev.items.map((item) => ({
        ...item,
        cells: { ...item.cells, [newColId]: "" },
      })),
    }));
    notify(`Added Column ${letter}`);
  };

  const removeColumn = (colId: string) => {
    if (data.columns.length <= 2) return;
    setData((prev) => ({
      ...prev,
      columns: prev.columns.filter((c) => c.id !== colId),
      items: prev.items.map((item) => {
        const nextCells = { ...item.cells };
        delete nextCells[colId];
        return { ...item, cells: nextCells };
      }),
    }));
    notify("Column deleted");
  };

  const updateColumnLabel = (colId: string, label: string) => {
    setData((prev) => ({
      ...prev,
      columns: prev.columns.map((c) => (c.id === colId ? { ...c, label } : c)),
    }));
  };

  const updateCell = (itemId: string, colId: string, rawVal: string) => {
    setData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, cells: { ...item.cells, [colId]: rawVal } } : item
      ),
    }));
  };

  const addItem = () => {
    const rowNum = data.items.length + 1;
    const cells: Record<string, string> = {};
    data.columns.forEach((col, cIdx) => {
      if (col.isRowIndex) cells[col.id] = String(rowNum);
      else if (cIdx === 1) cells[col.id] = "New Line Item";
      else if (cIdx === 2) cells[col.id] = "1";
      else if (cIdx === 3) cells[col.id] = "100";
      else if (cIdx === data.columns.length - 1 && data.columns.length >= 4) {
        cells[col.id] = `=C${rowNum}*D${rowNum}`;
      } else {
        cells[col.id] = "";
      }
    });

    setData((prev) => ({
      ...prev,
      items: [...prev.items, { id: crypto.randomUUID(), cells, taxable: true }],
    }));
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    const next = index + dir;
    if (next < 0 || next >= data.items.length) return;
    const copy = [...data.items];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    updateField("items", copy);
  };

  const removeItem = (id: string) => {
    setData((prev) => ({ ...prev, items: prev.items.filter((item) => item.id !== id) }));
  };

  const addSummaryRow = (preset?: Partial<SummaryRow>) => {
    setData((prev) => ({
      ...prev,
      summaryRows: [
        ...prev.summaryRows,
        {
          id: crypto.randomUUID(),
          label: preset?.label || "Custom Adjustment",
          mode: preset?.mode || "fixed",
          value: preset?.value ?? -100,
          formula: preset?.formula || "=-100",
          applyBeforeTax: preset?.applyBeforeTax ?? false,
          bold: preset?.bold ?? false,
        },
      ],
    }));
  };

  const updateSummaryRow = (id: string, patch: Partial<SummaryRow>) => {
    setData((prev) => ({
      ...prev,
      summaryRows: prev.summaryRows.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const removeSummaryRow = (id: string) => {
    setData((prev) => ({
      ...prev,
      summaryRows: prev.summaryRows.filter((r) => r.id !== id),
    }));
  };

  // =========================================================================
  // LIVE GOOGLE SHEETS GRID + SUMMARY FORMULA ENGINE
  // =========================================================================
  const { displayGrid, rowTotals, rawSubtotal, rawTaxableSubtotal } = evaluateSheetGrid(
    data.columns,
    data.items
  );

  const baseVars: Record<string, number> = {
    SUBTOTAL: rawSubtotal,
    TAXABLE: rawTaxableSubtotal,
  };
  rowTotals.forEach((tot, idx) => {
    baseVars[`ITEM${idx + 1}`] = tot;
  });

  let preTaxAdjustmentTotal = 0;
  const computedRows: Record<string, { amount: number; error: boolean }> = {};

  data.summaryRows
    .filter((r) => r.applyBeforeTax)
    .forEach((r) => {
      if (r.mode === "fixed") computedRows[r.id] = { amount: r.value, error: false };
      else if (r.mode === "percent")
        computedRows[r.id] = { amount: rawSubtotal * (r.value / 100), error: false };
      else
        computedRows[r.id] = evaluateSpreadsheetFormula(
          r.formula,
          baseVars,
          data.columns,
          data.items
        );
      preTaxAdjustmentTotal += computedRows[r.id].amount;
    });

  const taxableRatio = rawSubtotal > 0 ? rawTaxableSubtotal / rawSubtotal : 1;
  const adjustedTaxableBase = Math.max(
    0,
    rawTaxableSubtotal + preTaxAdjustmentTotal * taxableRatio
  );
  const taxAmount = data.hstEnabled ? adjustedTaxableBase * (data.hstRate / 100) : 0;
  const totalWithTax = rawSubtotal + preTaxAdjustmentTotal + taxAmount;

  const postVars: Record<string, number> = { ...baseVars, TAX: taxAmount, TOTAL: totalWithTax };
  let postTaxAdjustmentTotal = 0;

  data.summaryRows
    .filter((r) => !r.applyBeforeTax)
    .forEach((r) => {
      if (r.mode === "fixed") computedRows[r.id] = { amount: r.value, error: false };
      else if (r.mode === "percent")
        computedRows[r.id] = { amount: totalWithTax * (r.value / 100), error: false };
      else
        computedRows[r.id] = evaluateSpreadsheetFormula(
          r.formula,
          postVars,
          data.columns,
          data.items
        );
      postTaxAdjustmentTotal += computedRows[r.id].amount;
    });

  const balanceDue = totalWithTax + postTaxAdjustmentTotal;

  const formatMoney = (val: number) => {
    const code = data.currency.trim().toUpperCase();
    try {
      return new Intl.NumberFormat("en-CA", {
        style: "currency",
        currency: code,
        currencyDisplay: "narrowSymbol",
      }).format(val);
    } catch {
      const sign = val < 0 ? "-" : "";
      return `${sign}${data.currency}${Math.abs(val).toFixed(2)}`;
    }
  };

  const openExportModal = () => {
    setSelectedBlock(null);
    setSelectedElementId(null);
    setToolbarPos(null);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    const stripHtml = (s: string) =>
      s.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    const invNum = stripHtml(data.poNumber || data.metaFields?.[0]?.value || "INV-001");
    const client = stripHtml(data.clientName || "Client");
    setExportFileName(`${invNum} - ${client}`);
    setExportModalOpen(true);
  };

  const confirmExportPDF = () => {
    setExportModalOpen(false);
    const cleanName = exportFileName.replace(/\.pdf$/i, "").trim() || "Invoice";
    const originalTitle = document.title;
    document.title = cleanName;

    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
        document.title = originalTitle;
      }, 80);
    });
  };

  const saveToVault = () => {
    const entry = { ...data, id: crypto.randomUUID() };
    const updated = [entry, ...savedVault];
    setSavedVault(updated);
    localStorage.setItem("invoice_studio_vault_tsw_v3", JSON.stringify(updated));
    notify("Saved snapshot to Vault");
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tsw-invoice-${Date.now()}.json`;
    a.click();
  };

  const importJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setData(migrateInvoiceData(JSON.parse(reader.result as string)));
        notify("Invoice loaded from JSON");
      } catch {
        notify("Invalid JSON file");
      }
    };
    reader.readAsText(file);
  };

  if (!loaded) return null;

  const activeFreeElement = data.freeElements.find((e) => e.id === selectedElementId) || null;
  const activeBlockOverride = selectedBlock ? data.textStyles?.[selectedBlock] || {} : {};
  const hasBlockOffset = selectedBlock && Boolean(data.blockOffsets?.[selectedBlock]);
  return (
    <div className="min-h-screen bg-slate-200/90 text-slate-900 flex flex-col lg:flex-row">
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-emerald-400" /> {toast}
        </div>
      )}

      {/* GOOGLE DOCS FLOATING FORMATTING BAR */}
      {toolbarPos && !previewMode && (
        <div
          onMouseDown={(e) => e.preventDefault()}
          style={{ top: toolbarPos.top, left: toolbarPos.left }}
          className="no-print fixed z-50 bg-slate-900 text-white rounded-lg shadow-2xl px-2 py-1.5 flex items-center gap-1 border border-slate-700"
        >
          <button onClick={() => execFormat("bold")} className="p-1.5 hover:bg-slate-700 rounded">
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => execFormat("italic")} className="p-1.5 hover:bg-slate-700 rounded">
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => execFormat("underline")}
            className="p-1.5 hover:bg-slate-700 rounded"
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => execFormat("strikeThrough")}
            className="p-1.5 hover:bg-slate-700 rounded"
          >
            <Strikethrough className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 bg-slate-700 mx-0.5" />
          <button
            onClick={() => execFormat("hiliteColor", "#fef08a")}
            className="p-1.5 hover:bg-slate-700 rounded text-yellow-300"
          >
            <Highlighter className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => execFormat("foreColor", data.accentColor)}
            className="w-5 h-5 rounded-full border border-white/40 mx-1"
            style={{ backgroundColor: data.accentColor }}
          />
          <button
            onClick={() => execFormat("removeFormat")}
            className="p-1.5 hover:bg-slate-700 rounded text-slate-400"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* LEFT STUDIO SIDEBAR */}
      {!previewMode && (
        <aside className="no-print w-full lg:w-[440px] bg-white border-r border-slate-200 flex flex-col lg:h-screen shrink-0">
          <div className="p-4 border-b flex items-center justify-between gap-2">
            <div>
              <h1 className="text-base font-extrabold tracking-tight">Invoice Studio Ultra</h1>
              <p className="text-[11px] text-slate-500">
                Excel Grid • Movable Boxes • Touch Ready
              </p>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={() => {
                  setSelectedBlock(null);
                  setSelectedElementId(null);
                  setPreviewMode(true);
                }}
                className="px-2.5 py-2 text-xs font-medium border rounded-lg hover:bg-slate-50 flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
              <button
                onClick={saveToVault}
                className="px-2.5 py-2 text-xs font-medium border rounded-lg hover:bg-slate-50"
              >
                Save
              </button>
              <button
                onClick={openExportModal}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 rounded-lg text-xs font-semibold shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" /> Export PDF
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 border-b bg-slate-50 text-[11px] font-semibold">
            <button
              onClick={() => setActiveTab("design")}
              className={`py-2.5 flex items-center justify-center gap-1 border-b-2 ${
                activeTab === "design"
                  ? "border-slate-900 text-slate-900 bg-white"
                  : "border-transparent text-slate-500"
              }`}
            >
              <LayoutTemplate className="w-3.5 h-3.5" /> Style
            </button>
            <button
              onClick={() => setActiveTab("elements")}
              className={`py-2.5 flex items-center justify-center gap-1 border-b-2 ${
                activeTab === "elements"
                  ? "border-slate-900 text-slate-900 bg-white"
                  : "border-transparent text-slate-500"
              }`}
            >
              <Shapes className="w-3.5 h-3.5" /> Elements
            </button>
            <button
              onClick={() => setActiveTab("calc")}
              className={`py-2.5 flex items-center justify-center gap-1 border-b-2 ${
                activeTab === "calc"
                  ? "border-slate-900 text-slate-900 bg-white"
                  : "border-transparent text-slate-500"
              }`}
            >
              <Calculator className="w-3.5 h-3.5" /> Math
            </button>
            <button
              onClick={() => setActiveTab("vault")}
              className={`py-2.5 flex items-center justify-center gap-1 border-b-2 ${
                activeTab === "vault"
                  ? "border-slate-900 text-slate-900 bg-white"
                  : "border-transparent text-slate-500"
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" /> Vault
            </button>
          </div>

          {selectedBlock && selectedBlock !== "logo" && (
            <div className="bg-blue-50/90 border-b border-blue-200 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 flex items-center gap-1">
                  <Type className="w-3 h-3" /> Selected ({selectedBlock})
                </span>
                <div className="flex items-center gap-2">
                  {hasBlockOffset && (
                    <button
                      onClick={() => resetSingleBlockOffset(selectedBlock)}
                      className="text-[10px] text-blue-700 underline font-semibold"
                    >
                      Snap Back
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedBlock(null)}
                    className="text-blue-600 hover:text-blue-900"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {!selectedBlock.startsWith("box_") && (
                <div className="grid grid-cols-12 gap-2">
                  <select
                    value={activeBlockOverride.fontFamily || data.globalFont}
                    onChange={(e) =>
                      updateBlockStyle(selectedBlock, { fontFamily: e.target.value })
                    }
                    className="col-span-7 px-2 py-1.5 bg-white border border-blue-200 rounded text-xs"
                  >
                    {FONT_LIBRARY.map((f) => (
                      <option key={f.id} value={f.cssVar}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <div className="col-span-3 flex items-center bg-white border border-blue-200 rounded px-1.5">
                    <input
                      type="number"
                      min={8}
                      max={96}
                      value={activeBlockOverride.fontSize || data.baseFontSize}
                      onChange={(e) =>
                        updateBlockStyle(selectedBlock, { fontSize: Number(e.target.value) })
                      }
                      className="w-full text-xs outline-none"
                    />
                    <span className="text-[10px] text-slate-400">px</span>
                  </div>
                  <input
                    type="color"
                    value={activeBlockOverride.color || "#0f172a"}
                    onChange={(e) =>
                      updateBlockStyle(selectedBlock, { color: e.target.value })
                    }
                    className="col-span-2 w-full h-7 rounded cursor-pointer border border-blue-200 bg-white"
                    title="Text Color"
                  />
                </div>
              )}
            </div>
          )}

          {activeFreeElement && (
            <div className="bg-indigo-50/90 border-b border-indigo-200 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-800">
                  Selected {activeFreeElement.type.toUpperCase()} Element
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => deleteFreeElement(activeFreeElement.id)}
                    className="text-red-600 hover:underline text-[11px] font-medium"
                  >
                    Delete
                  </button>
                  <button
                    onClick={() => setSelectedElementId(null)}
                    className="text-indigo-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {activeFreeElement.type !== "image" && (
                <div className="grid grid-cols-12 gap-2">
                  <select
                    value={activeFreeElement.fontFamily}
                    onChange={(e) =>
                      updateFreeElement(activeFreeElement.id, { fontFamily: e.target.value })
                    }
                    className="col-span-7 px-2 py-1 bg-white border border-indigo-200 rounded text-xs"
                  >
                    {FONT_LIBRARY.map((f) => (
                      <option key={f.id} value={f.cssVar}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={8}
                    max={96}
                    value={activeFreeElement.fontSize}
                    onChange={(e) =>
                      updateFreeElement(activeFreeElement.id, {
                        fontSize: Number(e.target.value),
                      })
                    }
                    className="col-span-3 px-2 py-1 bg-white border border-indigo-200 rounded text-xs"
                  />
                  <input
                    type="color"
                    value={activeFreeElement.color}
                    onChange={(e) =>
                      updateFreeElement(activeFreeElement.id, { color: e.target.value })
                    }
                    className="col-span-2 w-full h-7 rounded cursor-pointer border border-indigo-200 bg-white"
                  />
                </div>
              )}

              <div className="flex items-center gap-3 text-[11px] text-slate-600">
                <span>Opacity</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={activeFreeElement.opacity ?? 1}
                  onChange={(e) =>
                    updateFreeElement(activeFreeElement.id, {
                      opacity: Number(e.target.value),
                    })
                  }
                  className="flex-1 accent-indigo-600 h-1.5"
                />
                {activeFreeElement.type === "badge" && (
                  <>
                    <span>Fill</span>
                    <input
                      type="color"
                      value={activeFreeElement.bgColor || "#059669"}
                      onChange={(e) =>
                        updateFreeElement(activeFreeElement.id, { bgColor: e.target.value })
                      }
                      className="w-6 h-6 rounded cursor-pointer border"
                    />
                  </>
                )}
              </div>
            </div>
          )}

          <div className="p-5 overflow-y-auto flex-1 space-y-6">
            {activeTab === "design" && (
              <>
                <section className="space-y-2.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Layout Theme
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "tsw", label: "TSW" },
                        { id: "executive", label: "Executive Pro" },
                        { id: "corporate", label: "Corporate Grid" },
                        { id: "swiss", label: "Swiss Stone" },
                        { id: "classic", label: "Classic Header" },
                        { id: "modern", label: "Modern Clean" },
                      ] as { id: TemplateType; label: string }[]
                    ).map((t) => (
                      <button
                        key={t.id}
                        onClick={() => updateField("template", t.id)}
                        className={`py-2 px-2 rounded-lg border text-xs font-semibold ${
                          data.template === t.id
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="space-y-3 border-t pt-4">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Document Typography
                  </label>
                  <div className="grid grid-cols-12 gap-2">
                    <select
                      value={data.globalFont}
                      onChange={(e) => updateField("globalFont", e.target.value)}
                      className="col-span-8 px-2.5 py-2 border rounded-lg text-xs bg-white font-medium"
                    >
                      {FONT_LIBRARY.map((f) => (
                        <option key={f.id} value={f.cssVar}>
                          {f.label} ({f.category})
                        </option>
                      ))}
                    </select>
                    <div className="col-span-4 flex items-center border rounded-lg px-2 bg-white">
                      <span className="text-[10px] text-slate-400 mr-1">Base</span>
                      <input
                        type="number"
                        min={10}
                        max={20}
                        value={data.baseFontSize}
                        onChange={(e) => updateField("baseFontSize", Number(e.target.value))}
                        className="w-full text-xs font-semibold outline-none text-right"
                      />
                      <span className="text-[10px] text-slate-400 ml-0.5">px</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-medium text-slate-600">Brand Color</span>
                    <div className="flex items-center gap-1.5">
                      {["#0c3b75", "#0f294a", "#e15b49", "#059669", "#7c3aed", "#18181b"].map(
                        (color) => (
                          <button
                            key={color}
                            onClick={() => updateField("accentColor", color)}
                            className={`w-5 h-5 rounded-full border-2 ${
                              data.accentColor === color
                                ? "border-slate-400 scale-110"
                                : "border-transparent"
                            }`}
                            style={{ backgroundColor: color }}
                          />
                        )
                      )}
                      <input
                        type="color"
                        value={data.accentColor}
                        onChange={(e) => updateField("accentColor", e.target.value)}
                        className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                      <Coins className="w-3.5 h-3.5" /> Currency
                    </span>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={
                          ["CAD", "USD", "EUR", "GBP", "AUD", "INR", "JPY"].includes(
                            data.currency.toUpperCase()
                          )
                            ? data.currency.toUpperCase()
                            : "CUSTOM"
                        }
                        onChange={(e) => {
                          if (e.target.value !== "CUSTOM") updateField("currency", e.target.value);
                        }}
                        className="px-2 py-1 border rounded-lg text-xs bg-white font-medium"
                      >
                        <option value="CAD">CAD ($)</option>
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                        <option value="AUD">AUD ($)</option>
                        <option value="INR">INR (₹)</option>
                        <option value="JPY">JPY (¥)</option>
                        <option value="CUSTOM">Custom</option>
                      </select>
                      <input
                        type="text"
                        value={data.currency}
                        onChange={(e) => updateField("currency", e.target.value)}
                        className="w-16 px-2 py-1 border rounded-lg text-xs text-center uppercase"
                      />
                    </div>
                  </div>
                </section>

                <section className="space-y-2.5 border-t pt-4">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Company Logo (Drag to Move • Pull 4 Corners to Resize)
                  </label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingLogo(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setIsDraggingLogo(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDraggingLogo(false);
                      processLogoFile(e.dataTransfer.files?.[0]);
                    }}
                    className={`border-2 border-dashed rounded-xl p-3.5 text-center transition-all ${
                      isDraggingLogo
                        ? "border-blue-600 bg-blue-50"
                        : "border-slate-300 bg-slate-50/50"
                    }`}
                  >
                    {data.logo ? (
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={data.logo}
                            alt="Logo"
                            className="h-9 w-9 object-contain rounded bg-white border p-1"
                          />
                          <div className="text-left">
                            <p className="text-xs font-medium text-slate-700">
                              {data.logoWidth} × {data.logoHeight}px
                            </p>
                            <p className="text-[10px] text-slate-400">
                              Drag logo or corners directly on sheet
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => updateField("logo", "")}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center py-1 space-y-1">
                        <Upload className="w-4 h-4 text-slate-500" />
                        <span className="text-xs text-slate-600">
                          <b className="underline">Browse</b>, drop image anywhere, or{" "}
                          <kbd className="px-1 py-0.5 text-[10px] bg-white border rounded">Ctrl+V</kbd>
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => processLogoFile(e.target.files?.[0])}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </section>
              </>
            )}

            {activeTab === "elements" && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Universal Elements & Touch Clipboard
                    </h2>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Every text field & container on sheet is draggable
                    </p>
                  </div>
                  {Object.keys(data.blockOffsets || {}).length > 0 && (
                    <button
                      onClick={() => {
                        updateField("blockOffsets", {});
                        notify("All moved items snapped back to grid");
                      }}
                      className="text-[11px] text-blue-600 font-semibold hover:underline"
                    >
                      Reset Positions
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={handleUniversalClipboardPaste}
                    className="col-span-2 p-3 border-2 border-dashed border-blue-300 bg-blue-50/50 rounded-xl hover:bg-blue-50 flex items-center justify-center gap-2 text-xs font-bold text-blue-700"
                  >
                    <ClipboardPaste className="w-4 h-4" />
                    Paste Image or Text from Clipboard (iPad / Phone / PC)
                  </button>

                  <button
                    onClick={addFreeText}
                    className="p-3 border rounded-xl hover:bg-slate-50 flex flex-col items-center gap-1.5 text-xs font-semibold text-slate-700"
                  >
                    <Type className="w-5 h-5 text-blue-600" />
                    + Free Text Box
                  </button>

                  <label className="p-3 border rounded-xl hover:bg-slate-50 flex flex-col items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                    <ImagePlus className="w-5 h-5 text-emerald-600" />
                    + Image / Signature
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => addFreeImageFile(e.target.files?.[0])}
                      className="hidden"
                    />
                  </label>

                  <button
                    onClick={addFreeBadge}
                    className="p-3 border rounded-xl hover:bg-slate-50 flex flex-col items-center gap-1.5 text-xs font-semibold text-slate-700"
                  >
                    <Square className="w-5 h-5 text-purple-600" />
                    + Status Stamp
                  </button>

                  <button
                    onClick={addFreeDivider}
                    className="p-3 border rounded-xl hover:bg-slate-50 flex flex-col items-center gap-1.5 text-xs font-semibold text-slate-700"
                  >
                    <Minus className="w-5 h-5 text-slate-600" />
                    + Divider Line
                  </button>
                </div>

                {data.freeElements.length > 0 && (
                  <div className="border-t pt-4 space-y-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Canvas Layers ({data.freeElements.length})
                    </h3>
                    {data.freeElements.map((el, i) => (
                      <div
                        key={el.id}
                        onClick={() => setSelectedElementId(el.id)}
                        className={`p-2.5 border rounded-lg flex items-center justify-between text-xs cursor-pointer ${
                          selectedElementId === el.id ? "border-blue-500 bg-blue-50/50" : ""
                        }`}
                      >
                        <span className="font-medium capitalize">
                          Layer {i + 1}: {el.type} ({el.width}×{el.height})
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteFreeElement(el.id);
                          }}
                          className="text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === "calc" && (
              <>
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                      <Percent className="w-3.5 h-3.5" /> Tax (HST / GST / VAT)
                    </label>
                    <input
                      type="checkbox"
                      checked={data.hstEnabled}
                      onChange={(e) => updateField("hstEnabled", e.target.checked)}
                      className="w-4 h-4 accent-slate-900"
                    />
                  </div>
                  {data.hstEnabled && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={data.hstLabel}
                        onChange={(e) => updateField("hstLabel", e.target.value)}
                        className="w-24 px-2.5 py-1 border rounded-lg text-xs font-medium"
                      />
                      <input
                        type="number"
                        step="any"
                        value={data.hstRate}
                        onChange={(e) => updateField("hstRate", Number(e.target.value))}
                        className="w-20 px-2.5 py-1 border rounded-lg text-xs"
                      />
                      <button
                        onClick={() => {
                          updateField("hstLabel", "HST");
                          updateField("hstRate", 13);
                        }}
                        className="text-[11px] px-2 py-1 bg-slate-100 rounded hover:bg-slate-200"
                      >
                        ON 13%
                      </button>
                      <button
                        onClick={() => {
                          updateField("hstLabel", "GST");
                          updateField("hstRate", 5);
                        }}
                        className="text-[11px] px-2 py-1 bg-slate-100 rounded hover:bg-slate-200"
                      >
                        GST 5%
                      </button>
                    </div>
                  )}
                </section>

                <section className="space-y-3 border-t pt-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Spreadsheet Columns ({data.columns.length})
                    </h2>
                    <button
                      onClick={addColumn}
                      className="text-xs text-blue-600 font-semibold flex items-center gap-1 hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Column
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {data.columns.map((col, cIdx) => (
                      <div
                        key={col.id}
                        className="flex items-center justify-between gap-2 p-2 bg-slate-50 border rounded-lg text-xs"
                      >
                        <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 bg-slate-200 rounded">
                          {colIndexToLetter(cIdx)}
                        </span>
                        <input
                          type="text"
                          value={col.label}
                          onChange={(e) => updateColumnLabel(col.id, e.target.value)}
                          className="flex-1 bg-white border rounded px-2 py-1 text-xs font-medium"
                        />
                        {!col.isRowIndex && (
                          <label className="flex items-center gap-1 text-[10px] text-slate-600 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(col.isCurrency)}
                              onChange={(e) =>
                                updateField(
                                  "columns",
                                  data.columns.map((c) =>
                                    c.id === col.id ? { ...c, isCurrency: e.target.checked } : c
                                  )
                                )
                              }
                            />
                            $
                          </label>
                        )}
                        {data.columns.length > 2 && !col.isRowIndex && (
                          <button
                            onClick={() => removeColumn(col.id)}
                            className="text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                <section className="space-y-3 border-t pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Summary Formulas & Adjustments
                      </h2>
                      <p className="text-[10px] text-slate-400">
                        Supports <code>=SUM(E1:E5)</code>, <code>=C1*D1</code>,{" "}
                        <code>SUBTOTAL</code>, <code>TOTAL</code>
                      </p>
                    </div>
                    <button
                      onClick={() => addSummaryRow()}
                      className="text-xs text-blue-600 font-semibold flex items-center gap-1 hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Row
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() =>
                        addSummaryRow({
                          label: "TOTAL ADVANCE PAID:",
                          mode: "fixed",
                          value: -500,
                          applyBeforeTax: false,
                          bold: true,
                        })
                      }
                      className="text-[11px] px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded"
                    >
                      + Advance Paid
                    </button>
                    <button
                      onClick={() =>
                        addSummaryRow({
                          label: "50% Deposit Formula",
                          mode: "formula",
                          formula: "=-TOTAL * 0.5",
                          applyBeforeTax: false,
                          bold: true,
                        })
                      }
                      className="text-[11px] px-2 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded"
                    >
                      + 50% Formula
                    </button>
                    <button
                      onClick={() =>
                        addSummaryRow({
                          label: "Discount (-10%)",
                          mode: "percent",
                          value: -10,
                          applyBeforeTax: true,
                        })
                      }
                      className="text-[11px] px-2 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded"
                    >
                      + % Discount
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {data.summaryRows.map((row) => {
                      const evalRes = computedRows[row.id];
                      return (
                        <div key={row.id} className="p-3 border rounded-lg bg-slate-50 space-y-2 text-xs">
                          <div className="flex gap-1.5 items-center">
                            <input
                              type="text"
                              value={row.label}
                              onChange={(e) => updateSummaryRow(row.id, { label: e.target.value })}
                              className="flex-1 px-2 py-1 bg-white border rounded font-medium"
                            />
                            <button
                              onClick={() => updateSummaryRow(row.id, { bold: !row.bold })}
                              className={`p-1 rounded border ${
                                row.bold ? "bg-slate-900 text-white" : "bg-white text-slate-500"
                              }`}
                            >
                              <Bold className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => removeSummaryRow(row.id)}
                              className="text-slate-400 hover:text-red-500 p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex gap-1.5 items-center">
                            <select
                              value={row.mode}
                              onChange={(e) =>
                                updateSummaryRow(row.id, { mode: e.target.value as CalcMode })
                              }
                              className="px-2 py-1 bg-white border rounded text-[11px]"
                            >
                              <option value="fixed">Fixed ($)</option>
                              <option value="percent">Percent (%)</option>
                              <option value="formula">Formula (=)</option>
                            </select>

                            {row.mode === "formula" ? (
                              <input
                                type="text"
                                value={row.formula}
                                onChange={(e) =>
                                  updateSummaryRow(row.id, { formula: e.target.value })
                                }
                                className={`flex-1 px-2 py-1 bg-white border rounded font-mono text-[11px] ${
                                  evalRes?.error ? "border-red-500 bg-red-50" : ""
                                }`}
                              />
                            ) : (
                              <input
                                type="number"
                                step="any"
                                value={row.value}
                                onChange={(e) =>
                                  updateSummaryRow(row.id, { value: Number(e.target.value) })
                                }
                                className="flex-1 px-2 py-1 bg-white border rounded text-xs"
                              />
                            )}

                            <span className="font-semibold text-slate-700 min-w-[68px] text-right">
                              {evalRes?.error ? "ERR" : formatMoney(evalRes?.amount ?? 0)}
                            </span>
                          </div>

                          <label className="flex items-center gap-1.5 text-[11px] text-slate-500 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={row.applyBeforeTax}
                              onChange={(e) =>
                                updateSummaryRow(row.id, { applyBeforeTax: e.target.checked })
                              }
                              className="accent-slate-900"
                            />
                            Apply before tax (uncheck for post-tax payments/deposits)
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            {activeTab === "vault" && (
              <section className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setData(DEFAULT_DATA);
                      notify("Reset to TSW default");
                    }}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 border rounded-lg text-xs font-medium"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset TSW Demo
                  </button>
                  <button
                    onClick={exportJSON}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 border rounded-lg text-xs font-medium"
                  >
                    <Download className="w-3.5 h-3.5" /> Export .JSON
                  </button>
                  <label className="col-span-2 flex items-center justify-center gap-1.5 py-2 px-3 border rounded-lg text-xs font-medium cursor-pointer hover:bg-slate-50">
                    <Upload className="w-3.5 h-3.5" /> Import .JSON Backup
                    <input type="file" accept=".json" onChange={importJSON} className="hidden" />
                  </label>
                </div>

                <div className="border-t pt-4 space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Saved Snapshots ({savedVault.length})
                  </h3>
                  {savedVault.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">
                      Click <b>Save</b> at the top to snapshot invoices here.
                    </p>
                  ) : (
                    savedVault.map((inv, idx) => (
                      <div
                        key={inv.id}
                        className="p-3 border rounded-lg flex items-center justify-between hover:bg-slate-50"
                      >
                        <div>
                          <p className="text-xs font-bold">Snapshot #{savedVault.length - idx}</p>
                          <p
                            className="text-[11px] text-slate-500"
                            dangerouslySetInnerHTML={{ __html: inv.clientName }}
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setData(migrateInvoiceData(inv));
                              notify("Loaded snapshot");
                            }}
                            className="text-xs px-2.5 py-1 bg-slate-900 text-white rounded"
                          >
                            Load
                          </button>
                          <button
                            onClick={() => {
                              const filtered = savedVault.filter((v) => v.id !== inv.id);
                              setSavedVault(filtered);
                              localStorage.setItem(
                                "invoice_studio_vault_tsw_v3",
                                JSON.stringify(filtered)
                              );
                            }}
                            className="text-slate-400 hover:text-red-500 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}
          </div>
        </aside>
      )}

      {/* FLOATING BAR IN CLEAN PREVIEW MODE */}
      {previewMode && (
        <div className="no-print fixed top-4 right-4 md:right-6 z-50 flex items-center gap-2 bg-slate-900/95 text-white px-4 py-2.5 rounded-full shadow-2xl border border-slate-700">
          <span className="hidden sm:inline text-xs text-slate-300 pr-2">Clean Final Preview</span>
          <button
            onClick={() => setPreviewMode(false)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-full text-xs font-medium"
          >
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
          <button
            onClick={openExportModal}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 rounded-full text-xs font-semibold"
          >
            <Printer className="w-3.5 h-3.5" /> Export PDF
          </button>
        </div>
      )}

      {/* RIGHT CANVAS: FULL-SHEET DRAG & DROP + IPHONE/IPAD AUTO-SCALE */}
      <main
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingCanvas(true);
        }}
        onDragLeave={() => setIsDraggingCanvas(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingCanvas(false);
          const f = e.dataTransfer.files?.[0];
          if (f && f.type.startsWith("image/")) {
            if (!data.logo) processLogoFile(f);
            else addFreeImageFile(f);
          }
        }}
        className={`flex-1 p-3 md:p-10 flex flex-col items-center overflow-x-hidden overflow-y-auto transition-colors ${
          isDraggingCanvas ? "bg-blue-100/80" : ""
        }`}
      >
        <div className="w-full flex justify-center origin-top scale-[0.45] sm:scale-[0.78] md:scale-100 print:transform-none">
          <CanvaInvoiceSheet
            data={data}
            displayGrid={displayGrid}
            rawSubtotal={rawSubtotal}
            computedRows={computedRows}
            taxAmount={taxAmount}
            totalWithTax={totalWithTax}
            balanceDue={balanceDue}
            formatMoney={formatMoney}
            selectedBlock={previewMode ? null : selectedBlock}
            onSelectBlock={setSelectedBlock}
            selectedElementId={previewMode ? null : selectedElementId}
            onSelectElementId={setSelectedElementId}
            updateField={updateField}
            updateCell={updateCell}
            addColumn={addColumn}
            removeColumn={removeColumn}
            updateColumnLabel={updateColumnLabel}
            moveItem={moveItem}
            removeItem={removeItem}
            addItem={addItem}
            updateSummaryRow={updateSummaryRow}
            removeSummaryRow={removeSummaryRow}
            updateFreeElement={updateFreeElement}
            deleteFreeElement={deleteFreeElement}
            duplicateFreeElement={duplicateFreeElement}
          />
        </div>
      </main>

      {/* EXPORT PDF NAMING MODAL */}
      {exportModalOpen && (
        <div
          onClick={() => setExportModalOpen(false)}
          className="no-print fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Name Your Invoice PDF
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose a smart preset or type a custom filename before saving
                </p>
              </div>
              <button
                onClick={() => setExportModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                File Name
              </label>
              <div className="flex items-center border-2 border-slate-900 rounded-xl px-3 py-2.5 bg-slate-50 focus-within:bg-white transition">
                <input
                  autoFocus
                  type="text"
                  value={exportFileName}
                  onChange={(e) => setExportFileName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") confirmExportPDF();
                  }}
                  placeholder="Enter invoice filename..."
                  className="flex-1 text-sm font-semibold text-slate-900 bg-transparent outline-none"
                />
                <span className="text-xs font-mono font-bold text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded">
                  .pdf
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Quick Presets
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(() => {
                  const strip = (s: string) =>
                    s.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
                  const po = strip(data.poNumber || data.metaFields?.[0]?.value || "INV-001");
                  const client = strip(data.clientName || "Client");
                  const today = new Date().toISOString().split("T")[0];
                  const presets = [
                    `${po} - ${client}`,
                    `${client} - ${today}`,
                    `TSW Invoice - ${po}`,
                  ];
                  return presets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setExportFileName(preset)}
                      className={`text-[11px] px-2.5 py-1 rounded-full border transition ${
                        exportFileName === preset
                          ? "bg-slate-900 text-white border-slate-900 font-semibold"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {preset}
                    </button>
                  ));
                })()}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmExportPDF}
                className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" /> Export PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
