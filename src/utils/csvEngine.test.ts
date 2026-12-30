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

test('convertAccountingCsv matches real sample CSV with exact reconciliation totals', () => {
  const sampleCsv = fs.readFileSync('public/assets/aistudio/input_da82f989.csv', 'utf8');
  const result = convertAccountingCsv(sampleCsv);

  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.totals.sourceRowCount, 656);
  assert.equal(result.totals.skippedSummaryRows, 1);
  assert.equal(result.totals.uniqueInvoiceCount, 119);
  assert.equal(result.totals.creditNoteInvoiceCount, 52);
  assert.equal(result.totals.outputRowCount, 216);
  assert.equal(result.totals.blankHsnRowCount, 3);
  assert.equal(result.totals.shippingRateFallbackRows, 83);

  assert.equal(result.totals.taxableValue, -87641);
  assert.equal(result.totals.sgst, 284.48);
  assert.equal(result.totals.cgst, 284.48);
  assert.equal(result.totals.igst, -7628.56);
  assert.equal(result.totals.totalGst, -7059.6);
  assert.equal(result.totals.totalInvoice, -94700.6);

  // Mixed GST rate split inside 5232-CN / HSN 3214
  const inv5232 = result.rows.filter((r) => r.invoiceNumber === '5232-CN');
  assert.equal(inv5232.length, 4);

  const hsn3214At18 = inv5232.find((r) => r.hsn === '3214' && r.rate === 18);
  const hsn3214At5 = inv5232.find((r) => r.hsn === '3214' && r.rate === 5);
  assert.ok(hsn3214At18);
  assert.ok(hsn3214At5);
  assert.equal(hsn3214At18.taxableValue, -660);
  assert.equal(hsn3214At18.igst, -118.8);
  assert.equal(hsn3214At18.totalInvoice, -778.8);
  assert.equal(hsn3214At18.sourceRows.length, 4);
  assert.equal(hsn3214At5.taxableValue, -250);
  assert.equal(hsn3214At5.igst, -12.5);
  assert.equal(hsn3214At5.totalInvoice, -262.5);

  // Delivery charge row 4516-CN / HSN 996812 uses shipping rate fallback and computed total
  const ship4516 = result.rows.find((r) => r.invoiceNumber === '4516-CN' && r.hsn === '996812');
  assert.ok(ship4516);
  assert.equal(ship4516.rate, 18);
  assert.equal(ship4516.taxableValue, -84.75);
  assert.equal(ship4516.igst, -15.25);
  assert.equal(ship4516.totalInvoice, -100);
  assert.equal(ship4516.hasShippingRateFallback, true);

  // Blank HSN rows on 5594 stay grouped under blank HSN
  const blank5594 = result.rows.find((r) => r.invoiceNumber === '5594' && r.hsn === '');
  assert.ok(blank5594);
  assert.equal(blank5594.sourceRows.length, 3);
  assert.equal(blank5594.taxableValue, 4680);
  assert.equal(blank5594.totalInvoice, 4680);

  // Serializer outputs strictly 11 mapped columns and exact row count
  const exported = serializeLedgerToCsv(result.rows);
  const exportedRows = parseCsv(exported).filter((r) => r.some((c) => c.trim() !== ''));
  assert.deepEqual(exportedRows[0], [...OUTPUT_HEADERS]);
  assert.equal(exportedRows.length, 217);
  assert.equal(exportedRows[0].length, 11);
});

test('buildOutputFilename appends _grouped.csv cleanly', () => {
  assert.equal(buildOutputFilename('october_sales.csv'), 'october_sales_grouped.csv');
  assert.equal(buildOutputFilename('ledger.CSV'), 'ledger_grouped.csv');
  assert.equal(buildOutputFilename(''), 'accounting_export_grouped.csv');
});
