import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  OUTPUT_HEADERS,
  buildOutputFilename,
  convertAccountingCsv,
  parseCsv,
  parseNumeric,
  serializeLedgerToCsv,
} from './csvEngine';

test('parseCsv handles quotes, commas inside fields, escaped quotes, and CRLF', () => {
  const raw = 'Name,Address,Amount\r\n"Alice, A.","Flat ""4B"", Pune","2,250.50"\r\n';
  const rows = parseCsv(raw);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[1], ['Alice, A.', 'Flat "4B", Pune', '2,250.50']);
});

test('parseNumeric defaults empty and dash values to 0 and strips commas', () => {
  assert.equal(parseNumeric(''), 0);
  assert.equal(parseNumeric('  '), 0);
  assert.equal(parseNumeric('-'), 0);
  assert.equal(parseNumeric('2,250.00'), 2250);
  assert.equal(parseNumeric('-84.75'), -84.75);
});

test('convertAccountingCsv rejects empty files and missing required columns', () => {
  const emptyRes = convertAccountingCsv('   ');
  assert.equal(emptyRes.ok, false);

  const missingRes = convertAccountingCsv('Invoice_Number,HSN\n100,7018\n');
  assert.equal(missingRes.ok, false);
  if (!missingRes.ok) {
    assert.ok(missingRes.missingColumns && missingRes.missingColumns.includes('Amount_Before_Tax'));
  }
});

test('convertAccountingCsv matches dummy sample CSV with exact reconciliation totals', () => {
  const sampleCsv = fs.readFileSync('public/sample_invoices.csv', 'utf8');
  const result = convertAccountingCsv(sampleCsv);

  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.totals.sourceRowCount, 14);
  assert.equal(result.totals.skippedSummaryRows, 1);
  assert.equal(result.totals.uniqueInvoiceCount, 5);
  assert.equal(result.totals.creditNoteInvoiceCount, 1);
  assert.equal(result.totals.outputRowCount, 11);
  assert.equal(result.totals.blankHsnRowCount, 1);
  assert.equal(result.totals.shippingRateFallbackRows, 3);

  assert.equal(result.totals.taxableValue, 4000);
  assert.equal(result.totals.sgst, 102);
  assert.equal(result.totals.cgst, 102);
  assert.equal(result.totals.igst, 314.5);
  assert.equal(result.totals.totalGst, 518.5);
  assert.equal(result.totals.totalInvoice, 4518.5);

  // Mixed GST rate split inside INV-1003 / HSN 3214
  const inv1003 = result.rows.filter((r) => r.invoiceNumber === 'INV-1003');
  assert.equal(inv1003.length, 3);

  const hsn3214At18 = inv1003.find((r) => r.hsn === '3214' && r.rate === 18);
  const hsn3214At5 = inv1003.find((r) => r.hsn === '3214' && r.rate === 5);
  assert.ok(hsn3214At18);
  assert.ok(hsn3214At5);
  assert.equal(hsn3214At18.taxableValue, 1000);
  assert.equal(hsn3214At18.igst, 180);
  assert.equal(hsn3214At18.totalInvoice, 1180);
  assert.equal(hsn3214At18.sourceRows.length, 2);
  assert.equal(hsn3214At5.taxableValue, 400);
  assert.equal(hsn3214At5.igst, 20);
  assert.equal(hsn3214At5.totalInvoice, 420);

  // Delivery charge row INV-1003-CN / HSN 996812 uses shipping rate fallback and computed total
  const shipCn = result.rows.find((r) => r.invoiceNumber === 'INV-1003-CN' && r.hsn === '996812');
  assert.ok(shipCn);
  assert.equal(shipCn.rate, 18);
  assert.equal(shipCn.taxableValue, -50);
  assert.equal(shipCn.igst, -9);
  assert.equal(shipCn.totalInvoice, -59);
  assert.equal(shipCn.hasShippingRateFallback, true);

  // Blank HSN row on INV-1004 stays grouped under blank HSN
  const blank1004 = result.rows.find((r) => r.invoiceNumber === 'INV-1004' && r.hsn === '');
  assert.ok(blank1004);
  assert.equal(blank1004.sourceRows.length, 1);
  assert.equal(blank1004.taxableValue, 200);
  assert.equal(blank1004.totalInvoice, 200);

  // Serializer outputs strictly 11 mapped columns and exact row count
  const exported = serializeLedgerToCsv(result.rows);
  const exportedRows = parseCsv(exported).filter((r) => r.some((c) => c.trim() !== ''));
  assert.deepEqual(exportedRows[0], [...OUTPUT_HEADERS]);
  assert.equal(exportedRows.length, 12);
  assert.equal(exportedRows[0].length, 11);
});

test('buildOutputFilename appends _grouped.csv cleanly', () => {
  assert.equal(buildOutputFilename('october_sales.csv'), 'october_sales_grouped.csv');
  assert.equal(buildOutputFilename('ledger.CSV'), 'ledger_grouped.csv');
  assert.equal(buildOutputFilename(''), 'accounting_export_grouped.csv');
});
