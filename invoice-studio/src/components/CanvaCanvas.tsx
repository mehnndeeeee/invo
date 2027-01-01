"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Copy,
} from "lucide-react";
import {
  InvoiceData,
  SectionId,
  LineItem,
  SummaryRow,
  CanvasElement,
  DEFAULT_LABELS,
} from "@/lib/invoice-engine";

/* ========================================================================= */
/* 1. RICH EDITABLE TEXT WITH PER-BLOCK FONT, SIZE & SELECTION INSPECTOR     */
/* ========================================================================= */
export function StyledEditable({
  blockKey,
  html,
  onChange,
  data,
  selectedBlock,
  onSelectBlock,
  className = "",
  style,
  darkBg = false,
  placeholder = "Click to edit...",
}: {
  blockKey: string;
  html: string;
  onChange: (val: string) => void;
  data: InvoiceData;
  selectedBlock: string | null;
  onSelectBlock: (key: string) => void;
  className?: string;
  style?: React.CSSProperties;
  darkBg?: boolean;
  placeholder?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (ref.current && !focused && ref.current.innerHTML !== html) {
      ref.current.innerHTML = html;
    }
  }, [html, focused]);

  const override = data.textStyles?.[blockKey] || {};
  const isSelected = selectedBlock === blockKey;

  const mergedStyle: React.CSSProperties = {
    ...style,
    ...(override.fontFamily ? { fontFamily: override.fontFamily } : {}),
    ...(override.fontSize ? { fontSize: `${override.fontSize}px` } : {}),
    ...(override.color ? { color: override.color } : {}),
    ...(override.letterSpacing !== undefined
      ? { letterSpacing: `${override.letterSpacing / 100}em` }
      : {}),
  };

  return (
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      onClick={(e) => {
        e.stopPropagation();
        onSelectBlock(blockKey);
      }}
      onFocus={() => {
        setFocused(true);
        onSelectBlock(blockKey);
      }}
      onBlur={(e) => {
        setFocused(false);
        onChange(e.currentTarget.innerHTML);
      }}
      style={mergedStyle}
      className={`outline-none rounded px-1 -mx-1 transition-all empty:before:content-[attr(data-placeholder)] empty:before:opacity-40 empty:before:italic ${
        isSelected
          ? darkBg
            ? "ring-2 ring-white bg-white/15"
            : "ring-2 ring-blue-500 bg-blue-50/40"
          : darkBg
          ? "hover:bg-white/15"
          : "hover:bg-blue-50/60"
      } ${className}`}
    />
  );
}

/* ========================================================================= */
/* 2. INLINE NUMBER EDITOR                                                   */
/* ========================================================================= */
export function EditableNumber({
  value,
  onChange,
  formatDisplay,
  className = "",
}: {
  value: number;
  onChange: (val: number) => void;
  formatDisplay: (val: number) => string;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <input
        autoFocus
        type="number"
        step="any"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        onBlur={() => setEditing(false)}
        onKeyDown={(e) => {
          if (e.key === "Enter") setEditing(false);
        }}
        className={`w-24 text-right bg-blue-50 outline-none ring-2 ring-blue-500 rounded px-1 font-inherit text-inherit ${className}`}
      />
    );
  }

  return (
    <span
      onClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
      title="Click to edit number"
      className={`cursor-text rounded px-1 -mx-1 hover:bg-blue-50 hover:ring-1 hover:ring-blue-400 transition-colors inline-block ${className}`}
    >
      {formatDisplay(value)}
    </span>
  );
}

/* ========================================================================= */
/* 3. CANVA 4-CORNER BOUNDING-BOX IMAGE RESIZER (For Logo & Inline Images)   */
/* ========================================================================= */
function ResizableLogoBox({
  src,
  width,
  height,
  onResize,
  selected,
  onSelect,
}: {
  src: string;
  width: number;
  height: number;
  onResize: (w: number, h: number) => void;
  selected: boolean;
  onSelect: () => void;
}) {
  const startResize = (
    e: React.MouseEvent,
    corner: "nw" | "ne" | "sw" | "se"
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const initW = width;
    const initH = height;

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const newW =
        corner.includes("e") ? Math.max(32, initW + dx) : Math.max(32, initW - dx);
      const newH =
        corner.includes("s") ? Math.max(24, initH + dy) : Math.max(24, initH - dy);
      onResize(Math.round(newW), Math.round(newH));
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      style={{ width: `${width}px`, height: `${height}px` }}
      className={`relative group select-none inline-block ${
        selected ? "ring-2 ring-blue-500" : "hover:ring-1 hover:ring-blue-400/70"
      }`}
    >
      <img
        src={src}
        alt="Logo"
        className="w-full h-full object-contain pointer-events-none"
      />
      {/* 4 Canva Corner Handles (hidden on print) */}
      {(["nw", "ne", "sw", "se"] as const).map((corner) => {
        const pos =
          corner === "nw"
            ? "-top-1.5 -left-1.5 cursor-nwse-resize"
            : corner === "ne"
            ? "-top-1.5 -right-1.5 cursor-nesw-resize"
            : corner === "sw"
            ? "-bottom-1.5 -left-1.5 cursor-nesw-resize"
            : "-bottom-1.5 -right-1.5 cursor-nwse-resize";
        return (
          <div
            key={corner}
            onMouseDown={(e) => startResize(e, corner)}
            className={`no-print absolute w-3 h-3 bg-white border-2 border-blue-600 rounded-full shadow-sm transition-opacity ${pos} ${
              selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          />
        );
      })}
      {selected && (
        <div className="no-print -top-6 left-0 absolute bg-blue-600 text-white text-[10px] font-mono px-1.5 py-0.5 rounded shadow whitespace-nowrap">
          {width} × {height}px
        </div>
      )}
    </div>
  );
}

/* ========================================================================= */
/* 4. FREE-FORM DRAGGABLE & 4-CORNER RESIZABLE CANVAS ELEMENT (Canva Layer)  */
/* ========================================================================= */
function FreeCanvasElement({
  el,
  selected,
  onSelect,
  onChange,
  onDelete,
  onDuplicate,
}: {
  el: CanvasElement;
  selected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<CanvasElement>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
}) {
  const [editingText, setEditingText] = useState(false);

  const startDrag = (e: React.MouseEvent) => {
    if (editingText) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect();
    const startX = e.clientX;
    const startY = e.clientY;
    const initX = el.x;
    const initY = el.y;

    const onMove = (ev: MouseEvent) => {
      onChange({
        x: Math.max(0, Math.round(initX + (ev.clientX - startX))),
        y: Math.max(0, Math.round(initY + (ev.clientY - startY))),
      });
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const startResize = (
    e: React.MouseEvent,
    corner: "nw" | "ne" | "sw" | "se"
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const initW = el.width;
    const initH = el.height;
    const initX = el.x;
    const initY = el.y;

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const newW = corner.includes("e")
        ? Math.max(40, initW + dx)
        : Math.max(40, initW - dx);
      const newH = corner.includes("s")
        ? Math.max(20, initH + dy)
        : Math.max(20, initH - dy);
      const newX = corner.includes("w") ? initX + (initW - newW) : initX;
      const newY = corner.includes("n") ? initY + (initH - newH) : initY;
      onChange({
        x: Math.max(0, Math.round(newX)),
        y: Math.max(0, Math.round(newY)),
        width: Math.round(newW),
        height: Math.round(newH),
      });
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  return (
    <div
      onMouseDown={startDrag}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (el.type === "text" || el.type === "badge") setEditingText(true);
      }}
      style={{
        position: "absolute",
        left: `${el.x}px`,
        top: `${el.y}px`,
        width: `${el.width}px`,
        height: el.type === "text" ? "auto" : `${el.height}px`,
        minHeight: `${el.height}px`,
        fontFamily: el.fontFamily,
        fontSize: `${el.fontSize}px`,
        color: el.color,
        backgroundColor: el.bgColor || "transparent",
        borderRadius: `${el.borderRadius || 0}px`,
        opacity: el.opacity ?? 1,
        zIndex: selected ? 40 : 25,
      }}
      className={`group select-none ${
        editingText ? "cursor-text" : "cursor-move"
      } ${
        selected
          ? "ring-2 ring-blue-500"
          : "hover:ring-1 hover:ring-blue-400/80"
      }`}
    >
      {/* Floating Quick Action Pill when selected */}
      {selected && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="no-print -top-8 left-0 absolute bg-slate-900 text-white rounded-md shadow-lg px-2 py-1 flex items-center gap-2 text-[10px] whitespace-nowrap"
        >
          <span className="font-mono text-slate-300">
            {el.width}×{el.height}
          </span>
          <button
            onClick={onDuplicate}
            className="hover:text-blue-300 flex items-center gap-0.5"
            title="Duplicate"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            onClick={onDelete}
            className="hover:text-red-400 flex items-center gap-0.5"
            title="Delete"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Element Content */}
      {el.type === "image" && (
        <img
          src={el.content}
          alt="Added Element"
          className="w-full h-full object-contain pointer-events-none"
        />
      )}

      {(el.type === "text" || el.type === "badge") && (
        <div
          contentEditable={editingText}
          suppressContentEditableWarning
          onBlur={(e) => {
            setEditingText(false);
            onChange({ content: e.currentTarget.innerHTML });
          }}
          dangerouslySetInnerHTML={{ __html: el.content }}
          className={`w-full h-full outline-none px-2 py-1 ${
            el.type === "badge"
              ? "flex items-center justify-center font-bold tracking-wider uppercase"
              : ""
          }`}
        />
      )}

      {el.type === "divider" && (
        <div
          className="w-full h-full"
          style={{ backgroundColor: el.color }}
        />
      )}

      {/* 4-Corner Bounding Box Handles */}
      {(["nw", "ne", "sw", "se"] as const).map((corner) => {
        const pos =
          corner === "nw"
            ? "-top-1.5 -left-1.5 cursor-nwse-resize"
            : corner === "ne"
            ? "-top-1.5 -right-1.5 cursor-nesw-resize"
            : corner === "sw"
            ? "-bottom-1.5 -left-1.5 cursor-nesw-resize"
            : "-bottom-1.5 -right-1.5 cursor-nwse-resize";
        return (
          <div
            key={corner}
            onMouseDown={(e) => startResize(e, corner)}
            className={`no-print absolute w-3 h-3 bg-white border-2 border-blue-600 rounded-full shadow transition-opacity ${pos} ${
              selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          />
        );
      })}
    </div>
  );
}

/* ========================================================================= */
/* 5. MAIN INTERACTIVE CANVA SHEET                                           */
/* ========================================================================= */
interface CanvaCanvasProps {
  data: InvoiceData;
  rawSubtotal: number;
  computedRows: Record<string, { amount: number; error: boolean }>;
  taxAmount: number;
  totalWithTax: number;
  balanceDue: number;
  formatMoney: (n: number) => string;
  selectedBlock: string | null;
  onSelectBlock: (id: string | null) => void;
  selectedElementId: string | null;
  onSelectElementId: (id: string | null) => void;
  updateField: <K extends keyof InvoiceData>(field: K, value: InvoiceData[K]) => void;
  updateItem: (id: string, field: keyof LineItem, val: string | number | boolean) => void;
  moveItem: (index: number, dir: -1 | 1) => void;
  removeItem: (id: string) => void;
  addItem: () => void;
  updateSummaryRow: (id: string, patch: Partial<SummaryRow>) => void;
  removeSummaryRow: (id: string) => void;
  updateFreeElement: (id: string, patch: Partial<CanvasElement>) => void;
  deleteFreeElement: (id: string) => void;
  duplicateFreeElement: (el: CanvasElement) => void;
}

export function CanvaInvoiceSheet({
  data,
  rawSubtotal,
  computedRows,
  taxAmount,
  totalWithTax,
  balanceDue,
  formatMoney,
  selectedBlock,
  onSelectBlock,
  selectedElementId,
  onSelectElementId,
  updateField,
  updateItem,
  moveItem,
  removeItem,
  addItem,
  updateSummaryRow,
  removeSummaryRow,
  updateFreeElement,
  deleteFreeElement,
  duplicateFreeElement,
}: CanvaCanvasProps) {
  const labels = { ...DEFAULT_LABELS, ...(data.labels || {}) };
  const updateLabel = (key: string, val: string) => {
    updateField("labels", { ...labels, [key]: val });
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const next = index + dir;
    if (next < 0 || next >= data.sectionOrder.length) return;
    const copy = [...data.sectionOrder];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    updateField("sectionOrder", copy);
  };

  const updateMeta = (id: string, key: "label" | "value", val: string) => {
    updateField(
      "metaFields",
      data.metaFields.map((m) => (m.id === id ? { ...m, [key]: val } : m))
    );
  };

  const moveMeta = (index: number, dir: -1 | 1) => {
    const next = index + dir;
    if (next < 0 || next >= data.metaFields.length) return;
    const copy = [...data.metaFields];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    updateField("metaFields", copy);
  };

  const removeMeta = (id: string) => {
    updateField(
      "metaFields",
      data.metaFields.filter((m) => m.id !== id)
    );
  };

  const addMeta = () => {
    updateField("metaFields", [
      ...data.metaFields,
      { id: crypto.randomUUID(), label: "Reference", value: "REF-01" },
    ]);
  };

  const renderSection = (sectionId: SectionId, index: number) => {
    const isClassic = data.template === "classic";
    const isSwiss = data.template === "swiss";
    const isCorporate = data.template === "corporate";

    return (
      <div
        key={sectionId}
        className="relative group/sec rounded-md transition-all hover:ring-1 hover:ring-slate-300/80"
      >
        {/* Floating Section Reorder Controls (Up / Down) */}
        <div className="no-print opacity-0 group-hover/sec:opacity-100 transition-opacity absolute -left-9 top-2 flex flex-col gap-1 bg-white border border-slate-200 rounded-md shadow-sm p-0.5 z-30">
          <button
            onClick={() => moveSection(index, -1)}
            disabled={index === 0}
            title="Move Section Up"
            className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-25"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <GripVertical className="w-3.5 h-3.5 text-slate-300 mx-auto" />
          <button
            onClick={() => moveSection(index, 1)}
            disabled={index === data.sectionOrder.length - 1}
            title="Move Section Down"
            className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-25"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* =============================================================== */}
        {/* SECTION 1: HEADER (Brand Logo + Company Info + Document Title)  */}
        {/* =============================================================== */}
        {sectionId === "header" && (
          <div
            className={`flex justify-between items-start gap-6 pb-7 ${
              isClassic
                ? "p-8 -mx-4 rounded-lg text-white"
                : "border-b-2"
            }`}
            style={{
              backgroundColor: isClassic ? data.accentColor : undefined,
              borderColor: isClassic ? undefined : data.accentColor,
            }}
          >
            <div className="space-y-2 max-w-[60%]">
              {data.logo && (
                <div className="mb-2">
                  <ResizableLogoBox
                    src={data.logo}
                    width={data.logoWidth || 120}
                    height={data.logoHeight || 54}
                    onResize={(w, h) => {
                      updateField("logoWidth", w);
                      updateField("logoHeight", h);
                    }}
                    selected={selectedBlock === "logo"}
                    onSelect={() => {
                      onSelectElementId(null);
                      onSelectBlock("logo");
                    }}
                  />
                </div>
              )}

              <StyledEditable
                blockKey="companyName"
                html={data.companyName}
                onChange={(v) => updateField("companyName", v)}
                data={data}
                selectedBlock={selectedBlock}
                onSelectBlock={(k) => {
                  onSelectElementId(null);
                  onSelectBlock(k);
                }}
                darkBg={isClassic}
                className="font-bold tracking-tight"
                style={{
                  fontSize: "21px",
                  color: isClassic ? "#ffffff" : data.accentColor,
                }}
              />

              <StyledEditable
                blockKey="companyTagline"
                html={data.companyTagline}
                onChange={(v) => updateField("companyTagline", v)}
                data={data}
                selectedBlock={selectedBlock}
                onSelectBlock={(k) => {
                  onSelectElementId(null);
                  onSelectBlock(k);
                }}
                darkBg={isClassic}
                className="opacity-75"
                style={{ fontSize: "11px" }}
              />

              <StyledEditable
                blockKey="companyAddress"
                html={data.companyAddress}
                onChange={(v) => updateField("companyAddress", v)}
                data={data}
                selectedBlock={selectedBlock}
                onSelectBlock={(k) => {
                  onSelectElementId(null);
                  onSelectBlock(k);
                }}
                darkBg={isClassic}
                className="opacity-75 leading-relaxed pt-0.5"
                style={{ fontSize: "11px" }}
              />

              <div className="flex flex-wrap gap-3 opacity-75" style={{ fontSize: "11px" }}>
                <StyledEditable
                  blockKey="companyEmail"
                  html={data.companyEmail}
                  onChange={(v) => updateField("companyEmail", v)}
                  data={data}
                  selectedBlock={selectedBlock}
                  onSelectBlock={(k) => {
                    onSelectElementId(null);
                    onSelectBlock(k);
                  }}
                  darkBg={isClassic}
                />
                <span>•</span>
                <StyledEditable
                  blockKey="companyPhone"
                  html={data.companyPhone}
                  onChange={(v) => updateField("companyPhone", v)}
                  data={data}
                  selectedBlock={selectedBlock}
                  onSelectBlock={(k) => {
                    onSelectElementId(null);
                    onSelectBlock(k);
                  }}
                  darkBg={isClassic}
                />
                <span>•</span>
                <StyledEditable
                  blockKey="companyWebsite"
                  html={data.companyWebsite}
                  onChange={(v) => updateField("companyWebsite", v)}
                  data={data}
                  selectedBlock={selectedBlock}
                  onSelectBlock={(k) => {
                    onSelectElementId(null);
                    onSelectBlock(k);
                  }}
                  darkBg={isClassic}
                />
              </div>
            </div>

            <div className="text-right space-y-2">
              <StyledEditable
                blockKey="docTitle"
                html={labels.docTitle}
                onChange={(v) => updateLabel("docTitle", v)}
                data={data}
                selectedBlock={selectedBlock}
                onSelectBlock={(k) => {
                  onSelectElementId(null);
                  onSelectBlock(k);
                }}
                darkBg={isClassic}
                className="font-extrabold uppercase"
                style={{
                  fontSize: "34px",
                  color: isClassic ? "#ffffff" : data.accentColor,
                }}
              />
              {data.hstNumber && (
                <div className="opacity-75" style={{ fontSize: "11px" }}>
                  <span>{data.hstLabel} / BN: </span>
                  <StyledEditable
                    blockKey="hstNumber"
                    html={data.hstNumber}
                    onChange={(v) => updateField("hstNumber", v)}
                    data={data}
                    selectedBlock={selectedBlock}
                    onSelectBlock={(k) => {
                      onSelectElementId(null);
                      onSelectBlock(k);
                    }}
                    darkBg={isClassic}
                    className="inline-block font-semibold"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* SECTION 2: CLIENT & REORDERABLE METADATA GRID                   */}
        {/* =============================================================== */}
        {sectionId === "meta_client" && (
          <div className="grid grid-cols-12 gap-6 bg-slate-50/90 border border-slate-200/80 rounded-xl p-5">
            {/* Billed To */}
            <div className="col-span-6 space-y-1">
              <StyledEditable
                blockKey="billToTitle"
                html={labels.billToTitle}
                onChange={(v) => updateLabel("billToTitle", v)}
                data={data}
                selectedBlock={selectedBlock}
                onSelectBlock={(k) => {
                  onSelectElementId(null);
                  onSelectBlock(k);
                }}
                className="font-bold uppercase tracking-wider opacity-50"
                style={{ fontSize: "10px" }}
              />
              <StyledEditable
                blockKey="clientName"
                html={data.clientName}
                onChange={(v) => updateField("clientName", v)}
                data={data}
                selectedBlock={selectedBlock}
                onSelectBlock={(k) => {
                  onSelectElementId(null);
                  onSelectBlock(k);
                }}
                className="font-bold text-slate-900"
                style={{ fontSize: "15px" }}
              />
              <StyledEditable
                blockKey="clientAddress"
                html={data.clientAddress}
                onChange={(v) => updateField("clientAddress", v)}
                data={data}
                selectedBlock={selectedBlock}
                onSelectBlock={(k) => {
                  onSelectElementId(null);
                  onSelectBlock(k);
                }}
                className="text-slate-600 leading-relaxed"
                style={{ fontSize: "12px" }}
              />
            </div>

            {/* Reorderable Invoice Metadata Grid */}
            <div className="col-span-6 grid grid-cols-2 gap-x-4 gap-y-2.5 content-start">
              {data.metaFields.map((m, idx) => (
                <div
                  key={m.id}
                  className="group/meta relative rounded p-1 -m-1 hover:bg-white transition"
                >
                  <div className="no-print opacity-0 group-hover/meta:opacity-100 absolute -top-3 right-0 flex gap-0.5 bg-white border rounded shadow-2xs px-1">
                    <button
                      onClick={() => moveMeta(idx, -1)}
                      className="text-slate-400 hover:text-slate-800"
                    >
                      <ArrowUp className="w-2.5 h-2.5" />
                    </button>
                    <button
                      onClick={() => moveMeta(idx, 1)}
                      className="text-slate-400 hover:text-slate-800"
                    >
                      <ArrowDown className="w-2.5 h-2.5" />
                    </button>
                    <button
                      onClick={() => removeMeta(m.id)}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                  <StyledEditable
                    blockKey={`meta-lbl-${m.id}`}
                    html={m.label}
                    onChange={(v) => updateMeta(m.id, "label", v)}
                    data={data}
                    selectedBlock={selectedBlock}
                    onSelectBlock={(k) => {
                      onSelectElementId(null);
                      onSelectBlock(k);
                    }}
                    className="font-bold uppercase tracking-wider text-slate-400"
                    style={{ fontSize: "10px" }}
                  />
                  <StyledEditable
                    blockKey={`meta-val-${m.id}`}
                    html={m.value}
                    onChange={(v) => updateMeta(m.id, "value", v)}
                    data={data}
                    selectedBlock={selectedBlock}
                    onSelectBlock={(k) => {
                      onSelectElementId(null);
                      onSelectBlock(k);
                    }}
                    className="font-semibold text-slate-800"
                    style={{ fontSize: "12px" }}
                  />
                </div>
              ))}
              <button
                onClick={addMeta}
                className="no-print text-[11px] text-blue-600 hover:underline flex items-center gap-1 self-end"
              >
                <Plus className="w-3 h-3" /> Add field
              </button>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* SECTION 3: CLEAN EXECUTIVE LINE ITEMS TABLE                     */}
        {/* =============================================================== */}
        {sectionId === "items_table" && (
          <div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className={isCorporate ? "text-white" : "border-b-2"}
                  style={{
                    backgroundColor: isCorporate ? data.accentColor : undefined,
                    borderColor: data.accentColor,
                    color: isCorporate ? "#ffffff" : data.accentColor,
                  }}
                >
                  <th className="py-2.5 px-3 w-10 text-center font-bold text-[11px]">
                    <StyledEditable
                      blockKey="colSr"
                      html={labels.colSr}
                      onChange={(v) => updateLabel("colSr", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={(k) => {
                        onSelectElementId(null);
                        onSelectBlock(k);
                      }}
                      darkBg={isCorporate}
                    />
                  </th>
                  <th className="py-2.5 px-3 font-bold text-[11px] tracking-wider">
                    <StyledEditable
                      blockKey="colDesc"
                      html={labels.colDesc}
                      onChange={(v) => updateLabel("colDesc", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={(k) => {
                        onSelectElementId(null);
                        onSelectBlock(k);
                      }}
                      darkBg={isCorporate}
                    />
                  </th>
                  <th className="py-2.5 px-3 text-right w-20 font-bold text-[11px] tracking-wider">
                    <StyledEditable
                      blockKey="colQty"
                      html={labels.colQty}
                      onChange={(v) => updateLabel("colQty", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={(k) => {
                        onSelectElementId(null);
                        onSelectBlock(k);
                      }}
                      darkBg={isCorporate}
                    />
                  </th>
                  <th className="py-2.5 px-3 text-right w-28 font-bold text-[11px] tracking-wider">
                    <StyledEditable
                      blockKey="colRate"
                      html={labels.colRate}
                      onChange={(v) => updateLabel("colRate", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={(k) => {
                        onSelectElementId(null);
                        onSelectBlock(k);
                      }}
                      darkBg={isCorporate}
                    />
                  </th>
                  <th className="py-2.5 px-3 text-right w-32 font-bold text-[11px] tracking-wider">
                    <StyledEditable
                      blockKey="colTotal"
                      html={labels.colTotal}
                      onChange={(v) => updateLabel("colTotal", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={(k) => {
                        onSelectElementId(null);
                        onSelectBlock(k);
                      }}
                      darkBg={isCorporate}
                    />
                  </th>
                  <th className="no-print w-14 bg-white"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {data.items.map((item, idx) => (
                  <tr
                    key={item.id}
                    className={`group/row ${
                      isCorporate && idx % 2 === 1 ? "bg-slate-50/70" : ""
                    }`}
                  >
                    <td className="py-3 px-3 text-center text-slate-400 font-semibold text-xs">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-3 text-slate-800">
                      <StyledEditable
                        blockKey={`item-desc-${item.id}`}
                        html={item.description}
                        onChange={(v) => updateItem(item.id, "description", v)}
                        data={data}
                        selectedBlock={selectedBlock}
                        onSelectBlock={(k) => {
                          onSelectElementId(null);
                          onSelectBlock(k);
                        }}
                      />
                      {!item.taxable && (
                        <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                          (Tax Exempt)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600">
                      <EditableNumber
                        value={item.qty}
                        onChange={(v) => updateItem(item.id, "qty", v)}
                        formatDisplay={(n) => String(n)}
                      />
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600">
                      <EditableNumber
                        value={item.rate}
                        onChange={(v) => updateItem(item.id, "rate", v)}
                        formatDisplay={formatMoney}
                      />
                    </td>
                    <td
                      className="py-3 px-3 text-right font-semibold"
                      style={{ color: isSwiss ? data.accentColor : "#0f172a" }}
                    >
                      {formatMoney(item.qty * item.rate)}
                    </td>
                    <td className="no-print py-3 px-1 text-right">
                      <div className="opacity-0 group-hover/row:opacity-100 flex items-center justify-end gap-1 transition">
                        <button
                          onClick={() => moveItem(idx, -1)}
                          className="text-slate-400 hover:text-slate-700"
                          title="Move row up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => moveItem(idx, 1)}
                          className="text-slate-400 hover:text-slate-700"
                          title="Move row down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-slate-400 hover:text-red-500"
                          title="Delete row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="no-print pt-2">
              <button
                onClick={addItem}
                className="text-xs text-slate-400 hover:text-slate-800 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add line item
              </button>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* SECTION 4: TOTALS CARD + PAYMENT TERMS & NOTES                  */}
        {/* =============================================================== */}
        {sectionId === "totals_terms" && (
          <div
            className={`grid grid-cols-12 gap-8 pt-4 items-start ${
              isSwiss ? "bg-[#ebe9e4] p-7 -mx-4 rounded-xl" : ""
            }`}
          >
            {/* Left Column: Payment Instructions & Notes */}
            <div className="col-span-6 space-y-4">
              <div className="space-y-1">
                <StyledEditable
                  blockKey="paymentHeading"
                  html={labels.paymentHeading}
                  onChange={(v) => updateLabel("paymentHeading", v)}
                  data={data}
                  selectedBlock={selectedBlock}
                  onSelectBlock={(k) => {
                    onSelectElementId(null);
                    onSelectBlock(k);
                  }}
                  className="font-bold uppercase tracking-wider"
                  style={{ fontSize: "11px", color: data.accentColor }}
                />
                <StyledEditable
                  blockKey="paymentDetails"
                  html={data.paymentDetails}
                  onChange={(v) => updateField("paymentDetails", v)}
                  data={data}
                  selectedBlock={selectedBlock}
                  onSelectBlock={(k) => {
                    onSelectElementId(null);
                    onSelectBlock(k);
                  }}
                  className="text-slate-600 leading-relaxed"
                  style={{ fontSize: "11.5px" }}
                />
              </div>

              <div className="space-y-1">
                <StyledEditable
                  blockKey="notesHeading"
                  html={labels.notesHeading}
                  onChange={(v) => updateLabel("notesHeading", v)}
                  data={data}
                  selectedBlock={selectedBlock}
                  onSelectBlock={(k) => {
                    onSelectElementId(null);
                    onSelectBlock(k);
                  }}
                  className="font-bold uppercase tracking-wider"
                  style={{ fontSize: "11px", color: data.accentColor }}
                />
                <StyledEditable
                  blockKey="notes"
                  html={data.notes}
                  onChange={(v) => updateField("notes", v)}
                  data={data}
                  selectedBlock={selectedBlock}
                  onSelectBlock={(k) => {
                    onSelectElementId(null);
                    onSelectBlock(k);
                  }}
                  className="text-slate-600 leading-relaxed"
                  style={{ fontSize: "11.5px" }}
                />
              </div>
            </div>

            {/* Right Column: Clean Structured Totals Card */}
            <div className="col-span-6 bg-slate-50/90 border border-slate-200/90 rounded-xl p-5 space-y-2.5">
              <div className="flex justify-between text-slate-600">
                <StyledEditable
                  blockKey="subtotalLabel"
                  html={labels.subtotalLabel}
                  onChange={(v) => updateLabel("subtotalLabel", v)}
                  data={data}
                  selectedBlock={selectedBlock}
                  onSelectBlock={(k) => {
                    onSelectElementId(null);
                    onSelectBlock(k);
                  }}
                />
                <span className="font-medium text-slate-800">{formatMoney(rawSubtotal)}</span>
              </div>

              {/* Pre-tax adjustments */}
              {data.summaryRows
                .filter((r) => r.applyBeforeTax)
                .map((row) => (
                  <div
                    key={row.id}
                    className={`group flex justify-between items-center text-slate-600 ${
                      row.bold ? "font-bold text-slate-900" : ""
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => removeSummaryRow(row.id)}
                        className="no-print opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <span
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) =>
                          updateSummaryRow(row.id, {
                            label: e.currentTarget.textContent || row.label,
                          })
                        }
                        className="outline-none hover:bg-blue-50 px-1 -mx-1 rounded"
                      >
                        {row.label}
                      </span>
                    </div>
                    <span>{formatMoney(computedRows[row.id]?.amount ?? 0)}</span>
                  </div>
                ))}

              {/* Primary Tax */}
              {data.hstEnabled && (
                <div className="flex justify-between text-slate-600">
                  <span>
                    {data.hstLabel} ({data.hstRate}%)
                  </span>
                  <span>{formatMoney(taxAmount)}</span>
                </div>
              )}

              {/* Total with Tax */}
              <div className="flex justify-between font-bold text-slate-900 pt-2 border-t border-slate-200">
                <StyledEditable
                  blockKey="grandTotalLabel"
                  html={labels.grandTotalLabel}
                  onChange={(v) => updateLabel("grandTotalLabel", v)}
                  data={data}
                  selectedBlock={selectedBlock}
                  onSelectBlock={(k) => {
                    onSelectElementId(null);
                    onSelectBlock(k);
                  }}
                />
                <span>{formatMoney(totalWithTax)}</span>
              </div>

              {/* Post-tax adjustments (Advance Paid, Deposits, etc.) */}
              {data.summaryRows
                .filter((r) => !r.applyBeforeTax)
                .map((row) => (
                  <div
                    key={row.id}
                    className={`group flex justify-between items-center text-slate-600 ${
                      row.bold ? "font-bold text-slate-900" : ""
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => removeSummaryRow(row.id)}
                        className="no-print opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <span
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) =>
                          updateSummaryRow(row.id, {
                            label: e.currentTarget.textContent || row.label,
                          })
                        }
                        className="outline-none hover:bg-blue-50 px-1 -mx-1 rounded"
                      >
                        {row.label}
                      </span>
                    </div>
                    <span className="text-emerald-700 font-semibold">
                      {formatMoney(computedRows[row.id]?.amount ?? 0)}
                    </span>
                  </div>
                ))}

              {/* Final Highlighted Balance Due Bar */}
              <div
                className="flex justify-between items-center text-white rounded-lg px-3.5 py-2.5 mt-2 font-extrabold"
                style={{ backgroundColor: data.accentColor, fontSize: "15px" }}
              >
                <StyledEditable
                  blockKey="balanceDueLabel"
                  html={labels.balanceDueLabel}
                  onChange={(v) => updateLabel("balanceDueLabel", v)}
                  data={data}
                  selectedBlock={selectedBlock}
                  onSelectBlock={(k) => {
                    onSelectElementId(null);
                    onSelectBlock(k);
                  }}
                  darkBg
                />
                <span>
                  {formatMoney(balanceDue)} {data.currency}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      id="invoice-sheet"
      onClick={() => {
        onSelectBlock(null);
        onSelectElementId(null);
      }}
      style={{
        fontFamily: data.globalFont,
        fontSize: `${data.baseFontSize}px`,
      }}
      className="relative w-full max-w-[816px] min-h-[1056px] bg-white shadow-2xl rounded-xs p-12 flex flex-col justify-between space-y-6"
    >
      {/* Top Accent Bar for Executive / Corporate */}
      {(data.template === "executive" || data.template === "corporate") && (
        <div
          className="absolute top-0 left-0 right-0 h-2.5"
          style={{ backgroundColor: data.accentColor }}
        />
      )}

      {/* Reorderable Document Sections */}
      <div className="space-y-7 flex-1 flex flex-col justify-between">
        {data.sectionOrder.map((secId, idx) => renderSection(secId, idx))}
      </div>

      {/* Canva-Style Free-Form Draggable & 4-Corner Resizable Elements Layer */}
      {data.freeElements.map((el) => (
        <FreeCanvasElement
          key={el.id}
          el={el}
          selected={selectedElementId === el.id}
          onSelect={() => {
            onSelectBlock(null);
            onSelectElementId(el.id);
          }}
          onChange={(patch) => updateFreeElement(el.id, patch)}
          onDelete={() => deleteFreeElement(el.id)}
          onDuplicate={() => duplicateFreeElement(el)}
        />
      ))}
    </div>
  );
}
