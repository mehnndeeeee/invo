"use client";

import React, { useState, useEffect, useRef } from "react";
import { Trash2, Copy, Move, FunctionSquare, GripHorizontal } from "lucide-react";
import { InvoiceData, CanvasElement } from "@/lib/invoice-engine";
import { UniversalSpreadsheetTable } from "./SpreadsheetTable";

/* ========================================================================= */
/* 1. MOVABLE CONTAINER WRAPPER (For Totals Box, Payment Box, etc.)          */
/* ========================================================================= */
export function MovableContainer({
  containerKey,
  offsets,
  onMove,
  selected,
  onSelect,
  children,
  className = "",
}: {
  containerKey: string;
  offsets?: Record<string, { x: number; y: number }>;
  onMove: (key: string, pos: { x: number; y: number }) => void;
  selected: boolean;
  onSelect: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const pos = offsets?.[containerKey] || { x: 0, y: 0 };

  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onSelect();
    const startX = e.clientX;
    const startY = e.clientY;
    const initX = pos.x;
    const initY = pos.y;

    const onPointerMove = (ev: PointerEvent) => {
      onMove(containerKey, {
        x: Math.round(initX + (ev.clientX - startX)),
        y: Math.round(initY + (ev.clientY - startY)),
      });
    };

    const onPointerUp = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  return (
    <div
      style={{
        transform:
          pos.x !== 0 || pos.y !== 0 ? `translate(${pos.x}px, ${pos.y}px)` : undefined,
        marginBottom: pos.y > 0 ? `${pos.y}px` : undefined,
        position: "relative",
        zIndex: selected ? 35 : "auto",
      }}
      className={`group/box relative transition-shadow ${
        selected ? "ring-2 ring-blue-500/80 rounded-md" : ""
      } ${className}`}
    >
      <button
        type="button"
        onPointerDown={startDrag}
        title="Drag entire container anywhere"
        className={`no-print touch-none cursor-grab active:cursor-grabbing -top-5 right-0 absolute bg-slate-900 text-white rounded px-2 py-0.5 shadow flex items-center gap-1 text-[10px] font-semibold transition-opacity z-40 ${
          selected ? "opacity-100" : "opacity-0 group-hover/box:opacity-100"
        }`}
      >
        <Move className="w-2.5 h-2.5" /> Move Box
      </button>
      {children}
    </div>
  );
}

/* ========================================================================= */
/* 2. GOOGLE SHEETS / EXCEL LIVE FORMULA CELL                                */
/* ========================================================================= */
export function SpreadsheetCell({
  coord,
  rawValue,
  displayValue,
  align = "left",
  isCurrency = false,
  formatMoney,
  onCommit,
  className = "",
  style,
}: {
  coord: string;
  rawValue: string;
  displayValue: string | number;
  align?: "left" | "center" | "right";
  isCurrency?: boolean;
  formatMoney: (n: number) => string;
  onCommit: (nextRaw: string) => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(rawValue);

  useEffect(() => {
    if (!editing) setDraft(rawValue);
  }, [rawValue, editing]);

  const commit = () => {
    setEditing(false);
    if (draft !== rawValue) {
      onCommit(draft);
    }
  };

  const isFormula = rawValue.trim().startsWith("=");
  const isError = displayValue === "#ERR";

  if (editing) {
    return (
      <div className="relative w-full" onClick={(e) => e.stopPropagation()}>
        <div className="no-print -top-5 left-0 absolute bg-slate-900 text-white text-[9px] font-mono px-1.5 py-0.5 rounded shadow z-50 flex items-center gap-1">
          <FunctionSquare className="w-2.5 h-2.5 text-emerald-400" />
          <span>{coord}</span>
        </div>
        <input
          autoFocus
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            } else if (e.key === "Escape") {
              setDraft(rawValue);
              setEditing(false);
            }
          }}
          placeholder="Value or =C1*D1"
          className={`w-full bg-blue-50 text-slate-900 outline-none ring-2 ring-blue-500 rounded px-1.5 py-0.5 font-mono text-xs ${
            align === "right"
              ? "text-right"
              : align === "center"
              ? "text-center"
              : "text-left"
          }`}
        />
      </div>
    );
  }

  let rendered: React.ReactNode = displayValue;
  if (typeof displayValue === "number") {
    rendered = isCurrency ? formatMoney(displayValue) : String(displayValue);
  } else if (typeof displayValue === "string" && displayValue.includes("<")) {
    rendered = <span dangerouslySetInnerHTML={{ __html: displayValue }} />;
  }

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
      title={`${coord}: ${rawValue || "Empty"} (Tap to edit or enter =formula)`}
      style={style}
      className={`cursor-text min-h-[20px] rounded px-1 -mx-1 hover:bg-blue-50/70 hover:ring-1 hover:ring-blue-400 transition-colors relative group/cell ${
        align === "right"
          ? "text-right"
          : align === "center"
          ? "text-center"
          : "text-left"
      } ${isError ? "text-red-600 font-bold bg-red-50" : ""} ${className}`}
    >
      {isFormula && (
        <span
          className="no-print absolute top-0 right-0 w-1.5 h-1.5 bg-emerald-500 rounded-full opacity-70"
          title={`Formula: ${rawValue}`}
        />
      )}
      {rendered || <span className="opacity-25 italic text-[11px]">—</span>}
    </div>
  );
}

/* ========================================================================= */
/* 3. UNIVERSAL MOVABLE + RICH EDITABLE TEXT                                 */
/* ========================================================================= */
export function StyledEditable({
  blockKey,
  html,
  onChange,
  data,
  selectedBlock,
  onSelectBlock,
  onMoveBlock,
  className = "",
  style,
  darkBg = false,
  placeholder = "Tap to edit...",
  movable = true,
}: {
  blockKey: string;
  html: string;
  onChange: (val: string) => void;
  data: InvoiceData;
  selectedBlock: string | null;
  onSelectBlock: (key: string) => void;
  onMoveBlock?: (key: string, pos: { x: number; y: number }) => void;
  className?: string;
  style?: React.CSSProperties;
  darkBg?: boolean;
  placeholder?: string;
  movable?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (ref.current && !focused && ref.current.innerHTML !== html) {
      ref.current.innerHTML = html;
    }
  }, [html, focused]);

  const override = data.textStyles?.[blockKey] || {};
  const offset = data.blockOffsets?.[blockKey] || { x: 0, y: 0 };
  const isSelected = selectedBlock === blockKey;

  const startDrag = (e: React.PointerEvent) => {
    if (!movable || !onMoveBlock) return;
    e.preventDefault();
    e.stopPropagation();
    onSelectBlock(blockKey);
    const startX = e.clientX;
    const startY = e.clientY;
    const initX = offset.x;
    const initY = offset.y;

    const onMove = (ev: PointerEvent) => {
      onMoveBlock(blockKey, {
        x: Math.round(initX + (ev.clientX - startX)),
        y: Math.round(initY + (ev.clientY - startY)),
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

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
      style={{
        transform:
          offset.x !== 0 || offset.y !== 0
            ? `translate(${offset.x}px, ${offset.y}px)`
            : undefined,
        position: "relative",
        zIndex: isSelected ? 35 : "auto",
      }}
      className="group/txt relative inline-block max-w-full"
    >
      {movable && onMoveBlock && (
        <button
          type="button"
          onPointerDown={startDrag}
          title="Drag to move anywhere"
          className={`no-print touch-none cursor-grab active:cursor-grabbing -top-4 -left-1 absolute bg-slate-900 text-white rounded px-1 py-0.5 shadow flex items-center gap-0.5 text-[9px] transition-opacity z-40 ${
            isSelected ? "opacity-100" : "opacity-0 group-hover/txt:opacity-100"
          }`}
        >
          <Move className="w-2.5 h-2.5" />
        </button>
      )}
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
    </div>
  );
}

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
      title="Tap to edit number"
      className={`cursor-text rounded px-1 -mx-1 hover:bg-blue-50 hover:ring-1 hover:ring-blue-400 transition-colors inline-block ${className}`}
    >
      {formatDisplay(value)}
    </span>
  );
}

/* ========================================================================= */
/* 4. MOVABLE + 4-CORNER TOUCH RESIZABLE LOGO BOX                            */
/* ========================================================================= */
export function ResizableLogoBox({
  src,
  width,
  height,
  offset,
  onMove,
  onResize,
  selected,
  onSelect,
}: {
  src: string;
  width: number;
  height: number;
  offset: { x: number; y: number };
  onMove: (pos: { x: number; y: number }) => void;
  onResize: (w: number, h: number) => void;
  selected: boolean;
  onSelect: () => void;
}) {
  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onSelect();
    const startX = e.clientX;
    const startY = e.clientY;
    const initX = offset.x;
    const initY = offset.y;

    const onPointerMove = (ev: PointerEvent) => {
      onMove({
        x: Math.round(initX + (ev.clientX - startX)),
        y: Math.round(initY + (ev.clientY - startY)),
      });
    };

    const onPointerUp = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  const startResize = (e: React.PointerEvent, corner: "nw" | "ne" | "sw" | "se") => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const initW = width;
    const initH = height;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const newW = corner.includes("e") ? Math.max(32, initW + dx) : Math.max(32, initW - dx);
      const newH = corner.includes("s") ? Math.max(24, initH + dy) : Math.max(24, initH - dy);
      onResize(Math.round(newW), Math.round(newH));
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      onPointerDown={startDrag}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        transform: `translate(${offset.x}px, ${offset.y}px)`,
        position: "relative",
        zIndex: selected ? 35 : 20,
      }}
      className={`group select-none inline-block touch-none cursor-move ${
        selected ? "ring-2 ring-blue-500" : "hover:ring-1 hover:ring-blue-400/70"
      }`}
    >
      <img src={src} alt="Logo" className="w-full h-full object-contain pointer-events-none" />
      {(["nw", "ne", "sw", "se"] as const).map((corner) => {
        const pos =
          corner === "nw"
            ? "-top-2.5 -left-2.5 cursor-nwse-resize"
            : corner === "ne"
            ? "-top-2.5 -right-2.5 cursor-nesw-resize"
            : corner === "sw"
            ? "-bottom-2.5 -left-2.5 cursor-nesw-resize"
            : "-bottom-2.5 -right-2.5 cursor-nwse-resize";
        return (
          <div
            key={corner}
            onPointerDown={(e) => startResize(e, corner)}
            className={`no-print touch-none absolute w-5 h-5 md:w-3.5 md:h-3.5 bg-white border-2 border-blue-600 rounded-full shadow-sm transition-opacity ${pos} ${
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
/* 5. FREE-FORM DRAGGABLE & 4-CORNER TOUCH RESIZABLE ELEMENT (Incl. Tables)  */
/* ========================================================================= */
export function FreeCanvasElement({
  el,
  selected,
  onSelect,
  onChange,
  onDelete,
  onDuplicate,
  accentColor = "#0c3b75",
  formatMoney = (n: number) => `$${n.toFixed(2)}`,
}: {
  el: CanvasElement;
  selected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<CanvasElement>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  accentColor?: string;
  formatMoney?: (n: number) => string;
}) {
  const [editingText, setEditingText] = useState(false);

  const startDrag = (e: React.PointerEvent) => {
    if (editingText) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect();
    const startX = e.clientX;
    const startY = e.clientY;
    const initX = el.x;
    const initY = el.y;

    const onMove = (ev: PointerEvent) => {
      onChange({
        x: Math.max(0, Math.round(initX + (ev.clientX - startX))),
        y: Math.max(0, Math.round(initY + (ev.clientY - startY))),
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startResize = (e: React.PointerEvent, corner: "nw" | "ne" | "sw" | "se") => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const initW = el.width;
    const initH = el.height;
    const initX = el.x;
    const initY = el.y;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const newW = corner.includes("e") ? Math.max(40, initW + dx) : Math.max(40, initW - dx);
      const newH = corner.includes("s") ? Math.max(20, initH + dy) : Math.max(20, initH - dy);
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
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      onPointerDown={el.type === "table" ? undefined : startDrag}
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
        height: el.type === "text" || el.type === "table" ? "auto" : `${el.height}px`,
        minHeight: el.type === "table" ? undefined : `${el.height}px`,
        fontFamily: el.fontFamily,
        fontSize: `${el.fontSize}px`,
        color: el.color,
        backgroundColor: el.bgColor || "transparent",
        borderRadius: `${el.borderRadius || 0}px`,
        opacity: el.opacity ?? 1,
        zIndex: selected ? 45 : 25,
      }}
      className={`group select-none ${
        el.type === "table" ? "" : editingText ? "cursor-text touch-none" : "cursor-move touch-none"
      } ${selected ? "ring-2 ring-blue-500" : "hover:ring-1 hover:ring-blue-400/80"}`}
    >
      {selected && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="no-print -top-9 left-0 absolute bg-slate-900 text-white rounded-md shadow-lg px-2.5 py-1 flex items-center gap-2.5 text-[11px] whitespace-nowrap z-50"
        >
          {el.type === "table" ? (
            <button
              type="button"
              onPointerDown={startDrag}
              className="touch-none cursor-grab active:cursor-grabbing flex items-center gap-1 text-emerald-400 font-bold"
            >
              <GripHorizontal className="w-3.5 h-3.5" /> Drag Table
            </button>
          ) : (
            <span className="font-mono text-slate-300">
              {el.width}×{el.height}
            </span>
          )}
          {(el.type === "text" || el.type === "badge") && (
            <button onClick={() => setEditingText(!editingText)} className="text-blue-300 underline">
              {editingText ? "Done" : "Edit"}
            </button>
          )}
          <button onClick={onDuplicate} className="hover:text-blue-300" title="Duplicate">
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button onClick={onDelete} className="hover:text-red-400" title="Delete">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {el.type === "image" && (
        <img
          src={el.content}
          alt="Canvas Element"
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
        <div className="w-full h-full" style={{ backgroundColor: el.color }} />
      )}

      {el.type === "table" && el.tableData && (
        <div className="w-full">
          <div
            onPointerDown={startDrag}
            title="Drag table anywhere"
            className="no-print touch-none cursor-grab active:cursor-grabbing h-4 bg-slate-800/90 text-white text-[9px] font-semibold px-2 rounded-t flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <span className="flex items-center gap-1">
              <GripHorizontal className="w-3 h-3" /> Drag Table
            </span>
            <span>Click cells for =formulas</span>
          </div>
          <UniversalSpreadsheetTable
            table={el.tableData}
            onChange={(nextTable) => onChange({ tableData: nextTable })}
            accentColor={accentColor}
            formatMoney={formatMoney}
            compact
            allowRowHighlight
          />
        </div>
      )}

      {(["nw", "ne", "sw", "se"] as const).map((corner) => {
        const pos =
          corner === "nw"
            ? "-top-2.5 -left-2.5 cursor-nwse-resize"
            : corner === "ne"
            ? "-top-2.5 -right-2.5 cursor-nesw-resize"
            : corner === "sw"
            ? "-bottom-2.5 -left-2.5 cursor-nesw-resize"
            : "-bottom-2.5 -right-2.5 cursor-nwse-resize";
        return (
          <div
            key={corner}
            onPointerDown={(e) => startResize(e, corner)}
            className={`no-print touch-none absolute w-5 h-5 md:w-3.5 md:h-3.5 bg-white border-2 border-blue-600 rounded-full shadow transition-opacity ${pos} ${
              selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          />
        );
      })}
    </div>
  );
}
