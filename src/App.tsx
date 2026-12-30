import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Info, RotateCcw } from 'lucide-react';
import { Header, type WorkspaceTab } from './components/Header';
import { UploadZone } from './components/UploadZone';
import { SummaryStrip } from './components/SummaryStrip';
import { LedgerTable } from './components/LedgerTable';
import { AuditDrawer } from './components/AuditDrawer';
import { PrivacyDrawer } from './components/PrivacyDrawer';
import { Footer } from './components/Footer';
import { FieldMappingView } from './components/FieldMappingView';
import {
  buildOutputFilename,
  convertAccountingCsv,
  serializeLedgerToCsv,
  type ConversionResult,
  type GroupedLedgerRow,
} from './utils/csvEngine';

const SAMPLE_CSV_URL = `${import.meta.env.BASE_URL}sample_invoices.csv`;
const SAMPLE_FILENAME = 'sample_invoices.csv';

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('converter');
  const [sourceName, setSourceName] = useState<string>('');
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [error, setError] = useState<{ message: string; missingColumns?: string[] } | null>(null);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [selectedRow, setSelectedRow] = useState<GroupedLedgerRow | null>(null);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const processCsvText = useCallback((text: string, filename: string) => {
    const outcome = convertAccountingCsv(text);
    if (!outcome.ok) {
      setError({ message: outcome.error, missingColumns: outcome.missingColumns });
      setResult(null);
      setSourceName('');
      setSelectedRow(null);
      return;
    }

    setError(null);
    setResult(outcome);
    setSourceName(filename);
    setSelectedRow(null);
    setActiveTab('converter');
  }, []);

  const handleFileSelected = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        processCsvText(text, file.name);
      };
      reader.onerror = () => {
        setError({ message: 'Could not read the selected file. Please try again.' });
      };
      reader.readAsText(file, 'utf-8');
    },
    [processCsvText],
  );

  const handleLoadSample = useCallback(async () => {
    setIsLoadingSample(true);
    setError(null);
    try {
      const response = await fetch(SAMPLE_CSV_URL);
      if (!response.ok) {
        throw new Error(`Failed to fetch sample CSV (${response.status}).`);
      }
      const text = await response.text();
      processCsvText(text, SAMPLE_FILENAME);
    } catch (err) {
      setError({
        message: err instanceof Error ? err.message : 'Unable to load the sample CSV file.',
      });
    } finally {
      setIsLoadingSample(false);
    }
  }, [processCsvText]);

  const handleReset = useCallback(() => {
    setResult(null);
    setSourceName('');
    setError(null);
    setSelectedRow(null);
    setActiveTab('converter');
  }, []);

  const handleDownload = useCallback(() => {
    if (!result) return;
    const csvOutput = serializeLedgerToCsv(result.rows);
    const blob = new Blob([csvOutput], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const outputName = buildOutputFilename(sourceName);

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = outputName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    setToast(`Downloaded ${outputName} (${result.rows.length} rows)`);
  }, [result, sourceName]);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        hasData={Boolean(result)}
        onDownload={handleDownload}
      />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 pb-12">
        {activeTab === 'mapping' ? (
          <FieldMappingView />
        ) : !result ? (
          <UploadZone
            onFileSelected={handleFileSelected}
            onLoadSample={handleLoadSample}
            isLoadingSample={isLoadingSample}
            error={error}
          />
        ) : (
          <div className="pt-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-xl font-semibold tracking-tight text-slate-900 truncate">
                  {sourceName}
                </h1>
                <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.detectedColumns} input columns mapped to 11 output columns · grouped by
                  Invoice Number, HSN, and GST Rate
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Upload New File</span>
              </button>
            </div>

            <SummaryStrip totals={result.totals} />

            {result.warnings.length > 0 && (
              <div
                aria-label="Processing notes"
                className="rounded-md border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5"
              >
                <Info className="w-4 h-4 mt-0.5 text-amber-700 shrink-0" aria-hidden="true" />
                <ul className="space-y-1">
                  {result.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            <LedgerTable
              rows={result.rows}
              selectedRowId={selectedRow?.id ?? null}
              onSelectRow={setSelectedRow}
            />
          </div>
        )}
      </main>

      <Footer
        onOpenPrivacy={() => {
          setSelectedRow(null);
          setIsPrivacyOpen(true);
        }}
      />

      <AuditDrawer row={selectedRow} onClose={() => setSelectedRow(null)} />
      <PrivacyDrawer isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
