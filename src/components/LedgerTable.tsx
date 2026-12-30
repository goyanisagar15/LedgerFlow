import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, Search, X } from 'lucide-react';
import {
  formatDisplayAmount,
  formatRate,
  type GroupedLedgerRow,
} from '../utils/csvEngine';

type RowFilter = 'all' | 'invoices' | 'credit-notes';

type SortKey =
  | 'date'
  | 'invoiceNumber'
  | 'gstin'
  | 'hsn'
  | 'taxableValue'
  | 'rate'
  | 'sgst'
  | 'cgst'
  | 'igst'
  | 'stateName'
  | 'totalInvoice';

type SortDirection = 'asc' | 'desc';

interface ColumnDef {
  key: SortKey;
  label: string;
  align: 'left' | 'right';
}

const COLUMNS: ColumnDef[] = [
  { key: 'date', label: 'DATE', align: 'left' },
  { key: 'invoiceNumber', label: 'INVOICE NUMBER', align: 'left' },
  { key: 'gstin', label: 'GST IN', align: 'left' },
  { key: 'hsn', label: 'HSN', align: 'left' },
  { key: 'taxableValue', label: 'TAXABLE VALUE', align: 'right' },
  { key: 'rate', label: 'RATE', align: 'right' },
  { key: 'sgst', label: 'SGST', align: 'right' },
  { key: 'cgst', label: 'CGST', align: 'right' },
  { key: 'igst', label: 'IGST', align: 'right' },
  { key: 'stateName', label: 'STATE NAME', align: 'left' },
  { key: 'totalInvoice', label: 'TOTAL INVOICE', align: 'right' },
];

interface LedgerTableProps {
  rows: GroupedLedgerRow[];
  selectedRowId: string | null;
  onSelectRow: (row: GroupedLedgerRow) => void;
}

export function LedgerTable({ rows, selectedRowId, onSelectRow }: LedgerTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<RowFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>('asc');

  const counts = useMemo(() => {
    let creditNotes = 0;
    for (const r of rows) {
      if (r.isCreditNote) creditNotes++;
    }
    return {
      all: rows.length,
      invoices: rows.length - creditNotes,
      creditNotes,
    };
  }, [rows]);

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (filter === 'invoices' && row.isCreditNote) return false;
      if (filter === 'credit-notes' && !row.isCreditNote) return false;
      if (!q) return true;
      return (
        row.invoiceNumber.toLowerCase().includes(q) ||
        row.hsn.toLowerCase().includes(q) ||
        row.gstin.toLowerCase().includes(q) ||
        row.stateName.toLowerCase().includes(q) ||
        row.date.toLowerCase().includes(q)
      );
    });

    if (!sortKey) return filtered;

    const copy = [...filtered];
    copy.sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      let cmp = 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        cmp = valA - valB;
      } else {
        cmp = String(valA).localeCompare(String(valB), undefined, {
          numeric: true,
          sensitivity: 'base',
        });
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [rows, filter, searchQuery, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="relative w-full md:max-w-sm">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search invoice number, HSN, GSTIN, or state"
            placeholder="Search invoice, HSN, or state…"
            className="w-full h-9 pl-9 pr-8 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between md:justify-end gap-3">
          <div
            role="group"
            aria-label="Filter by document type"
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200"
          >
            {(
              [
                { id: 'all', label: `All (${counts.all})` },
                { id: 'invoices', label: `Invoices (${counts.invoices})` },
                { id: 'credit-notes', label: `Credit Notes (${counts.creditNotes})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={filter === opt.id}
                onClick={() => setFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  filter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
            Showing {visibleRows.length} of {rows.length}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto max-h-[62vh]">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200">
            <tr>
              {COLUMNS.map((col) => {
                const isSorted = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-3 py-2.5 text-[11px] font-semibold tracking-wider text-slate-600 whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded ${
                        col.align === 'right' ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      {isSorted ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="w-3 h-3 text-teal-700 shrink-0" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="w-3 h-3 text-teal-700 shrink-0" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  </th>
                );
              })}
              <th scope="col" className="w-9 px-2 py-2.5">
                <span className="sr-only">Inspect</span>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={12}
                  className="px-4 py-12 text-center text-sm text-slate-500"
                >
                  No grouped rows match your current search or filter.
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => {
                const isSelected = selectedRowId === row.id;
                return (
                  <tr
                    key={row.id}
                    className={`group h-10 transition-colors ${
                      isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-3 py-2 text-xs font-mono text-slate-700 whitespace-nowrap tabular-nums">
                      {row.date || '—'}
                    </td>
                    <td className="px-3 py-2 text-xs font-mono font-medium text-slate-900 whitespace-nowrap">
                      {row.invoiceNumber}
                    </td>
                    <td className="px-3 py-2 text-xs font-mono text-slate-600 whitespace-nowrap">
                      {row.gstin || '—'}
                    </td>
                    <td className="px-3 py-2 text-xs font-mono text-slate-700 whitespace-nowrap">
                      {row.hsn || <span className="text-amber-700 font-sans">Blank</span>}
                    </td>
                    <td
                      className={`px-3 py-2 text-xs font-mono text-right whitespace-nowrap tabular-nums ${
                        row.taxableValue < 0 ? 'text-rose-700' : 'text-slate-900'
                      }`}
                    >
                      {formatDisplayAmount(row.taxableValue)}
                    </td>
                    <td className="px-3 py-2 text-xs font-mono text-right text-slate-700 whitespace-nowrap tabular-nums">
                      {formatRate(row.rate)}
                    </td>
                    <td
                      className={`px-3 py-2 text-xs font-mono text-right whitespace-nowrap tabular-nums ${
                        row.sgst < 0 ? 'text-rose-700' : 'text-slate-700'
                      }`}
                    >
                      {formatDisplayAmount(row.sgst)}
                    </td>
                    <td
                      className={`px-3 py-2 text-xs font-mono text-right whitespace-nowrap tabular-nums ${
                        row.cgst < 0 ? 'text-rose-700' : 'text-slate-700'
                      }`}
                    >
                      {formatDisplayAmount(row.cgst)}
                    </td>
                    <td
                      className={`px-3 py-2 text-xs font-mono text-right whitespace-nowrap tabular-nums ${
                        row.igst < 0 ? 'text-rose-700' : 'text-slate-700'
                      }`}
                    >
                      {formatDisplayAmount(row.igst)}
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-700 whitespace-nowrap">
                      {row.stateName || '—'}
                    </td>
                    <td
                      className={`px-3 py-2 text-xs font-mono font-semibold text-right whitespace-nowrap tabular-nums ${
                        row.totalInvoice < 0 ? 'text-rose-700' : 'text-slate-900'
                      }`}
                    >
                      {formatDisplayAmount(row.totalInvoice)}
                    </td>
                    <td className="px-2 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectRow(row)}
                        aria-label={`Inspect ${row.invoiceNumber} HSN ${row.hsn || 'blank'} rate ${formatRate(row.rate)} (${row.sourceRows.length} source row${row.sourceRows.length > 1 ? 's' : ''})`}
                        className="inline-flex items-center justify-center w-7 h-7 rounded text-slate-400 hover:text-teal-700 hover:bg-teal-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                      >
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
        <span>
          Click any row arrow to inspect the original line items merged into that accounting entry.
        </span>
        <span className="font-mono tabular-nums">11 output columns · rounded to 2 decimals</span>
      </div>
    </div>
  );
}
