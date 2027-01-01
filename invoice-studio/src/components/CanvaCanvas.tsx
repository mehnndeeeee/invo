"use client";

import React from "react";
import { Plus, Trash2, ArrowUp, ArrowDown, GripVertical } from "lucide-react";
import {
  InvoiceData,
  SectionId,
  CanvasElement,
  DEFAULT_LABELS,
} from "@/lib/invoice-engine";
import {
  StyledEditable,
  ResizableLogoBox,
  FreeCanvasElement,
  MovableContainer,
} from "./CanvaPrimitives";
import { UniversalSpreadsheetTable } from "./SpreadsheetTable";

interface CanvaCanvasProps {
  data: InvoiceData;
  extraSummaryVars: Record<string, number>;
  formatMoney: (n: number) => string;
  selectedBlock: string | null;
  onSelectBlock: (id: string | null) => void;
  selectedElementId: string | null;
  onSelectElementId: (id: string | null) => void;
  updateField: <K extends keyof InvoiceData>(field: K, value: InvoiceData[K]) => void;
  updateFreeElement: (id: string, patch: Partial<CanvasElement>) => void;
  deleteFreeElement: (id: string) => void;
  duplicateFreeElement: (el: CanvasElement) => void;
}

export function CanvaInvoiceSheet({
  data,
  extraSummaryVars,
  formatMoney,
  selectedBlock,
  onSelectBlock,
  selectedElementId,
  onSelectElementId,
  updateField,
  updateFreeElement,
  deleteFreeElement,
  duplicateFreeElement,
}: CanvaCanvasProps) {
  const labels = { ...DEFAULT_LABELS, ...(data.labels || {}) };
  const updateLabel = (key: string, val: string) => {
    updateField("labels", { ...labels, [key]: val });
  };

  const dynamicBounds = data.freeElements.reduce(
    (acc, el) => {
      const estHeight =
        el.type === "table" && el.tableData
          ? Math.max(el.height, 44 + el.tableData.rows.length * 36)
          : el.height;
      return {
        minHeight: Math.max(acc.minHeight, el.y + estHeight + 36),
        minWidth: Math.max(acc.minWidth, el.x + el.width + 36),
      };
    },
    { minHeight: 0, minWidth: 816 }
  );

  const sheetBoundsStyle: React.CSSProperties = {
    fontFamily: data.globalFont,
    fontSize: `${data.baseFontSize}px`,
    minHeight: dynamicBounds.minHeight > 0 ? `${dynamicBounds.minHeight}px` : undefined,
    minWidth: dynamicBounds.minWidth > 816 ? `${dynamicBounds.minWidth}px` : undefined,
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
  // SIGNATURE TEMPLATE: "TSW"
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
        style={sheetBoundsStyle}
        className="relative w-[816px] shrink-0 bg-white shadow-2xl rounded-xs flex flex-row overflow-visible"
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

          {/* 1. UNIVERSAL EXCEL MAIN LINE ITEMS TABLE */}
          <UniversalSpreadsheetTable
            data={data}
            onSelectBlock={selectTextBlock}
            table={{
              columns: data.columns,
              rows: data.items,
              showHeader: true,
              bordered: true,
            }}
            onChange={(next) => {
              updateField("columns", next.columns);
              updateField("items", next.rows);
            }}
            accentColor={data.accentColor}
            formatMoney={formatMoney}
            headerStyle="solid"
          />

          {/* 2. MOVABLE PAYMENT CONTAINER (LEFT) & MOVABLE EXCEL TOTALS TABLE (RIGHT) */}
          <div className="grid grid-cols-12 gap-5 items-start pt-2">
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

            <div className="col-span-6">
              <MovableContainer
                containerKey="box_totals"
                offsets={data.blockOffsets}
                onMove={moveBlock}
                selected={selectedBlock === "box_totals"}
                onSelect={() => selectTextBlock("box_totals")}
              >
                <UniversalSpreadsheetTable
                  data={data}
                  onSelectBlock={selectTextBlock}
                  table={data.totalsTable}
                  onChange={(nextTotals) => updateField("totalsTable", nextTotals)}
                  accentColor={data.accentColor}
                  formatMoney={formatMoney}
                  extraVars={extraSummaryVars}
                  compact
                  allowRowHighlight
                />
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
            data={data}
            onSelectBlock={selectTextBlock}
            accentColor={data.accentColor}
            formatMoney={formatMoney}
          />
        ))}
      </div>
    );
  }

  // =========================================================================
  // ALL OTHER REORDERABLE TEMPLATES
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
          <UniversalSpreadsheetTable
            data={data}
            onSelectBlock={selectTextBlock}
            table={{
              columns: data.columns,
              rows: data.items,
              showHeader: true,
              bordered: isCorporate,
            }}
            onChange={(next) => {
              updateField("columns", next.columns);
              updateField("items", next.rows);
            }}
            accentColor={data.accentColor}
            formatMoney={formatMoney}
            headerStyle={isCorporate ? "solid" : "underline"}
          />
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
              >
                <UniversalSpreadsheetTable
                  data={data}
                  onSelectBlock={selectTextBlock}
                  table={data.totalsTable}
                  onChange={(nextTotals) => updateField("totalsTable", nextTotals)}
                  accentColor={data.accentColor}
                  formatMoney={formatMoney}
                  extraVars={extraSummaryVars}
                  compact
                  allowRowHighlight
                />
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
      style={sheetBoundsStyle}
      className="relative w-[816px] shrink-0 bg-white shadow-2xl rounded-xs p-12 flex flex-col space-y-6"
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
          data={data}
          onSelectBlock={selectTextBlock}
          accentColor={data.accentColor}
          formatMoney={formatMoney}
        />
      ))}
    </div>
  );
}
