/**
 * DiagnosticsButton — dev-only "copy diagnostics" affordance (MM-3).
 *
 * Copies a redacted diagnostics bundle (app version, current view, recent
 * logs, uncaught errors, environment hints) to the clipboard so a maintainer
 * can paste it to an AI agent. See UI-STANDARDS.md → "Diagnostics affordance"
 * and DEV-INFRASTRUCTURE.md → "Maintainer diagnostics".
 *
 * Behaviour:
 *   - Hidden in production (`import.meta.env.DEV` gate). Production exposure
 *     would need an explicit opt-in plus a redaction review.
 *   - Carbon-style icon button, ≥ 44×44 CSS px, visible focus ring, keyboard
 *     operable, tooltip/accessible-name "Copy diagnostics".
 *   - Announces success/failure via a toast (never colour-only, never silent).
 */

import { useCallback, useState } from 'react';
import { ClipboardCopy, Check } from 'lucide-react';
import { formatDiagnostics } from '../lib/logger';
import type { ToastVariant } from './Toast';

export interface DiagnosticsButtonProps {
  /** Current app view, e.g. 'upload' | 'player'. */
  view: string;
  /** Notify the user of the copy result (wired to the toast system). */
  onNotify: (variant: ToastVariant, message: string) => void;
}

export function DiagnosticsButton({ view, onNotify }: DiagnosticsButtonProps) {
  const [justCopied, setJustCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    const bundle = formatDiagnostics({ view });
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(bundle);
      } else {
        // Fallback for insecure contexts / older Safari
        const ta = document.createElement('textarea');
        ta.value = bundle;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setJustCopied(true);
      window.setTimeout(() => setJustCopied(false), 1500);
      onNotify('success', 'Diagnostics copied (redacted bundle)');
    } catch {
      onNotify('error', 'Could not copy diagnostics to the clipboard');
    }
  }, [view, onNotify]);

  // Dev-only affordance — never rendered in a production build.
  if (!import.meta.env.DEV) return null;

  return (
    <button
      onClick={handleCopy}
      aria-label="Copy diagnostics"
      title="Copy diagnostics (redacted) for an AI agent"
      className="
        flex items-center justify-center gap-1
        text-xs text-cap-muted hover:text-cap-text
        bg-cap-panel/80 hover:bg-cap-panel
        px-2 py-1 rounded border border-cap-border/50
        transition-colors min-h-[44px] min-w-[44px]
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cap-text
      "
    >
      {justCopied ? <Check size={14} className="text-cap-green" aria-hidden="true" /> : <ClipboardCopy size={14} aria-hidden="true" />}
      <span className="hidden sm:inline">{justCopied ? 'Copied' : 'Diagnostics'}</span>
    </button>
  );
}
