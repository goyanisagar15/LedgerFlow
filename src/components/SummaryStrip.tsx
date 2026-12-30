import { formatDisplayAmount, type ConversionTotals } from '../utils/csvEngine';

interface SummaryStripProps {
  totals: ConversionTotals;
}

export function SummaryStrip({ totals }: SummaryStripProps) {
  const items: {
    label: string;
    value: string;
    hint?: string;
    hintTokens?: string[];
    negative?: boolean;
  }[] = [
    {
      label: 'Source Rows',
      value: totals.sourceRowCount.toLocaleString('en-IN'),
      hint: `${totals.skippedSummaryRows} skipped`,
    },
    {
      label: 'Output Rows',
      value: totals.outputRowCount.toLocaleString('en-IN'),
      hint: `${totals.uniqueInvoiceCount} invoices · ${totals.creditNoteInvoiceCount} CN`,
    },
    {
      label: 'Taxable Value',
      value: formatDisplayAmount(totals.taxableValue),
      negative: totals.taxableValue < 0,
    },
    {
      label: 'Total GST',
      value: formatDisplayAmount(totals.totalGst),
      hintTokens: [
        `S ${formatDisplayAmount(totals.sgst)}`,
        `C ${formatDisplayAmount(totals.cgst)}`,
        `I ${formatDisplayAmount(totals.igst)}`,
      ],
      negative: totals.totalGst < 0,
    },
    {
      label: 'Total Invoice',
      value: formatDisplayAmount(totals.totalInvoice),
      negative: totals.totalInvoice < 0,
    },
  ];

  return (
    <div
      aria-label="Conversion reconciliation summary"
      className="bg-slate-200 border border-slate-200 rounded-lg overflow-hidden grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[0.78fr_0.95fr_1fr_1.48fr_1fr] gap-px"
    >
      {items.map((item, index) => (
        <div
          key={item.label}
          className={`bg-white px-4 py-3.5 ${index === 4 ? 'col-span-2 sm:col-span-1' : ''}`}
        >
          <p className="text-xs font-medium text-slate-500">{item.label}</p>
          <p
            className={`mt-1 font-mono text-lg font-semibold tabular-nums tracking-tight whitespace-nowrap ${
              item.negative ? 'text-rose-700' : 'text-slate-900'
            }`}
          >
            {item.value}
          </p>
          {item.hint && (
            <p className="mt-0.5 text-[11px] font-mono text-slate-500 tabular-nums leading-relaxed">
              {item.hint}
            </p>
          )}
          {item.hintTokens && (
            <div className="mt-0.5 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] font-mono text-slate-500 tabular-nums leading-relaxed">
              {item.hintTokens.map((token) => (
                <span key={token} className="whitespace-nowrap">
                  {token}
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
