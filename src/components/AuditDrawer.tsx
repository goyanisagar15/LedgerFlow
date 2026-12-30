import { useEffect } from 'react';
import { X } from 'lucide-react';
import {
  formatDisplayAmount,
  formatRate,
  type GroupedLedgerRow,
} from '../utils/csvEngine';

interface AuditDrawerProps {
  row: GroupedLedgerRow | null;
  onClose: () => void;
}

export function AuditDrawer({ row, onClose }: AuditDrawerProps) {
  useEffect(() => {
    if (!row) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [row, onClose]);

  if (!row) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-drawer-title"
    >
      <div
        className="absolute inset-0 bg-slate-900/30 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-xl bg-white h-full border-l border-slate-200 flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="audit-drawer-title"
              className="text-lg font-semibold text-slate-900 font-mono truncate"
            >
              {row.invoiceNumber}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {row.date || 'No date'} · HSN {row.hsn || 'Blank'} · Rate {formatRate(row.rate)} ·{' '}
              {row.stateName || 'No state'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspection drawer"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <p className="text-slate-500">Taxable Value</p>
            <p
              className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                row.taxableValue < 0 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {formatDisplayAmount(row.taxableValue)}
            </p>
          </div>
          <div>
            <p className="text-slate-500">GST (S + C + I)</p>
            <p
              className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                row.sgst + row.cgst + row.igst < 0 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {formatDisplayAmount(row.sgst + row.cgst + row.igst)}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Total Invoice</p>
            <p
              className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                row.totalInvoice < 0 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {formatDisplayAmount(row.totalInvoice)}
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Merged source rows ({row.sourceRows.length})
            </h3>
            {row.hasShippingRateFallback && (
              <span className="text-xs text-amber-800">
                Rate pulled from shipping tax column
              </span>
            )}
          </div>

          <div className="border border-slate-200 rounded-md divide-y divide-slate-200">
            {row.sourceRows.map((src) => {
              const lineTaxable = src.amountBeforeTax + src.shipAmountBeforeGst;
              const lineGst =
                src.sgst + src.cgst + src.igst + src.shipSgst + src.shipCgst + src.shipIgst;
              return (
                <div key={src.lineNumber} className="px-4 py-3 text-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 leading-snug">
                        {src.productName}
                      </p>
                      <p className="mt-1 text-slate-500 font-mono">
                        Line {src.lineNumber} · Rate {formatRate(src.effectiveRate)}
                        {src.rateSource === 'shipping' ? ' (ship rate)' : ''}
                        {src.status ? ` · ${src.status}` : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <p
                        className={`font-semibold ${
                          lineTaxable + lineGst < 0 ? 'text-rose-700' : 'text-slate-900'
                        }`}
                      >
                        {formatDisplayAmount(lineTaxable + lineGst)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Base {formatDisplayAmount(lineTaxable)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Tax {formatDisplayAmount(lineGst)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}
