"use client";

import React from "react";
import { Plus, Trash2, ArrowUp, ArrowDown, GripVertical, X } from "lucide-react";
import {
  InvoiceData,
  SectionId,
  LineItem,
  SummaryRow,
  CanvasElement,
  DEFAULT_LABELS,
  colIndexToLetter,
} from "@/lib/invoice-engine";
import {
  StyledEditable,
  EditableNumber,
  ResizableLogoBox,
  FreeCanvasElement,
  SpreadsheetCell,
  MovableContainer,
} from "./CanvaPrimitives";

interface CanvaCanvasProps {
  data: InvoiceData;
  displayGrid: Record<string, Record<string, string | number>>;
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
  updateCell: (itemId: string, colId: string, rawVal: string) => void;
  addColumn: () => void;
  removeColumn: (colId: string) => void;
  updateColumnLabel: (colId: string, label: string) => void;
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
  displayGrid,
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
  updateCell,
  addColumn,
  removeColumn,
  updateColumnLabel,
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

  const selectTextBlock = (key: string) => {
    onSelectElementId(null);
    onSelectBlock(key);
  };

  const moveBlock = (key: string, pos: { x: number; y: number }) => {
    updateField("blockOffsets", { ...(data.blockOffsets || {}), [key]: pos });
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
      { id: crypto.randomUUID(), label: "Ref #", value: "REF-01" },
    ]);
  };

  // =========================================================================
  // SIGNATURE TEMPLATE: "TSW" (Auto-sizing height + Dynamic Excel Grid)
  // =========================================================================
  if (data.template === "tsw") {
    const issueDateVal = data.metaFields?.[2]?.value || data.metaFields?.[0]?.value || "";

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
        className="relative w-full max-w-[816px] bg-white shadow-2xl rounded-xs flex flex-row overflow-visible"
      >
        <div className="w-5 shrink-0" style={{ backgroundColor: data.accentColor }} />

        <div className="flex-1 p-9 flex flex-col space-y-6">
          {/* TOP HEADER */}
          <div className="space-y-3">
            <div className="grid grid-cols-12 gap-4 items-start">
              <div className="col-span-5 space-y-1.5">
                <StyledEditable
                  blockKey="docTitle"
                  html={labels.docTitle}
                  onChange={(v) => updateLabel("docTitle", v)}
                  data={data}
                  selectedBlock={selectedBlock}
                  onSelectBlock={selectTextBlock}
                  onMoveBlock={moveBlock}
                  className="font-black tracking-tight uppercase leading-none"
                  style={{ fontSize: "34px", color: data.accentColor }}
                />

                <div className="space-y-1 pt-2 text-[11.5px]">
                  <div className="flex items-center gap-1.5">
                    <StyledEditable
                      blockKey="poLabel"
                      html={labels.poLabel}
                      onChange={(v) => updateLabel("poLabel", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="font-bold"
                      style={{ color: data.accentColor }}
                    />
                    <StyledEditable
                      blockKey="poNumber"
                      html={data.poNumber || ""}
                      onChange={(v) => updateField("poNumber", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="font-medium text-slate-800"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <StyledEditable
                      blockKey="dateLabel"
                      html={labels.dateLabel}
                      onChange={(v) => updateLabel("dateLabel", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="font-bold"
                      style={{ color: data.accentColor }}
                    />
                    <StyledEditable
                      blockKey="tswDate"
                      html={issueDateVal}
                      onChange={(v) => {
                        if (data.metaFields?.[2]) updateMeta(data.metaFields[2].id, "value", v);
                      }}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="font-medium text-slate-800"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <StyledEditable
                      blockKey="hstTitleLabel"
                      html={labels.hstTitleLabel}
                      onChange={(v) => updateLabel("hstTitleLabel", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="font-bold"
                      style={{ color: data.accentColor }}
                    />
                    <StyledEditable
                      blockKey="hstNumber"
                      html={data.hstNumber}
                      onChange={(v) => updateField("hstNumber", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="font-medium text-slate-800"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    <StyledEditable
                      blockKey="companyFieldLabel"
                      html={labels.companyFieldLabel}
                      onChange={(v) => updateLabel("companyFieldLabel", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="font-bold"
                      style={{ color: data.accentColor }}
                    />
                    <StyledEditable
                      blockKey="clientName"
                      html={data.clientName}
                      onChange={(v) => updateField("clientName", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="font-semibold text-slate-900"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <StyledEditable
                      blockKey="customerFieldLabel"
                      html={labels.customerFieldLabel}
                      onChange={(v) => updateLabel("customerFieldLabel", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="font-bold"
                      style={{ color: data.accentColor }}
                    />
                    <StyledEditable
                      blockKey="clientAddress"
                      html={data.clientAddress}
                      onChange={(v) => updateField("clientAddress", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="text-slate-800"
                    />
                  </div>
                </div>
              </div>

              <div className="col-span-7 flex flex-col items-center text-center pt-1">
                <div className="flex items-center justify-center gap-3.5">
                  {data.logo && (
                    <ResizableLogoBox
                      src={data.logo}
                      width={data.logoWidth || 112}
                      height={data.logoHeight || 54}
                      offset={data.blockOffsets?.logo || { x: 0, y: 0 }}
                      onMove={(pos) => moveBlock("logo", pos)}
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
                  )}

                  <div className="text-left">
                    <StyledEditable
                      blockKey="companyName"
                      html={data.companyName}
                      onChange={(v) => updateField("companyName", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="font-extrabold tracking-tight leading-tight"
                      style={{ fontSize: "21px", color: data.accentColor }}
                    />
                    <StyledEditable
                      blockKey="companyTagline"
                      html={data.companyTagline}
                      onChange={(v) => updateField("companyTagline", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="text-slate-700 leading-snug mt-0.5"
                      style={{ fontSize: "9.5px" }}
                    />
                  </div>
                </div>

                <div className="mt-2.5 text-[11px] space-y-0.5">
                  <div className="flex items-center justify-center gap-1">
                    <StyledEditable
                      blockKey="emailFieldLabel"
                      html={labels.emailFieldLabel}
                      onChange={(v) => updateLabel("emailFieldLabel", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="font-bold"
                      style={{ color: data.accentColor }}
                    />
                    <StyledEditable
                      blockKey="companyEmail"
                      html={data.companyEmail}
                      onChange={(v) => updateField("companyEmail", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="text-slate-800"
                    />
                  </div>
                  <div className="flex items-center justify-center gap-1">
                    <StyledEditable
                      blockKey="websiteFieldLabel"
                      html={labels.websiteFieldLabel}
                      onChange={(v) => updateLabel("websiteFieldLabel", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="font-bold"
                      style={{ color: data.accentColor }}
                    />
                    <StyledEditable
                      blockKey="companyWebsite"
                      html={data.companyWebsite}
                      onChange={(v) => updateField("companyWebsite", v)}
                      data={data}
                      selectedBlock={selectedBlock}
                      onSelectBlock={selectTextBlock}
                      onMoveBlock={moveBlock}
                      className="text-slate-800"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="text-center pt-1.5 border-t border-slate-200">
              <StyledEditable
                blockKey="companySpecialty"
                html={data.companySpecialty || ""}
                onChange={(v) => updateField("companySpecialty", v)}
                data={data}
                selectedBlock={selectedBlock}
                onSelectBlock={selectTextBlock}
                onMoveBlock={moveBlock}
                className="font-extrabold tracking-wide uppercase"
                style={{ fontSize: "9.5px", color: data.accentColor }}
              />
            </div>
          </div>

          {/* DYNAMIC SPREADSHEET TABLE (Add/Delete Columns + Live =Formulas in Every Cell) */}
          <div>
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="text-white" style={{ backgroundColor: data.accentColor }}>
                  {data.columns.map((col, cIdx) => {
                    const colLetter = colIndexToLetter(cIdx);
                    return (
                      <th
                        key={col.id}
                        style={{ width: col.width }}
                        className={`group/col relative py-2 px-2.5 font-bold border border-slate-400 ${
                          col.align === "right"
                            ? "text-right"
                            : col.align === "center"
                            ? "text-center"
                            : "text-left"
                        }`}
                      >
                        <span className="no-print opacity-0 group-hover/col:opacity-100 absolute -top-4 left-1 bg-slate-900 text-emerald-400 font-mono text-[9px] px-1 rounded">
                          Col {colLetter}
                        </span>
                        {data.columns.length > 2 && !col.isRowIndex && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeColumn(col.id);
                            }}
                            title={`Delete column ${colLetter}`}
                            className="no-print opacity-0 group-hover/col:opacity-100 absolute -top-4 right-0 bg-red-600 text-white rounded-full p-0.5 shadow"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        )}
                        <StyledEditable
                          blockKey={`col-hdr-${col.id}`}
                          html={col.label}
                          onChange={(v) => updateColumnLabel(col.id, v)}
                          data={data}
                          selectedBlock={selectedBlock}
                          onSelectBlock={selectTextBlock}
                          darkBg
                          movable={false}
                        />
                      </th>
                    );
                  })}
                  <th className="no-print w-16 bg-white pl-1.5 text-left align-middle">
                    <button
                      type="button"
                      onClick={addColumn}
                      title="Add new spreadsheet column"
                      className="text-[10px] font-bold text-slate-500 hover:text-blue-600 border border-dashed border-slate-300 hover:border-blue-400 rounded px-1.5 py-1 flex items-center gap-0.5 whitespace-nowrap"
                    >
                      <Plus className="w-3 h-3" /> Col
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item, rIdx) => (
                  <tr key={item.id} className="group/row hover:bg-slate-50/80">
                    {data.columns.map((col, cIdx) => {
                      const coord = `${colIndexToLetter(cIdx)}${rIdx + 1}`;
                      const rawVal = item.cells?.[col.id] ?? "";
                      const dispVal = displayGrid[item.id]?.[col.id] ?? rawVal;

                      if (col.isRowIndex) {
                        return (
                          <td
                            key={col.id}
                            className="py-2 px-2 text-center font-bold border border-slate-400"
                            style={{ color: data.accentColor }}
                          >
                            {rIdx + 1}
                          </td>
                        );
                      }

                      return (
                        <td
                          key={col.id}
                          className={`py-2 px-2.5 border border-slate-400 ${
                            cIdx === data.columns.length - 1
                              ? "font-semibold text-slate-900"
                              : "text-slate-800"
                          }`}
                        >
                          <SpreadsheetCell
                            coord={coord}
                            rawValue={rawVal}
                            displayValue={dispVal}
                            align={col.align}
                            isCurrency={col.isCurrency}
                            formatMoney={formatMoney}
                            onCommit={(nextRaw) => updateCell(item.id, col.id, nextRaw)}
                          />
                        </td>
                      );
                    })}
                    <td className="no-print pl-1.5 text-right">
                      <div className="opacity-0 group-hover/row:opacity-100 flex items-center justify-end gap-1">
                        <button onClick={() => moveItem(rIdx, -1)}>
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button onClick={() => moveItem(rIdx, 1)}>
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button onClick={() => removeItem(item.id)}>
                          <Trash2 className="w-3 h-3 text-red-500" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="no-print pt-1.5 flex items-center justify-between">
              <button
                onClick={addItem}
                className="text-xs text-slate-400 hover:text-slate-800 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add item row
              </button>
              <span className="text-[10px] text-slate-400">
                Tip: Type <code className="bg-slate-100 px-1 rounded">=C1*D1</code> or{" "}
                <code className="bg-slate-100 px-1 rounded">=SUM(E1:E3)</code> in any cell
              </span>
            </div>
          </div>

          {/* BOTTOM SPLIT: MOVABLE PAYMENT CONTAINER (LEFT) & MOVABLE TOTALS CONTAINER (RIGHT) */}
          <div className="grid grid-cols-12 gap-5 items-start pt-2">
            {/* Movable Payment & Thank You Container */}
            <div className="col-span-6">
              <MovableContainer
                containerKey="box_payment"
                offsets={data.blockOffsets}
                onMove={moveBlock}
                selected={selectedBlock === "box_payment"}
                onSelect={() => selectTextBlock("box_payment")}
                className="space-y-4 text-center px-2 pt-1"
              >
                <div className="space-y-1 flex flex-col items-center">
                  <StyledEditable
                    blockKey="paymentHeading"
                    html={labels.paymentHeading}
                    onChange={(v) => updateLabel("paymentHeading", v)}
                    data={data}
                    selectedBlock={selectedBlock}
                    onSelectBlock={selectTextBlock}
                    onMoveBlock={moveBlock}
                    className="font-extrabold italic"
                    style={{ fontSize: "13px", color: data.accentColor }}
                  />
                  <StyledEditable
                    blockKey="paymentDetails"
                    html={data.paymentDetails}
                    onChange={(v) => updateField("paymentDetails", v)}
                    data={data}
                    selectedBlock={selectedBlock}
                    onSelectBlock={selectTextBlock}
                    onMoveBlock={moveBlock}
                    className="text-slate-900 leading-relaxed"
                    style={{ fontSize: "12px" }}
                  />
                </div>

                <StyledEditable
                  blockKey="thankYouFooter"
                  html={labels.thankYouFooter}
                  onChange={(v) => updateLabel("thankYouFooter", v)}
                  data={data}
                  selectedBlock={selectedBlock}
                  onSelectBlock={selectTextBlock}
                  onMoveBlock={moveBlock}
                  className="font-extrabold italic leading-snug pt-2"
                  style={{ fontSize: "12.5px", color: data.accentColor }}
                />
              </MovableContainer>
            </div>

            {/* Movable Totals Container (Matches Your Attached Image) */}
            <div className="col-span-6">
              <MovableContainer
                containerKey="box_totals"
                offsets={data.blockOffsets}
                onMove={moveBlock}
                selected={selectedBlock === "box_totals"}
                onSelect={() => selectTextBlock("box_totals")}
              >
                <table className="w-full border-collapse text-xs">
                  <tbody>
                    <tr>
                      <td
                        className="py-1.5 px-3 font-bold border border-slate-400"
                        style={{ color: data.accentColor }}
                      >
                        <StyledEditable
                          blockKey="subtotalLabel"
                          html={labels.subtotalLabel}
                          onChange={(v) => updateLabel("subtotalLabel", v)}
                          data={data}
                          selectedBlock={selectedBlock}
                          onSelectBlock={selectTextBlock}
                          movable={false}
                        />
                      </td>
                      <td className="py-1.5 px-3 text-right font-semibold text-slate-900 border border-slate-400 w-32">
                        {formatMoney(rawSubtotal)}
                      </td>
                    </tr>

                    {data.hstEnabled && (
                      <tr>
                        <td
                          className="py-1.5 px-3 font-bold border border-slate-400"
                          style={{ color: data.accentColor }}
                        >
                          {data.hstLabel} ({data.hstRate}%)
                        </td>
                        <td className="py-1.5 px-3 text-right font-semibold text-slate-900 border border-slate-400">
                          {formatMoney(taxAmount)}
                        </td>
                      </tr>
                    )}

                    <tr className="text-white" style={{ backgroundColor: data.accentColor }}>
                      <td className="py-2 px-3 font-extrabold text-center border border-slate-400">
                        <StyledEditable
                          blockKey="grandTotalLabel"
                          html={labels.grandTotalLabel}
                          onChange={(v) => updateLabel("grandTotalLabel", v)}
                          data={data}
                          selectedBlock={selectedBlock}
                          onSelectBlock={selectTextBlock}
                          darkBg
                          movable={false}
                        />
                      </td>
                      <td className="py-2 px-3 text-right font-extrabold border border-slate-400">
                        {formatMoney(totalWithTax)}
                      </td>
                    </tr>

                    {data.summaryRows.map((row) => (
                      <tr key={row.id} className="group">
                        <td
                          className="py-1.5 px-3 font-extrabold text-center border border-slate-400"
                          style={{ color: data.accentColor }}
                        >
                          <div className="flex items-center justify-center gap-1">
                            <span
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) =>
                                updateSummaryRow(row.id, {
                                  label: e.currentTarget.textContent || row.label,
                                })
                              }
                              className="outline-none"
                            >
                              {row.label}
                            </span>
                            <button
                              onClick={() => removeSummaryRow(row.id)}
                              className="no-print opacity-0 group-hover:opacity-100 text-red-400"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-1.5 px-3 text-right font-semibold text-slate-900 border border-slate-400">
                          {row.mode === "fixed" ? (
                            <EditableNumber
                              value={row.value}
                              onChange={(v) => updateSummaryRow(row.id, { value: v })}
                              formatDisplay={formatMoney}
                            />
                          ) : (
                            formatMoney(computedRows[row.id]?.amount ?? 0)
                          )}
                        </td>
                      </tr>
                    ))}

                    <tr className="text-white" style={{ backgroundColor: data.accentColor }}>
                      <td className="py-2 px-3 font-extrabold text-center border border-slate-400">
                        <StyledEditable
                          blockKey="balanceDueLabel"
                          html={labels.balanceDueLabel}
                          onChange={(v) => updateLabel("balanceDueLabel", v)}
                          data={data}
                          selectedBlock={selectedBlock}
                          onSelectBlock={selectTextBlock}
                          darkBg
                          movable={false}
                        />
                      </td>
                      <td className="py-2 px-3 text-right font-extrabold border border-slate-400">
                        {formatMoney(balanceDue)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </MovableContainer>
            </div>
          </div>
        </div>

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

  // =========================================================================
  // ALL OTHER REORDERABLE TEMPLATES (Executive, Corporate, Swiss, Classic, etc)
  // =========================================================================
  const renderSection = (sectionId: SectionId, index: number) => {
    const isClassic = data.template === "classic";
    const isSwiss = data.template === "swiss";
    const isCorporate = data.template === "corporate";

    return (
      <div
        key={sectionId}
        className="relative group/sec rounded-md transition-all hover:ring-1 hover:ring-slate-300/80"
      >
        <div className="no-print opacity-0 group-hover/sec:opacity-100 transition-opacity absolute -left-9 top-2 flex flex-col gap-1 bg-white border border-slate-200 rounded-md shadow-sm p-0.5 z-30">
          <button
            onClick={() => moveSection(index, -1)}
            disabled={index === 0}
            className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-25"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <GripVertical className="w-3.5 h-3.5 text-slate-300 mx-auto" />
          <button
            onClick={() => moveSection(index, 1)}
            disabled={index === data.sectionOrder.length - 1}
            className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-25"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {sectionId === "header" && (
          <div
            className={`flex justify-between items-start gap-6 pb-7 ${
              isClassic ? "p-8 -mx-4 rounded-lg text-white" : "border-b-2"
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
                    offset={data.blockOffsets?.logo || { x: 0, y: 0 }}
                    onMove={(pos) => moveBlock("logo", pos)}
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
                onSelectBlock={selectTextBlock}
                onMoveBlock={moveBlock}
                darkBg={isClassic}
                className="font-bold tracking-tight"
                style={{ fontSize: "21px", color: isClassic ? "#ffffff" : data.accentColor }}
              />

              <StyledEditable
                blockKey="companyAddress"
                html={data.companyAddress}
                onChange={(v) => updateField("companyAddress", v)}
                data={data}
                selectedBlock={selectedBlock}
                onSelectBlock={selectTextBlock}
                onMoveBlock={moveBlock}
                darkBg={isClassic}
                className="opacity-75 leading-relaxed pt-0.5"
                style={{ fontSize: "11px" }}
              />
            </div>

            <div className="text-right space-y-2">
              <StyledEditable
                blockKey="docTitle"
                html={labels.docTitle}
                onChange={(v) => updateLabel("docTitle", v)}
                data={data}
                selectedBlock={selectedBlock}
                onSelectBlock={selectTextBlock}
                onMoveBlock={moveBlock}
                darkBg={isClassic}
                className="font-extrabold uppercase"
                style={{ fontSize: "34px", color: isClassic ? "#ffffff" : data.accentColor }}
              />
            </div>
          </div>
        )}

        {sectionId === "meta_client" && (
          <div className="grid grid-cols-12 gap-6 bg-slate-50/90 border border-slate-200/80 rounded-xl p-5">
            <div className="col-span-6 space-y-1">
              <StyledEditable
                blockKey="billToTitle"
                html={labels.billToTitle}
                onChange={(v) => updateLabel("billToTitle", v)}
                data={data}
                selectedBlock={selectedBlock}
                onSelectBlock={selectTextBlock}
                onMoveBlock={moveBlock}
                className="font-bold uppercase tracking-wider opacity-50"
                style={{ fontSize: "10px" }}
              />
              <StyledEditable
                blockKey="clientName"
                html={data.clientName}
                onChange={(v) => updateField("clientName", v)}
                data={data}
                selectedBlock={selectedBlock}
                onSelectBlock={selectTextBlock}
                onMoveBlock={moveBlock}
                className="font-bold text-slate-900"
                style={{ fontSize: "15px" }}
              />
              <StyledEditable
                blockKey="clientAddress"
                html={data.clientAddress}
                onChange={(v) => updateField("clientAddress", v)}
                data={data}
                selectedBlock={selectedBlock}
                onSelectBlock={selectTextBlock}
                onMoveBlock={moveBlock}
                className="text-slate-600 leading-relaxed"
                style={{ fontSize: "12px" }}
              />
            </div>

            <div className="col-span-6 grid grid-cols-2 gap-x-4 gap-y-2.5 content-start">
              {data.metaFields.map((m, idx) => (
                <div
                  key={m.id}
                  className="group/meta relative rounded p-1 -m-1 hover:bg-white transition"
                >
                  <div className="no-print opacity-0 group-hover/meta:opacity-100 absolute -top-3 right-0 flex gap-0.5 bg-white border rounded shadow-2xs px-1">
                    <button onClick={() => moveMeta(idx, -1)}>
                      <ArrowUp className="w-2.5 h-2.5" />
                    </button>
                    <button onClick={() => moveMeta(idx, 1)}>
                      <ArrowDown className="w-2.5 h-2.5" />
                    </button>
                    <button onClick={() => removeMeta(m.id)}>
                      <Trash2 className="w-2.5 h-2.5 text-red-500" />
                    </button>
                  </div>
                  <StyledEditable
                    blockKey={`meta-lbl-${m.id}`}
                    html={m.label}
                    onChange={(v) => updateMeta(m.id, "label", v)}
                    data={data}
                    selectedBlock={selectedBlock}
                    onSelectBlock={selectTextBlock}
                    movable={false}
                    className="font-bold uppercase tracking-wider text-slate-400"
                    style={{ fontSize: "10px" }}
                  />
                  <StyledEditable
                    blockKey={`meta-val-${m.id}`}
                    html={m.value}
                    onChange={(v) => updateMeta(m.id, "value", v)}
                    data={data}
                    selectedBlock={selectedBlock}
                    onSelectBlock={selectTextBlock}
                    movable={false}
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
                  {data.columns.map((col, cIdx) => {
                    const colLetter = colIndexToLetter(cIdx);
                    return (
                      <th
                        key={col.id}
                        style={{ width: col.width }}
                        className={`group/col relative py-2.5 px-3 font-bold text-[11px] ${
                          col.align === "right"
                            ? "text-right"
                            : col.align === "center"
                            ? "text-center"
                            : "text-left"
                        }`}
                      >
                        {data.columns.length > 2 && !col.isRowIndex && (
                          <button
                            type="button"
                            onClick={() => removeColumn(col.id)}
                            title={`Delete column ${colLetter}`}
                            className="no-print opacity-0 group-hover/col:opacity-100 absolute -top-3 right-0 bg-red-600 text-white rounded-full p-0.5 shadow"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        )}
                        <StyledEditable
                          blockKey={`col-hdr-${col.id}`}
                          html={col.label}
                          onChange={(v) => updateColumnLabel(col.id, v)}
                          data={data}
                          selectedBlock={selectedBlock}
                          onSelectBlock={selectTextBlock}
                          darkBg={isCorporate}
                          movable={false}
                        />
                      </th>
                    );
                  })}
                  <th className="no-print w-16 bg-white pl-1.5">
                    <button
                      type="button"
                      onClick={addColumn}
                      className="text-[10px] font-bold text-slate-500 hover:text-blue-600 border border-dashed border-slate-300 rounded px-1.5 py-1 flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" /> Col
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {data.items.map((item, rIdx) => (
                  <tr key={item.id} className="group/row">
                    {data.columns.map((col, cIdx) => {
                      const coord = `${colIndexToLetter(cIdx)}${rIdx + 1}`;
                      const rawVal = item.cells?.[col.id] ?? "";
                      const dispVal = displayGrid[item.id]?.[col.id] ?? rawVal;

                      if (col.isRowIndex) {
                        return (
                          <td
                            key={col.id}
                            className="py-3 px-3 text-center text-slate-400 font-semibold text-xs"
                          >
                            {rIdx + 1}
                          </td>
                        );
                      }

                      return (
                        <td
                          key={col.id}
                          className="py-3 px-3 text-slate-800"
                          style={{
                            color:
                              cIdx === data.columns.length - 1 && isSwiss
                                ? data.accentColor
                                : undefined,
                            fontWeight: cIdx === data.columns.length - 1 ? 600 : undefined,
                          }}
                        >
                          <SpreadsheetCell
                            coord={coord}
                            rawValue={rawVal}
                            displayValue={dispVal}
                            align={col.align}
                            isCurrency={col.isCurrency}
                            formatMoney={formatMoney}
                            onCommit={(nextRaw) => updateCell(item.id, col.id, nextRaw)}
                          />
                        </td>
                      );
                    })}
                    <td className="no-print py-3 px-1 text-right">
                      <div className="opacity-0 group-hover/row:opacity-100 flex items-center justify-end gap-1">
                        <button onClick={() => moveItem(rIdx, -1)}>
                          <ArrowUp className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                        <button onClick={() => moveItem(rIdx, 1)}>
                          <ArrowDown className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                        <button onClick={() => removeItem(item.id)}>
                          <Trash2 className="w-3.5 h-3.5 text-red-500" />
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

        {sectionId === "totals_terms" && (
          <div
            className={`grid grid-cols-12 gap-8 pt-2 items-start ${
              isSwiss ? "bg-[#ebe9e4] p-7 -mx-4 rounded-xl" : ""
            }`}
          >
            <div className="col-span-6">
              <MovableContainer
                containerKey="box_payment"
                offsets={data.blockOffsets}
                onMove={moveBlock}
                selected={selectedBlock === "box_payment"}
                onSelect={() => selectTextBlock("box_payment")}
                className="space-y-4"
              >
                <div className="space-y-1">
                  <StyledEditable
                    blockKey="paymentHeading"
                    html={labels.paymentHeading}
                    onChange={(v) => updateLabel("paymentHeading", v)}
                    data={data}
                    selectedBlock={selectedBlock}
                    onSelectBlock={selectTextBlock}
                    onMoveBlock={moveBlock}
                    className="font-bold uppercase tracking-wider"
                    style={{ fontSize: "11px", color: data.accentColor }}
                  />
                  <StyledEditable
                    blockKey="paymentDetails"
                    html={data.paymentDetails}
                    onChange={(v) => updateField("paymentDetails", v)}
                    data={data}
                    selectedBlock={selectedBlock}
                    onSelectBlock={selectTextBlock}
                    onMoveBlock={moveBlock}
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
                    onSelectBlock={selectTextBlock}
                    onMoveBlock={moveBlock}
                    className="font-bold uppercase tracking-wider"
                    style={{ fontSize: "11px", color: data.accentColor }}
                  />
                  <StyledEditable
                    blockKey="notes"
                    html={data.notes}
                    onChange={(v) => updateField("notes", v)}
                    data={data}
                    selectedBlock={selectedBlock}
                    onSelectBlock={selectTextBlock}
                    onMoveBlock={moveBlock}
                    className="text-slate-600 leading-relaxed"
                    style={{ fontSize: "11.5px" }}
                  />
                </div>
              </MovableContainer>
            </div>

            <div className="col-span-6">
              <MovableContainer
                containerKey="box_totals"
                offsets={data.blockOffsets}
                onMove={moveBlock}
                selected={selectedBlock === "box_totals"}
                onSelect={() => selectTextBlock("box_totals")}
                className="bg-slate-50/90 border border-slate-200/90 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex justify-between text-slate-600">
                  <StyledEditable
                    blockKey="subtotalLabel"
                    html={labels.subtotalLabel}
                    onChange={(v) => updateLabel("subtotalLabel", v)}
                    data={data}
                    selectedBlock={selectedBlock}
                    onSelectBlock={selectTextBlock}
                    movable={false}
                  />
                  <span className="font-medium text-slate-800">{formatMoney(rawSubtotal)}</span>
                </div>

                {data.hstEnabled && (
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {data.hstLabel} ({data.hstRate}%)
                    </span>
                    <span>{formatMoney(taxAmount)}</span>
                  </div>
                )}

                {data.summaryRows.map((row) => (
                  <div
                    key={row.id}
                    className={`group flex justify-between items-center text-slate-600 ${
                      row.bold ? "font-bold text-slate-900" : ""
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => removeSummaryRow(row.id)}
                        className="no-print opacity-0 group-hover:opacity-100 text-red-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <span>{row.label}</span>
                    </div>
                    <span>{formatMoney(computedRows[row.id]?.amount ?? 0)}</span>
                  </div>
                ))}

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
                    onSelectBlock={selectTextBlock}
                    darkBg
                    movable={false}
                  />
                  <span>
                    {formatMoney(balanceDue)} {data.currency}
                  </span>
                </div>
              </MovableContainer>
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
      className="relative w-full max-w-[816px] bg-white shadow-2xl rounded-xs p-12 flex flex-col space-y-6"
    >
      {(data.template === "executive" || data.template === "corporate") && (
        <div
          className="absolute top-0 left-0 right-0 h-2.5"
          style={{ backgroundColor: data.accentColor }}
        />
      )}

      <div className="space-y-6 flex flex-col">
        {data.sectionOrder.map((secId, idx) => renderSection(secId, idx))}
      </div>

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
