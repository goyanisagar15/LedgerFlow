import { useEffect } from 'react';
import { X } from 'lucide-react';

interface PrivacyDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRIVACY_SECTIONS = [
  {
    title: 'Local browser processing only',
    body: 'Every CSV file you upload is parsed, grouped, calculated, and exported directly inside your web browser. Your files and accounting records are never uploaded to, transmitted to, logged by, or stored on any server.',
  },
  {
    title: 'Keep your sensitive information private',
    body: 'You are solely responsible for protecting your own files and device. Avoid opening confidential financial records on public or shared computers, do not share raw or exported CSV files with untrusted parties, and delete temporary downloads when you are done.',
  },
  {
    title: 'No ownership & no responsibility',
    body: 'Goyani Tech does not own, access, collect, review, verify, or retain any data you process through this tool. We take no responsibility or liability of any kind—direct or indirect—for your uploaded data, output accuracy, tax classifications, rounding outcomes, accounting compliance, or any loss or issue arising from using this site. Always cross-check exported figures against your original records and consult a qualified accounting professional before filing.',
  },
  {
    title: 'Prepared with AI assistance',
    body: 'This web application has been prepared with the assistance of AI. While care has been taken to reflect the documented grouping and calculation rules, automated tools can contain defects or edge-case limitations. Independent verification is always recommended before relying on any output for business or statutory purposes.',
  },
  {
    title: 'Demo sample data',
    body: 'The built-in Load Sample CSV option uses entirely fictional demonstration data created solely to illustrate how grouping, tax-rate splitting, delivery charges, and credit notes work.',
  },
];

export function PrivacyDrawer({ isOpen, onClose }: PrivacyDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-drawer-title"
    >
      <div
        className="absolute inset-0 bg-slate-900/30 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-lg bg-white h-full border-l border-slate-200 flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="privacy-drawer-title" className="text-lg font-semibold text-slate-900">
              Privacy &amp; Disclaimer
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              ledgerflow.goyanitech.com · Client-side accounting utility
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy drawer"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {PRIVACY_SECTIONS.map((section) => (
            <section key={section.title} className="space-y-1.5">
              <h3 className="text-sm font-semibold text-slate-900">{section.title}</h3>
              <p className="text-sm leading-relaxed text-slate-600">{section.body}</p>
            </section>
          ))}

          <section className="pt-4 border-t border-slate-200 space-y-1 text-xs text-slate-500">
            <p>
              Hosted as a free utility powered by{' '}
              <a
                href="https://goyanitech.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-slate-900 hover:text-teal-700 underline underline-offset-2"
              >
                Goyani Tech
              </a>
              .
            </p>
            <p>By using this tool, you acknowledge and accept this privacy notice and disclaimer.</p>
          </section>
        </div>
      </aside>
    </div>
  );
}
