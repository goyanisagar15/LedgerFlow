interface MappingRow {
  output: string;
  input: string;
  rule: string;
}

const MAPPING_ROWS: MappingRow[] = [
  { output: 'DATE', input: 'Invoice_Date', rule: 'Carried over from group' },
  { output: 'INVOICE NUMBER', input: 'Invoice_Number', rule: 'Group key 1 (empty rows skipped)' },
  { output: 'GST IN', input: 'Customer_GSTIN', rule: 'Carried over from group' },
  { output: 'HSN', input: 'HSN', rule: 'Group key 2 (blank HSN kept as empty)' },
  {
    output: 'TAXABLE VALUE',
    input: 'Amount_Before_Tax + Ship_Amount_Before_Gst',
    rule: 'Sum within group, rounded to 2 decimals',
  },
  {
    output: 'RATE',
    input: 'SGST_% + CGST_% + IGST_% (fallback: Ship_SGST_% + Ship_CGST_% + Ship_IGST_%)',
    rule: 'Group key 3 (keeps mixed rates separate)',
  },
  { output: 'SGST', input: 'SGST + Ship_SGST', rule: 'Sum within group, rounded to 2 decimals' },
  { output: 'CGST', input: 'CGST + Ship_CGST', rule: 'Sum within group, rounded to 2 decimals' },
  { output: 'IGST', input: 'IGST + Ship_IGST', rule: 'Sum within group, rounded to 2 decimals' },
  { output: 'STATE NAME', input: 'Bill_To_State', rule: 'Carried over from group' },
  {
    output: 'TOTAL INVOICE',
    input: 'TAXABLE VALUE + SGST + CGST + IGST',
    rule: 'Calculated per row, rounded to 2 decimals',
  },
];

export function FieldMappingView() {
  return (
    <section className="max-w-4xl mx-auto py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Output field mapping &amp; rules
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
          All columns not listed below are excluded from the downloaded CSV. Empty or dash numeric
          cells are treated as 0 before summing.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th
                  scope="col"
                  className="px-4 py-3 text-[11px] font-semibold tracking-wider text-slate-600 whitespace-nowrap"
                >
                  OUTPUT COLUMN
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-[11px] font-semibold tracking-wider text-slate-600 whitespace-nowrap"
                >
                  INPUT FIELD(S)
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-[11px] font-semibold tracking-wider text-slate-600 whitespace-nowrap"
                >
                  COMBINING RULE
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MAPPING_ROWS.map((row) => (
                <tr key={row.output} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                    {row.output}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{row.input}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{row.rule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm text-slate-600">
        <div>
          <h2 className="font-semibold text-slate-900">Document inclusion</h2>
          <p className="mt-1 leading-relaxed">
            Trailing grand-total rows with a blank Invoice Number are automatically skipped. Regular
            invoices, credit notes (<span className="font-mono">-CN</span>), and voided entries are
            all retained so your ledger stays auditable.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-slate-900">Delivery charges &amp; mixed rates</h2>
          <p className="mt-1 leading-relaxed">
            When delivery charge rows omit item tax rates, shipping GST rate columns provide the
            percentage automatically. Mixed tax rates sharing the same invoice and HSN appear on
            separate output rows.
          </p>
        </div>
      </div>
    </section>
  );
}
