"use client";

import React from "react";
import { Plus, Trash2, ArrowUp, ArrowDown, X, PaintBucket } from "lucide-react";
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
    <div className="w-full" onClick={(e) => e.stopPropagation()}>
      <table className="w-full border-collapse text-xs">
        {table.showHeader !== false && (
          <thead>
            <tr>
              {table.columns.map((col, cIdx) => {
                const colLetter = colIndexToLetter(cIdx);
                const hdrKey = `col-${col.id}`;
                const hdrStyle = data?.textStyles?.[hdrKey] || {};
                return (
                  <th
                    key={col.id}
                    onClick={() => onSelectBlock?.(hdrKey)}
                    style={{
                      width: col.width,
                      backgroundColor: headerStyle === "solid" ? accentColor : undefined,
                      borderColor: headerStyle === "underline" ? accentColor : undefined,
                      color: hdrStyle.color || (headerStyle === "solid" ? "#ffffff" : accentColor),
                      ...(hdrStyle.fontFamily ? { fontFamily: hdrStyle.fontFamily } : {}),
                      ...(hdrStyle.fontSize ? { fontSize: `${hdrStyle.fontSize}px` } : {}),
                    }}
                    className={`group/col relative ${padClass} font-bold ${
                      headerStyle === "underline" ? "border-b-2" : ""
                    } ${table.bordered !== false ? "border border-slate-400" : ""} ${
                      col.align === "right"
                        ? "text-right"
                        : col.align === "center"
                        ? "text-center"
                        : "text-left"
                    }`}
                  >
                    <div className="no-print opacity-0 group-hover/col:opacity-100 absolute -top-5 left-0 right-0 flex items-center justify-between px-1 bg-slate-900 text-white rounded text-[9px] font-mono z-40">
                      <span className="text-emerald-400">Col {colLetter}</span>
                      <div className="flex items-center gap-1">
                        {!col.isRowIndex && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleColumnCurrency(col.id);
                            }}
                            title="Toggle currency formatting ($)"
                            className={`px-1 rounded ${
                              col.isCurrency ? "bg-emerald-600 text-white" : "text-slate-300"
                            }`}
                          >
                            $
                          </button>
                        )}
                        {table.columns.length > 1 && !col.isRowIndex && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeColumn(col.id);
                            }}
                            title={`Delete column ${colLetter}`}
                            className="text-red-400 hover:text-red-200"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div
                      contentEditable
                      suppressContentEditableWarning
                      onFocus={() => onSelectBlock?.(hdrKey)}
                      onBlur={(e) =>
                        updateColumnLabel(col.id, e.currentTarget.innerHTML || col.label)
                      }
                      dangerouslySetInnerHTML={{ __html: col.label }}
                      className="outline-none"
                    />
                  </th>
                );
              })}
              <th className="no-print w-12 bg-transparent pl-1 text-left align-middle">
                <button
                  type="button"
                  onClick={addColumn}
                  title="Add column"
                  className="text-[10px] font-bold text-slate-500 hover:text-blue-600 border border-dashed border-slate-300 hover:border-blue-400 bg-white rounded px-1.5 py-0.5 flex items-center gap-0.5 whitespace-nowrap"
                >
                  <Plus className="w-3 h-3" /> Col
                </button>
              </th>
            </tr>
          </thead>
        )}

        <tbody>
          {table.rows.map((row, rIdx) => {
            const isAccentRow = row.highlight === "accent";
            return (
              <tr
                key={row.id}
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
                        onSelectBlock={onSelectBlock}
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

                <td className="no-print bg-transparent text-slate-600 pl-1 text-right align-middle whitespace-nowrap">
                  <div className="opacity-0 group-hover/row:opacity-100 inline-flex items-center gap-1 bg-white text-slate-600 border border-slate-200 rounded px-1 py-0.5 shadow-2xs">
                    {allowRowHighlight && (
                      <button
                        type="button"
                        onClick={() => toggleRowHighlight(row.id)}
                        title="Toggle accent row highlight"
                        className="hover:text-blue-600"
                      >
                        <PaintBucket className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => moveRow(rIdx, -1)}
                      title="Move row up"
                      className="hover:text-slate-900"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveRow(rIdx, 1)}
                      title="Move row down"
                      className="hover:text-slate-900"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    {table.rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        title="Delete row"
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="no-print pt-1 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={addRow}
          className="text-[11px] text-slate-400 hover:text-slate-800 flex items-center gap-1"
        >
          <Plus className="w-3 h-3" /> Add row
        </button>
        {table.showHeader === false && (
          <button
            type="button"
            onClick={addColumn}
            className="text-[11px] text-slate-400 hover:text-slate-800 flex items-center gap-1"
          >
            <Plus className="w-3 h-3" /> Add column
          </button>
        )}
      </div>
    </div>
  );
}
