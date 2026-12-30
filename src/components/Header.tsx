import { Download } from 'lucide-react';

export type WorkspaceTab = 'converter' | 'mapping';

interface HeaderProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  hasData: boolean;
  onDownload: () => void;
}

export function Header({ activeTab, onTabChange, hasData, onDownload }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2.5 sm:gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onTabChange('converter');
          }}
          className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
        >
          LedgerFlow<span className="hidden sm:inline"> CSV</span>
        </a>

        <nav aria-label="Primary navigation" className="flex items-center gap-4 sm:gap-7">
          <button
            type="button"
            onClick={() => onTabChange('converter')}
            className={`relative py-2 text-[13px] sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded ${
              activeTab === 'converter'
                ? 'text-slate-900'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Converter
            {activeTab === 'converter' && (
              <span
                aria-hidden="true"
                className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-teal-700"
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => onTabChange('mapping')}
            className={`relative py-2 text-[13px] sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded ${
              activeTab === 'mapping'
                ? 'text-slate-900'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Field Mapping
            {activeTab === 'mapping' && (
              <span
                aria-hidden="true"
                className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-teal-700"
              />
            )}
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onDownload}
            disabled={!hasData}
            aria-label="Download CSV"
            className={`inline-flex items-center justify-center gap-2 px-2.5 sm:px-4 py-2 text-sm font-medium rounded-md whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 ${
              hasData
                ? 'bg-teal-700 text-white hover:bg-teal-800 cursor-pointer'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Download CSV</span>
          </button>
        </div>
      </div>
    </header>
  );
}
