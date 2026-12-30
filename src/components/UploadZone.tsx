import { useRef, useState } from 'react';
import { AlertCircle, FileSpreadsheet, Upload } from 'lucide-react';

interface UploadZoneProps {
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  isLoadingSample: boolean;
  error: { message: string; missingColumns?: string[] } | null;
}

export function UploadZone({
  onFileSelected,
  onLoadSample,
  isLoadingSample,
  error,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFileSelected(files[0]);
  };

  return (
    <section className="max-w-3xl mx-auto pt-8 sm:pt-14 pb-12">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
          Group raw invoice CSVs into a GST-ready ledger
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
          Upload your order export CSV to combine line items by Invoice Number, HSN, and GST Rate,
          sum taxable and tax columns, drop unmapped fields, and export a clean 11-column sheet.
          Everything runs privately in your browser.
        </p>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-lg border border-dashed p-8 sm:p-12 text-center transition-colors duration-150 ${
          isDragging
            ? 'border-teal-600 bg-teal-50/50'
            : 'border-slate-300 bg-white hover:border-slate-400'
        }`}
      >
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-slate-100 text-slate-700">
          <Upload className="w-5 h-5" aria-hidden="true" />
        </div>

        <h2 className="text-base font-semibold text-slate-900">
          Drop your invoice CSV here
        </h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Standard comma-separated exports (.csv) with invoice, HSN, taxable, and GST columns
        </p>

        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          aria-label="Upload invoice CSV file"
          className="sr-only"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Choose CSV File</span>
          </button>

          <button
            type="button"
            onClick={onLoadSample}
            disabled={isLoadingSample}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isLoadingSample ? 'Loading Sample…' : 'Load Sample CSV'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-md border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-900"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 text-rose-700 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-medium">{error.message}</p>
              {error.missingColumns && error.missingColumns.length > 0 && (
                <p className="mt-1 font-mono text-xs text-rose-800 break-words">
                  Missing: {error.missingColumns.join(', ')}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
        <div>
          <p className="font-semibold text-slate-900">01. Grouping key</p>
          <p className="mt-1 text-slate-600 leading-relaxed">
            Combines line items matching the same Invoice Number, HSN, and GST Rate.
          </p>
        </div>
        <div>
          <p className="font-semibold text-slate-900">02. Totals &amp; rounding</p>
          <p className="mt-1 text-slate-600 leading-relaxed">
            Sums product and shipping amounts with blank cells treated as zero, rounded to 2 decimals.
          </p>
        </div>
        <div>
          <p className="font-semibold text-slate-900">03. Clean 11-column export</p>
          <p className="mt-1 text-slate-600 leading-relaxed">
            Drops all unmapped fields and computes Total Invoice from Taxable Value plus GST.
          </p>
        </div>
      </div>
    </section>
  );
}
