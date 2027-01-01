"use client";

import React, { useState, useEffect, useRef } from "react";
import { Trash2, Copy, Move, FunctionSquare, GripHorizontal } from "lucide-react";
import { InvoiceData, CanvasElement } from "@/lib/invoice-engine";
import { UniversalSpreadsheetTable } from "./SpreadsheetTable";

function getCanvasScale(el: HTMLElement | null): number {
  const sheet = el?.closest("#invoice-sheet") as HTMLElement | null;
  if (!sheet || !sheet.offsetWidth) return 1;
  const rect = sheet.getBoundingClientRect();
  return rect.width / sheet.offsetWidth || 1;
}

/* ========================================================================= */
/* 1. MOVABLE CONTAINER WRAPPER (Totals Box, Payment Box, etc.)              */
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
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    onSelect();

    const scale = getCanvasScale(target);
    const startX = e.clientX;
    const startY = e.clientY;
    const initX = pos.x;
    const initY = pos.y;

    const onPointerMove = (ev: PointerEvent) => {
      onMove(containerKey, {
        x: Math.round(initX + (ev.clientX - startX) / scale),
        y: Math.round(initY + (ev.clientY - startY) / scale),
      });
    };

    const onPointerUp = (ev: PointerEvent) => {
      try {
        target.releasePointerCapture(ev.pointerId);
      } catch {}
      target.removeEventListener("pointermove", onPointerMove);
      target.removeEventListener("pointerup", onPointerUp);
    };

    target.addEventListener("pointermove", onPointerMove);
    target.addEventListener("pointerup", onPointerUp);
  };

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      style={{
        transform:
          pos.x !== 0 || pos.y !== 0 ? `translate(${pos.x}px, ${pos.y}px)` : undefined,
        marginBottom: pos.y > 0 ? `${pos.y}px` : undefined,
        position: "relative",
        zIndex: selected ? 35 : "auto",
      }}
      className={`group/box relative transition-shadow rounded-md ${
        selected ? "ring-2 ring-blue-600 bg-blue-50/10" : "hover:ring-1 hover:ring-blue-300"
      } ${className}`}
    >
      <button
        type="button"
        onPointerDown={startDrag}
        title="Drag entire box anywhere"
        className={`no-print touch-none select-none cursor-grab active:cursor-grabbing -top-7 right-0 absolute bg-blue-600 text-white rounded-full px-3 py-1 shadow-md flex items-center gap-1.5 text-[11px] font-bold transition-opacity z-40 ${
          selected ? "opacity-100" : "opacity-0 group-hover/box:opacity-100"
        }`}
      >
        <Move className="w-3.5 h-3.5" /> Move Box
      </button>
      {children}
    </div>
  );
}

/* ========================================================================= */
/* 2. GOOGLE SHEETS / EXCEL LIVE FORMULA + RICH-TEXT + FONT-STYLABLE CELL    */
/* ========================================================================= */
export function SpreadsheetCell({
  blockKey,
  data,
  onSelectBlock,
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
  blockKey?: string;
  data?: InvoiceData;
  onSelectBlock?: (key: string) => void;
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
  const cellRef = useRef<HTMLDivElement>(null);

  const isFormula = rawValue.trim().startsWith("=");
  const isError = displayValue === "#ERR";
  const override = blockKey && data?.textStyles?.[blockKey] ? data.textStyles[blockKey] : {};

  const formattedDisplay =
    typeof displayValue === "number"
      ? isCurrency
        ? formatMoney(displayValue)
        : String(displayValue)
      : String(displayValue ?? "");

  useEffect(() => {
    if (!cellRef.current) return;
    if (editing) {
      if (cellRef.current.innerHTML !== rawValue) {
        cellRef.current.innerHTML = rawValue;
      }
      cellRef.current.focus();
    } else {
      if (cellRef.current.innerHTML !== formattedDisplay) {
        cellRef.current.innerHTML = formattedDisplay;
      }
    }
  }, [editing, rawValue, formattedDisplay]);

  const commit = () => {
    if (!cellRef.current) return;
    const textContent = (cellRef.current.textContent || "").trim();
    const nextVal = textContent.startsWith("=") ? textContent : cellRef.current.innerHTML;
    setEditing(false);
    if (nextVal !== rawValue) {
      onCommit(nextVal);
    }
  };

  const mergedStyle: React.CSSProperties = {
    ...style,
    ...(override.fontFamily ? { fontFamily: override.fontFamily } : {}),
    ...(override.fontSize ? { fontSize: `${override.fontSize}px` } : {}),
    ...(override.color ? { color: override.color } : {}),
  };

  return (
    <div
      className="relative w-full group/cell"
      onClick={(e) => {
        e.stopPropagation();
        if (blockKey && onSelectBlock) onSelectBlock(blockKey);
        if (!editing) setEditing(true);
      }}
      title={`${coord}: ${rawValue.replace(/<[^>]*>/g, "") || "Empty"} (Click to edit text, font, or =formula)`}
    >
      {editing && (
        <div className="no-print -top-6 left-0 absolute bg-slate-900 text-white text-[10px] font-mono px-2 py-0.5 rounded shadow z-50 flex items-center gap-1 pointer-events-none">
          <FunctionSquare className="w-3 h-3 text-emerald-400" />
          <span>{coord}</span>
        </div>
      )}

      {!editing && isFormula && (
        <span
          className="no-print absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-emerald-500 rounded-full opacity-75 pointer-events-none"
          title={`Formula: ${rawValue}`}
        />
      )}

      <div
        ref={cellRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder="—"
        onFocus={() => {
          if (blockKey && onSelectBlock) onSelectBlock(blockKey);
          setEditing(true);
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            cellRef.current?.blur();
          } else if (e.key === "Escape") {
            if (cellRef.current) cellRef.current.innerHTML = rawValue;
            setEditing(false);
          }
        }}
        style={mergedStyle}
        className={`outline-none min-h-[22px] rounded px-1 -mx-1 transition-colors empty:before:content-[attr(data-placeholder)] empty:before:opacity-25 empty:before:italic ${
          editing
            ? "ring-2 ring-blue-500 bg-blue-50/60 text-slate-900 cursor-text"
            : "cursor-text hover:bg-blue-50/70 hover:ring-1 hover:ring-blue-400"
        } ${
          align === "right"
            ? "text-right"
            : align === "center"
            ? "text-center"
            : "text-left"
        } ${isError ? "text-red-600 font-bold bg-red-50" : ""} ${className}`}
      />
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
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    onSelectBlock(blockKey);

    const scale = getCanvasScale(target);
    const startX = e.clientX;
    const startY = e.clientY;
    const initX = offset.x;
    const initY = offset.y;

    const onMove = (ev: PointerEvent) => {
      onMoveBlock(blockKey, {
        x: Math.round(initX + (ev.clientX - startX) / scale),
        y: Math.round(initY + (ev.clientY - startY) / scale),
      });
    };

    const onUp = (ev: PointerEvent) => {
      try {
        target.releasePointerCapture(ev.pointerId);
      } catch {}
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
    };

    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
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
          className={`no-print touch-none select-none cursor-grab active:cursor-grabbing -top-6 -left-1 absolute bg-blue-600 text-white rounded-full px-2 py-0.5 shadow-md flex items-center gap-1 text-[10px] font-bold transition-opacity z-40 ${
            isSelected ? "opacity-100" : "opacity-0 group-hover/txt:opacity-100"
          }`}
        >
          <Move className="w-3 h-3" />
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
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    onSelect();

    const scale = getCanvasScale(target);
    const startX = e.clientX;
    const startY = e.clientY;
    const initX = offset.x;
    const initY = offset.y;

    const onPointerMove = (ev: PointerEvent) => {
      onMove({
        x: Math.round(initX + (ev.clientX - startX) / scale),
        y: Math.round(initY + (ev.clientY - startY) / scale),
      });
    };

    const onPointerUp = (ev: PointerEvent) => {
      try {
        target.releasePointerCapture(ev.pointerId);
      } catch {}
      target.removeEventListener("pointermove", onPointerMove);
      target.removeEventListener("pointerup", onPointerUp);
    };

    target.addEventListener("pointermove", onPointerMove);
    target.addEventListener("pointerup", onPointerUp);
  };

  const startResize = (e: React.PointerEvent, corner: "nw" | "ne" | "sw" | "se") => {
    e.preventDefault();
    e.stopPropagation();
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);

    const scale = getCanvasScale(target);
    const startX = e.clientX;
    const startY = e.clientY;
    const initW = width;
    const initH = height;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / scale;
      const dy = (ev.clientY - startY) / scale;
      const newW = corner.includes("e") ? Math.max(32, initW + dx) : Math.max(32, initW - dx);
      const newH = corner.includes("s") ? Math.max(24, initH + dy) : Math.max(24, initH - dy);
      onResize(Math.round(newW), Math.round(newH));
    };

    const onUp = (ev: PointerEvent) => {
      try {
        target.releasePointerCapture(ev.pointerId);
      } catch {}
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
    };

    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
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
        selected ? "ring-2 ring-blue-600" : "hover:ring-1 hover:ring-blue-400/70"
      }`}
    >
      <img src={src} alt="Logo" className="w-full h-full object-contain pointer-events-none" />
      {(["nw", "ne", "sw", "se"] as const).map((corner) => {
        const pos =
          corner === "nw"
            ? "-top-3 -left-3 cursor-nwse-resize"
            : corner === "ne"
            ? "-top-3 -right-3 cursor-nesw-resize"
            : corner === "sw"
            ? "-bottom-3 -left-3 cursor-nesw-resize"
            : "-bottom-3 -right-3 cursor-nwse-resize";
        return (
          <div
            key={corner}
            onPointerDown={(e) => startResize(e, corner)}
            className={`no-print touch-none absolute w-6 h-6 md:w-4 md:h-4 bg-white border-2 border-blue-600 rounded-full shadow-md transition-opacity ${pos} ${
              selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          />
        );
      })}
      {selected && (
        <div className="no-print -top-7 left-0 absolute bg-blue-600 text-white text-[10px] font-mono px-2 py-0.5 rounded-full shadow whitespace-nowrap">
          {width} × {height}px
        </div>
      )}
    </div>
  );
}

/* ========================================================================= */
/* 5. CANVA-GRADE FREE ELEMENT (Zoom-Aware 1:1 Touch Drag & 4-Corner Resize) */
/* ========================================================================= */
export function FreeCanvasElement({
  el,
  selected,
  onSelect,
  onChange,
  onDelete,
  onDuplicate,
  data,
  onSelectBlock,
  accentColor = "#0c3b75",
  formatMoney = (n: number) => `$${n.toFixed(2)}`,
}: {
  el: CanvasElement;
  selected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<CanvasElement>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  data?: InvoiceData;
  onSelectBlock?: (key: string) => void;
  accentColor?: string;
  formatMoney?: (n: number) => string;
}) {
  const [editingText, setEditingText] = useState(false);

  const startDrag = (e: React.PointerEvent) => {
    if (editingText) return;
    e.preventDefault();
    e.stopPropagation();
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    onSelect();

    const scale = getCanvasScale(target);
    const startX = e.clientX;
    const startY = e.clientY;
    const initX = el.x;
    const initY = el.y;

    const onMove = (ev: PointerEvent) => {
      onChange({
        x: Math.max(0, Math.round(initX + (ev.clientX - startX) / scale)),
        y: Math.max(0, Math.round(initY + (ev.clientY - startY) / scale)),
      });
    };

    const onUp = (ev: PointerEvent) => {
      try {
        target.releasePointerCapture(ev.pointerId);
      } catch {}
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
    };

    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
  };

  const startResize = (e: React.PointerEvent, corner: "nw" | "ne" | "sw" | "se") => {
    e.preventDefault();
    e.stopPropagation();
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);

    const scale = getCanvasScale(target);
    const startX = e.clientX;
    const startY = e.clientY;
    const initW = el.width;
    const initH = el.height;
    const initX = el.x;
    const initY = el.y;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / scale;
      const dy = (ev.clientY - startY) / scale;
      const newW = corner.includes("e") ? Math.max(60, initW + dx) : Math.max(60, initW - dx);
      const newH = corner.includes("s") ? Math.max(24, initH + dy) : Math.max(24, initH - dy);
      const newX = corner.includes("w") ? initX + (initW - newW) : initX;
      const newY = corner.includes("n") ? initY + (initH - newH) : initY;
      onChange({
        x: Math.max(0, Math.round(newX)),
        y: Math.max(0, Math.round(newY)),
        width: Math.round(newW),
        height: Math.round(newH),
      });
    };

    const onUp = (ev: PointerEvent) => {
      try {
        target.releasePointerCapture(ev.pointerId);
      } catch {}
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
    };

    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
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
      } ${selected ? "ring-2 ring-blue-600" : "hover:ring-1 hover:ring-blue-400/80"}`}
    >
      {selected && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="no-print -top-10 left-0 absolute bg-slate-900 text-white rounded-full shadow-xl px-3 py-1.5 flex items-center gap-3 text-xs whitespace-nowrap z-50 border border-slate-700"
        >
          <button
            type="button"
            onPointerDown={startDrag}
            className="touch-none select-none cursor-grab active:cursor-grabbing flex items-center gap-1.5 text-emerald-400 font-bold"
          >
            <GripHorizontal className="w-4 h-4" /> Drag
          </button>
          {(el.type === "text" || el.type === "badge") && (
            <button
              type="button"
              onClick={() => setEditingText(!editingText)}
              className="text-blue-300 font-semibold underline"
            >
              {editingText ? "Done" : "Edit"}
            </button>
          )}
          <button type="button" onClick={onDuplicate} className="hover:text-blue-300" title="Duplicate">
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={onDelete} className="hover:text-red-400" title="Delete">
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
          <UniversalSpreadsheetTable
            data={data}
            onSelectBlock={onSelectBlock}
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
            ? "-top-3 -left-3 cursor-nwse-resize"
            : corner === "ne"
            ? "-top-3 -right-3 cursor-nesw-resize"
            : corner === "sw"
            ? "-bottom-3 -left-3 cursor-nesw-resize"
            : "-bottom-3 -right-3 cursor-nwse-resize";
        return (
          <div
            key={corner}
            onPointerDown={(e) => startResize(e, corner)}
            className={`no-print touch-none absolute w-6 h-6 md:w-4 md:h-4 bg-white border-2 border-blue-600 rounded-full shadow-md transition-opacity ${pos} ${
              selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          />
        );
      })}
    </div>
  );
}
