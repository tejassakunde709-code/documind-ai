import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { SummaryResponse } from "../types";
import { api } from "../api/client";

interface Props {
  documentId: string;
  filename: string;
  onClose: () => void;
}

export default function SummaryModal({ documentId, filename, onClose }: Props) {
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .summarizeDocument(documentId)
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message || "Failed to generate summary.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backdropFilter: "blur(4px)", backgroundColor: "rgba(25,28,29,0.4)" }}
      onClick={onClose}
    >
      <div
        className="bg-surface-container-lowest w-full max-w-2xl max-h-[85vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-outline-variant"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-container-padding py-stack-md border-b border-outline-variant flex justify-between items-center bg-surface-bright">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="material-symbols-outlined text-primary flex-shrink-0"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              auto_awesome
            </span>
            <h2 className="font-headline-md text-headline-md text-on-surface truncate">
              Summary: {filename}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-surface-container rounded-full transition-colors flex-shrink-0"
          >
            <span className="material-symbols-outlined text-on-surface-variant">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-container-padding py-stack-lg space-y-stack-lg">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <span className="material-symbols-outlined text-primary text-[32px] animate-spin">
                progress_activity
              </span>
              <p className="text-body-md text-on-surface-variant">
                Summarizing document — this may take a moment for longer PDFs...
              </p>
            </div>
          )}

          {error && (
            <div className="bg-error-container text-on-error-container text-body-md p-3 rounded-lg">
              {error}
            </div>
          )}

          {summary && !loading && (
            <>
              <section>
                <h3 className="font-label-md text-label-md text-primary uppercase tracking-wider mb-stack-sm">
                  Executive Overview
                </h3>
                <div className="text-body-lg text-on-surface leading-relaxed markdown-content">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {summary.executive_overview}
                  </ReactMarkdown>
                </div>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-stack-lg">
                <section className="bg-surface-container-low p-stack-md rounded-xl border border-outline-variant">
                  <h3 className="font-label-md text-label-md text-primary uppercase tracking-wider mb-stack-md flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">list_alt</span>
                    Main Topics
                  </h3>
                  <ul className="space-y-stack-sm">
                    {summary.main_topics.map((t, i) => (
                      <li key={i} className="flex items-start gap-2 font-body-md text-body-md text-on-surface">
                        <span className="text-primary mt-1">•</span>
                        {t}
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="bg-surface-container-low p-stack-md rounded-xl border border-outline-variant">
                  <h3 className="font-label-md text-label-md text-primary uppercase tracking-wider mb-stack-md flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">priority_high</span>
                    Key Points
                  </h3>
                  <ul className="space-y-stack-sm">
                    {summary.key_points.map((p, i) => (
                      <li key={i} className="flex items-start gap-2 font-body-md text-body-md text-on-surface">
                        <span className="text-secondary mt-1">•</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              {summary.page_citations.length > 0 && (
                <section>
                  <h3 className="font-label-md text-label-md text-primary uppercase tracking-wider mb-stack-sm">
                    Page Citations
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {summary.page_citations.map((pc, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 bg-secondary-fixed text-on-secondary-fixed font-label-md text-label-md rounded-full border border-outline-variant"
                      >
                        Page {pc.page_number}: {pc.label}
                      </span>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        <div className="px-container-padding py-stack-md bg-surface-container-lowest border-t border-outline-variant flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg border border-outline-variant text-on-surface-variant font-label-md text-label-md hover:bg-surface-container transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}