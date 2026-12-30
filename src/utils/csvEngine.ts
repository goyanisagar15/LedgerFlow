export const OUTPUT_HEADERS = [
  'DATE',
  'INVOICE NUMBER',
  'GST IN',
  'HSN',
  'TAXABLE VALUE',
  'RATE',
  'SGST',
  'CGST',
  'IGST',
  'STATE NAME',
  'TOTAL INVOICE',
] as const;

export const REQUIRED_INPUT_COLUMNS = [
  'Invoice_Date',
  'Invoice_Number',
  'Customer_GSTIN',
  'HSN',
  'Amount_Before_Tax',
  'SGST_%',
  'CGST_%',
  'IGST_%',
  'SGST',
  'CGST',
  'IGST',
  'Ship_Amount_Before_Gst',
  'Ship_SGST',
  'Ship_CGST',
  'Ship_IGST',
  'Bill_To_State',
] as const;

export const OPTIONAL_SHIP_RATE_COLUMNS = [
  'Ship_SGST_%',
  'Ship_CGST_%',
  'Ship_IGST_%',
] as const;

export interface SourceRowDetail {
  lineNumber: number;
  productName: string;
  hsn: string;
  status: string;
  amountBeforeTax: number;
  shipAmountBeforeGst: number;
  sgst: number;
  cgst: number;
  igst: number;
  shipSgst: number;
  shipCgst: number;
  shipIgst: number;
  effectiveRate: number;
  rateSource: 'item' | 'shipping' | 'none';
}

export interface GroupedLedgerRow {
  id: string;
  date: string;
  invoiceNumber: string;
  gstin: string;
  hsn: string;
  taxableValue: number;
  rate: number;
  sgst: number;
  cgst: number;
  igst: number;
  stateName: string;
  totalInvoice: number;
  isCreditNote: boolean;
  hasShippingRateFallback: boolean;
  sourceRows: SourceRowDetail[];
}

export interface ConversionTotals {
  sourceRowCount: number;
  skippedSummaryRows: number;
  blankHsnRowCount: number;
  uniqueInvoiceCount: number;
  creditNoteInvoiceCount: number;
  outputRowCount: number;
  taxableValue: number;
  sgst: number;
  cgst: number;
  igst: number;
  totalGst: number;
  totalInvoice: number;
  shippingRateFallbackRows: number;
}

export interface ConversionResult {
  ok: true;
  rows: GroupedLedgerRow[];
  totals: ConversionTotals;
  warnings: string[];
  detectedColumns: number;
}

export interface ConversionError {
  ok: false;
  error: string;
  missingColumns?: string[];
}

export type ConversionOutcome = ConversionResult | ConversionError;

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function parseNumeric(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/,/g, '').trim();
  if (!cleaned || cleaned === '-') return 0;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * RFC 4180 quote-aware CSV parser supporting embedded commas, escaped quotes (""),
 * and CRLF/LF/CR line endings.
 */
export function parseCsv(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

export function escapeCsvField(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatFixed2(value: number): string {
  const rounded = round2(value);
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  return normalized.toFixed(2);
}

export function formatDisplayAmount(value: number): string {
  const rounded = round2(value);
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  return normalized.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatRate(value: number): string {
  const rounded = round2(value);
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(2)}%`;
}

export function convertAccountingCsv(csvText: string): ConversionOutcome {
  if (!csvText || !csvText.trim()) {
    return {
      ok: false,
      error: 'The uploaded CSV file is empty. Please select a valid invoice export CSV.',
    };
  }

  const parsedRows = parseCsv(csvText);
  if (parsedRows.length < 2) {
    return {
      ok: false,
      error: 'The CSV file must contain a header row and at least one data row.',
    };
  }

  const headers = parsedRows[0].map((h) => h.trim());
  const headerIndex = new Map<string, number>();
  headers.forEach((header, idx) => {
    if (header && !headerIndex.has(header)) {
      headerIndex.set(header, idx);
    }
  });

  const missingColumns = REQUIRED_INPUT_COLUMNS.filter((col) => !headerIndex.has(col));
  if (missingColumns.length > 0) {
    return {
      ok: false,
      error: `Missing ${missingColumns.length} required column${missingColumns.length > 1 ? 's' : ''} in the uploaded CSV.`,
      missingColumns: [...missingColumns],
    };
  }

  const getCell = (row: string[], col: string): string => {
    const idx = headerIndex.get(col);
    if (idx === undefined) return '';
    return (row[idx] ?? '').trim();
  };

  interface MutableGroup {
    id: string;
    date: string;
    invoiceNumber: string;
    gstin: string;
    hsn: string;
    rate: number;
    stateName: string;
    taxableValue: number;
    sgst: number;
    cgst: number;
    igst: number;
    hasShippingRateFallback: boolean;
    sourceRows: SourceRowDetail[];
  }

  const groups = new Map<string, MutableGroup>();
  const uniqueInvoices = new Set<string>();
  const creditNoteInvoices = new Set<string>();

  let sourceRowCount = 0;
  let skippedSummaryRows = 0;
  let blankHsnRowCount = 0;
  let shippingRateFallbackRows = 0;

  for (let i = 1; i < parsedRows.length; i++) {
    const row = parsedRows[i];
    const hasAnyValue = row.some((cell) => cell.trim() !== '');
    if (!hasAnyValue) continue;

    const invoiceNumber = getCell(row, 'Invoice_Number');
    if (!invoiceNumber) {
      skippedSummaryRows++;
      continue;
    }

    sourceRowCount++;
    uniqueInvoices.add(invoiceNumber);
    if (invoiceNumber.toUpperCase().endsWith('-CN')) {
      creditNoteInvoices.add(invoiceNumber);
    }

    const hsn = getCell(row, 'HSN');
    if (!hsn) blankHsnRowCount++;

    const itemRate = round2(
      parseNumeric(getCell(row, 'SGST_%')) +
        parseNumeric(getCell(row, 'CGST_%')) +
        parseNumeric(getCell(row, 'IGST_%')),
    );
    const shipRate = round2(
      parseNumeric(getCell(row, 'Ship_SGST_%')) +
        parseNumeric(getCell(row, 'Ship_CGST_%')) +
        parseNumeric(getCell(row, 'Ship_IGST_%')),
    );

    const rateSource: 'item' | 'shipping' | 'none' =
      itemRate !== 0 ? 'item' : shipRate !== 0 ? 'shipping' : 'none';
    const effectiveRate = rateSource === 'item' ? itemRate : shipRate;

    if (rateSource === 'shipping') {
      shippingRateFallbackRows++;
    }

    const amountBeforeTax = parseNumeric(getCell(row, 'Amount_Before_Tax'));
    const shipAmountBeforeGst = parseNumeric(getCell(row, 'Ship_Amount_Before_Gst'));
    const sgst = parseNumeric(getCell(row, 'SGST'));
    const cgst = parseNumeric(getCell(row, 'CGST'));
    const igst = parseNumeric(getCell(row, 'IGST'));
    const shipSgst = parseNumeric(getCell(row, 'Ship_SGST'));
    const shipCgst = parseNumeric(getCell(row, 'Ship_CGST'));
    const shipIgst = parseNumeric(getCell(row, 'Ship_IGST'));

    const groupKey = `${invoiceNumber}\u0000${hsn}\u0000${effectiveRate}`;
    let group = groups.get(groupKey);
    if (!group) {
      group = {
        id: `${invoiceNumber}__${hsn || 'BLANK'}__${effectiveRate}`,
        date: getCell(row, 'Invoice_Date'),
        invoiceNumber,
        gstin: getCell(row, 'Customer_GSTIN'),
        hsn,
        rate: effectiveRate,
        stateName: getCell(row, 'Bill_To_State'),
        taxableValue: 0,
        sgst: 0,
        cgst: 0,
        igst: 0,
        hasShippingRateFallback: false,
        sourceRows: [],
      };
      groups.set(groupKey, group);
    }

    group.taxableValue += amountBeforeTax + shipAmountBeforeGst;
    group.sgst += sgst + shipSgst;
    group.cgst += cgst + shipCgst;
    group.igst += igst + shipIgst;
    if (rateSource === 'shipping') {
      group.hasShippingRateFallback = true;
    }

    group.sourceRows.push({
      lineNumber: i + 1,
      productName: getCell(row, 'Product_Name') || 'Unnamed Line Item',
      hsn,
      status: getCell(row, 'Status'),
      amountBeforeTax,
      shipAmountBeforeGst,
      sgst,
      cgst,
      igst,
      shipSgst,
      shipCgst,
      shipIgst,
      effectiveRate,
      rateSource,
    });
  }

  if (sourceRowCount === 0) {
    return {
      ok: false,
      error: 'No invoice rows were found. Every non-empty row had a blank Invoice_Number.',
    };
  }

  const rows: GroupedLedgerRow[] = [];
  let sumTaxable = 0;
  let sumSgst = 0;
  let sumCgst = 0;
  let sumIgst = 0;
  let sumTotal = 0;

  for (const group of groups.values()) {
    const taxableValue = round2(group.taxableValue);
    const sgst = round2(group.sgst);
    const cgst = round2(group.cgst);
    const igst = round2(group.igst);
    const totalInvoice = round2(taxableValue + sgst + cgst + igst);

    sumTaxable += taxableValue;
    sumSgst += sgst;
    sumCgst += cgst;
    sumIgst += igst;
    sumTotal += totalInvoice;

    rows.push({
      id: group.id,
      date: group.date,
      invoiceNumber: group.invoiceNumber,
      gstin: group.gstin,
      hsn: group.hsn,
      taxableValue,
      rate: group.rate,
      sgst,
      cgst,
      igst,
      stateName: group.stateName,
      totalInvoice,
      isCreditNote: group.invoiceNumber.toUpperCase().endsWith('-CN'),
      hasShippingRateFallback: group.hasShippingRateFallback,
      sourceRows: group.sourceRows,
    });
  }

  const warnings: string[] = [];
  if (skippedSummaryRows > 0) {
    warnings.push(
      `Skipped ${skippedSummaryRows} trailing/summary row${skippedSummaryRows > 1 ? 's' : ''} with an empty Invoice_Number.`,
    );
  }
  if (shippingRateFallbackRows > 0) {
    warnings.push(
      `Used shipping GST rate (Ship_SGST_% / Ship_CGST_% / Ship_IGST_%) on ${shippingRateFallbackRows} delivery row${shippingRateFallbackRows > 1 ? 's' : ''} where item rate was blank.`,
    );
  }
  if (blankHsnRowCount > 0) {
    warnings.push(
      `${blankHsnRowCount} source row${blankHsnRowCount > 1 ? 's had' : ' has'} a blank HSN code and ${blankHsnRowCount > 1 ? 'were' : 'was'} kept grouped under empty HSN.`,
    );
  }

  return {
    ok: true,
    rows,
    totals: {
      sourceRowCount,
      skippedSummaryRows,
      blankHsnRowCount,
      uniqueInvoiceCount: uniqueInvoices.size,
      creditNoteInvoiceCount: creditNoteInvoices.size,
      outputRowCount: rows.length,
      taxableValue: round2(sumTaxable),
      sgst: round2(sumSgst),
      cgst: round2(sumCgst),
      igst: round2(sumIgst),
      totalGst: round2(sumSgst + sumCgst + sumIgst),
      totalInvoice: round2(sumTotal),
      shippingRateFallbackRows,
    },
    warnings,
    detectedColumns: headers.length,
  };
}

export function serializeLedgerToCsv(rows: GroupedLedgerRow[]): string {
  const lines: string[] = [OUTPUT_HEADERS.map(escapeCsvField).join(',')];

  for (const row of rows) {
    const rateFormatted = Number.isInteger(round2(row.rate))
      ? String(round2(row.rate))
      : formatFixed2(row.rate);

    const values: (string | number)[] = [
      row.date,
      row.invoiceNumber,
      row.gstin,
      row.hsn,
      formatFixed2(row.taxableValue),
      rateFormatted,
      formatFixed2(row.sgst),
      formatFixed2(row.cgst),
      formatFixed2(row.igst),
      row.stateName,
      formatFixed2(row.totalInvoice),
    ];

    lines.push(values.map(escapeCsvField).join(','));
  }

  return lines.join('\r\n') + '\r\n';
}

export function buildOutputFilename(inputFilename: string): string {
  const base = inputFilename.replace(/\.csv$/i, '').trim() || 'accounting_export';
  return `${base}_grouped.csv`;
}
