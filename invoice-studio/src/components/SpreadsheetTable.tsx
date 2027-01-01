"use client";

import React, { useState } from "react";
import { Plus, Trash2, ArrowUp, ArrowDown, PaintBucket } from "lucide-react";
import {
  InvoiceData,
  UniversalTableData,
  LineItem,
  colIndexToLetter,
  evaluateSheetGrid,
} from "@/lib/invoice-engine";
import { SpreadsheetCell } from "./CanvaPrimitives";

export function UniversalSpreadsheetTable({
  data,
  onSelectBlock,
  table,
  onChange,
  accentColor,
  formatMoney,
  extraVars = {},
  compact = false,
  headerStyle = "solid",
  allowRowHighlight = false,
}: {
  data?: InvoiceData;
  onSelectBlock?: (key: string) => void;
  table: UniversalTableData;
  onChange: (nextTable: UniversalTableData) => void;
  accentColor: string;
  formatMoney: (n: number) => string;
  extraVars?: Record<string, number>;
  compact?: boolean;
  headerStyle?: "solid" | "underline";
  allowRowHighlight?: boolean;
}) {
  const [activeRowId, setActiveRowId] = useState<string | null>(null);
  const [activeColId, setActiveColId] = useState<string | null>(null);
  const [tableFocused, setTableFocused] = useState(false);

  const { displayGrid } = evaluateSheetGrid(table.columns, table.rows, extraVars);

  const updateColumnLabel = (colId: string, label: string) => {
    onChange({
      ...table,
      columns: table.columns.map((c) => (c.id === colId ? { ...c, label } : c)),
    });
  };

  const toggleColumnCurrency = (colId: string) => {
    onChange({
      ...table,
      columns: table.columns.map((c) =>
        c.id === colId ? { ...c, isCurrency: !c.isCurrency } : c
      ),
    });
  };

  const addColumn = () => {
    const letter = colIndexToLetter(table.columns.length);
    const newColId = `col_${crypto.randomUUID().slice(0, 6)}`;
    onChange({
      ...table,
      columns: [
        ...table.columns,
        { id: newColId, label: `COL ${letter}`, align: "right", isCurrency: false },
      ],
      rows: table.rows.map((r) => ({
        ...r,
        cells: { ...r.cells, [newColId]: "" },
      })),
    });
  };

  const removeColumn = (colId: string) => {
    if (table.columns.length <= 1) return;
    onChange({
      ...table,
      columns: table.columns.filter((c) => c.id !== colId),
      rows: table.rows.map((r) => {
        const nextCells = { ...r.cells };
        delete nextCells[colId];
        return { ...r, cells: nextCells };
      }),
    });
    if (activeColId === colId) setActiveColId(null);
  };

  const updateCell = (rowId: string, colId: string, rawVal: string) => {
    onChange({
      ...table,
      rows: table.rows.map((r) =>
        r.id === rowId ? { ...r, cells: { ...r.cells, [colId]: rawVal } } : r
      ),
    });
  };

  const addRow = () => {
    const rowNum = table.rows.length + 1;
    const cells: Record<string, string> = {};
    table.columns.forEach((col, cIdx) => {
      if (col.isRowIndex) cells[col.id] = String(rowNum);
      else if (cIdx === 0) cells[col.id] = `Row ${rowNum}`;
      else if (
        cIdx === table.columns.length - 1 &&
        table.columns.length >= 4 &&
        table.columns[0]?.isRowIndex
      ) {
        cells[col.id] = `=C${rowNum}*D${rowNum}`;
      } else {
        cells[col.id] = "";
      }
    });

    const newRow: LineItem = {
      id: crypto.randomUUID(),
      cells,
      taxable: true,
    };
    onChange({ ...table, rows: [...table.rows, newRow] });
  };

  const moveRow = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= table.rows.length) return;
    const copy = [...table.rows];
    [copy[idx], copy[next]] = [copy[next], copy[idx]];
    onChange({ ...table, rows: copy });
  };

  const removeRow = (rowId: string) => {
    if (table.rows.length <= 1) return;
    onChange({ ...table, rows: table.rows.filter((r) => r.id !== rowId) });
    if (activeRowId === rowId) setActiveRowId(null);
  };

  const toggleRowHighlight = (rowId: string) => {
    onChange({
      ...table,
      rows: table.rows.map((r) =>
        r.id === rowId
          ? { ...r, highlight: r.highlight === "accent" ? "none" : "accent" }
          : r
      ),
    });
  };

  const padClass = compact ? "py-1.5 px-2.5" : "py-2 px-3";
  const borderClass =
    table.bordered !== false ? "border border-slate-400" : "border-b border-slate-200";

  return (
    <div
      className="w-full group/tbl relative"
      onClick={(e) => {
        e.stopPropagation();
        setTableFocused(true);
      }}
    >
      {/* DEDICATED TOP COLUMN BAR (Always accessible on touch when table is tapped, or on hover) */}
      <div
        className={`no-print flex items-end gap-0 mb-1 transition-opacity ${
          tableFocused ? "opacity-100" : "opacity-0 group-hover/tbl:opacity-100"
        }`}
      >
        <div className="flex-1 grid" style={{ gridTemplateColumns: `repeat(${table.columns.length}, minmax(0, 1fr))` }}>
          {table.columns.map((col, cIdx) => {
            const colLetter = colIndexToLetter(cIdx);
            const isColActive = activeColId === col.id;
            return (
              <div
                key={`top-col-${col.id}`}
                onClick={() => setActiveColId(col.id)}
                className={`mx-0.5 px-1.5 py-1 rounded-t border text-[10px] font-mono flex items-center justify-between gap-1 cursor-pointer touch-manipulation ${
                  isColActive
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"
                }`}
              >
                <span className="font-bold text-emerald-600">{colLetter}</span>
                <div className="flex items-center gap-1">
                  {!col.isRowIndex && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleColumnCurrency(col.id);
                      }}
                      title="Toggle $ currency format"
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold touch-manipulation ${
                        col.isCurrency
                          ? "bg-emerald-600 text-white"
                          : "bg-white/80 text-slate-600 border border-slate-300"
                      }`}
                    >
                      $
                    </button>
                  )}
                  {table.columns.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeColumn(col.id);
                      }}
                      title={`Delete Column ${colLetter}`}
                      className="p-1 rounded bg-red-600 hover:bg-red-500 text-white touch-manipulation flex items-center justify-center"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            addColumn();
          }}
          title="Add new column"
          className="ml-1 px-2 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold flex items-center gap-0.5 whitespace-nowrap touch-manipulation"
        >
          <Plus className="w-3 h-3" /> Col
        </button>
      </div>

      <table className="w-full border-collapse text-xs">
        {table.showHeader !== false && (
          <thead>
            <tr>
              {table.columns.map((col) => {
                const hdrKey = `col-${col.id}`;
                const hdrStyle = data?.textStyles?.[hdrKey] || {};
                return (
                  <th
                    key={col.id}
                    onClick={() => {
                      setTableFocused(true);
                      setActiveColId(col.id);
                      onSelectBlock?.(hdrKey);
                    }}
                    style={{
                      width: col.width,
                      backgroundColor: headerStyle === "solid" ? accentColor : undefined,
                      borderColor: headerStyle === "underline" ? accentColor : undefined,
                      color: hdrStyle.color || (headerStyle === "solid" ? "#ffffff" : accentColor),
                      ...(hdrStyle.fontFamily ? { fontFamily: hdrStyle.fontFamily } : {}),
                      ...(hdrStyle.fontSize ? { fontSize: `${hdrStyle.fontSize}px` } : {}),
                    }}
                    className={`relative ${padClass} font-bold ${
                      headerStyle === "underline" ? "border-b-2" : ""
                    } ${table.bordered !== false ? "border border-slate-400" : ""} ${
                      col.align === "right"
                        ? "text-right"
                        : col.align === "center"
                        ? "text-center"
                        : "text-left"
                    }`}
                  >
                    <div
                      contentEditable
                      suppressContentEditableWarning
                      onFocus={() => {
                        setTableFocused(true);
                        setActiveColId(col.id);
                        onSelectBlock?.(hdrKey);
                      }}
                      onBlur={(e) =>
                        updateColumnLabel(col.id, e.currentTarget.innerHTML || col.label)
                      }
                      dangerouslySetInnerHTML={{ __html: col.label }}
                      className="outline-none"
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
        )}

        <tbody>
          {table.rows.map((row, rIdx) => {
            const isAccentRow = row.highlight === "accent";
            const isRowActive = activeRowId === row.id;
            return (
              <tr
                key={row.id}
                onClick={() => {
                  setTableFocused(true);
                  setActiveRowId(row.id);
                }}
                className={`group/row ${
                  isAccentRow ? "font-extrabold" : "hover:bg-slate-50/80"
                }`}
              >
                {table.columns.map((col, cIdx) => {
                  const coord = `${colIndexToLetter(cIdx)}${rIdx + 1}`;
                  const rawVal = row.cells?.[col.id] ?? "";
                  const dispVal = displayGrid[row.id]?.[col.id] ?? rawVal;
                  const cellKey = `cell-${row.id}-${col.id}`;

                  if (col.isRowIndex) {
                    return (
                      <td
                        key={col.id}
                        onClick={() => {
                          setActiveRowId(row.id);
                          setActiveColId(col.id);
                        }}
                        className={`${padClass} text-center font-bold ${borderClass}`}
                        style={{
                          backgroundColor: isAccentRow ? accentColor : undefined,
                          color: isAccentRow ? "#ffffff" : accentColor,
                        }}
                      >
                        {rIdx + 1}
                      </td>
                    );
                  }

                  return (
                    <td
                      key={col.id}
                      onClick={() => {
                        setActiveRowId(row.id);
                        setActiveColId(col.id);
                      }}
                      style={{
                        backgroundColor: isAccentRow ? accentColor : undefined,
                        color: isAccentRow
                          ? "#ffffff"
                          : compact && cIdx === 0
                          ? accentColor
                          : undefined,
                      }}
                      className={`${padClass} ${borderClass} ${
                        row.bold || isAccentRow ? "font-bold" : ""
                      }`}
                    >
                      <SpreadsheetCell
                        blockKey={cellKey}
                        data={data}
                        onSelectBlock={(k) => {
                          setTableFocused(true);
                          setActiveRowId(row.id);
                          setActiveColId(col.id);
                          onSelectBlock?.(k);
                        }}
                        coord={coord}
                        rawValue={rawVal}
                        displayValue={dispVal}
                        align={col.align}
                        isCurrency={col.isCurrency}
                        formatMoney={formatMoney}
                        onCommit={(nextRaw) => updateCell(row.id, col.id, nextRaw)}
                      />
                    </td>
                  );
                })}

                <td className="no-print bg-transparent text-slate-600 pl-1.5 text-right align-middle whitespace-nowrap">
                  <div
                    className={`inline-flex items-center gap-1 bg-white text-slate-600 border border-slate-200 rounded-md px-1.5 py-1 shadow-xs transition-opacity ${
                      isRowActive ? "opacity-100" : "opacity-0 group-hover/row:opacity-100"
                    }`}
                  >
                    {allowRowHighlight && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRowHighlight(row.id);
                        }}
                        title="Toggle accent fill"
                        className="p-0.5 hover:text-blue-600 touch-manipulation"
                      >
                        <PaintBucket className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveRow(rIdx, -1);
                      }}
                      title="Move row up"
                      className="p-0.5 hover:text-slate-900 touch-manipulation"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveRow(rIdx, 1);
                      }}
                      title="Move row down"
                      className="p-0.5 hover:text-slate-900 touch-manipulation"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    {table.rows.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeRow(row.id);
                        }}
                        title="Delete row"
                        className="p-0.5 text-red-500 hover:text-red-700 touch-manipulation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="no-print pt-1.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={addRow}
          className="text-xs font-medium text-slate-500 hover:text-slate-900 flex items-center gap-1 py-1 px-1.5 rounded hover:bg-slate-100 touch-manipulation"
        >
          <Plus className="w-3.5 h-3.5" /> Add row
        </button>
      </div>
    </div>
  );
}
