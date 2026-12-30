interface FooterProps {
  onOpenPrivacy: () => void;
}

export function Footer({ onOpenPrivacy }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              Powered by{' '}
              <a
                href="https://goyanitech.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-slate-900 hover:text-teal-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
              >
                Goyani Tech
              </a>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-slate-500">Web, Mobile &amp; Software Solutions</span>
            <span aria-hidden="true" className="text-slate-300 hidden sm:inline">
              ·
            </span>
            <span className="text-slate-500">© {year} Goyani Tech</span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="font-medium text-slate-600 hover:text-teal-700 underline underline-offset-4 decoration-slate-300 hover:decoration-teal-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
            >
              Privacy
            </button>
            <a
              href="https://goyanitech.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-500 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
            >
              goyanitech.com
            </a>
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-slate-500 border-t border-slate-100 pt-2.5">
          Disclaimer: Keep your sensitive financial information private and do not share your CSV
          files or exported records with others. Verify all calculated figures before filing or
          official use.
        </p>
      </div>
    </footer>
  );
}
