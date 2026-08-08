import { useEffect, useState } from "react";
import type { CompareResponse } from "../types";
import { api } from "../api/client";

interface Props {
  documentIdA: string;
  documentIdB: string;
  onClose: () => void;
}

const CATEGORY_META = {
  similarity: { label: "Similarities", icon: "check_circle", colorClass: "text-primary" },
  difference: { label: "Differences", icon: "swap_horiz", colorClass: "text-tertiary" },
  contradiction: {
    label: "Contradictions",
    icon: "warning",
    colorClass: "text-error",
    rowClass: "bg-error-container/20 hover:bg-error-container/30",
  },
  structural: { label: "Structural", icon: "account_tree", colorClass: "text-on-surface-variant" },
} as const;

export default function CompareView({ documentIdA, documentIdB, onClose }: Props) {
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .compareDocuments(documentIdA, documentIdB)
      .then((data) => {
        if (!cancelled) setResult(data);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message || "Failed to compare documents.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [documentIdA, documentIdB]);

  useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8"
      style={{ backdropFilter: "blur(8px)", backgroundColor: "rgba(25,28,29,0.4)" }}
      onClick={onClose}
    >
      <div
        className="bg-surface-container-lowest w-full max-w-6xl max-h-[90vh] rounded-xl shadow-2xl flex flex-col border border-outline-variant overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between bg-surface-bright">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-primary-container/10 flex items-center justify-center text-primary flex-shrink-0">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
                compare
              </span>
            </div>
            <div className="min-w-0">
              <h2 className="font-headline-md text-headline-md text-on-surface">Compare View</h2>
              <p className="font-label-md text-label-md text-on-surface-variant">
                AI-generated structural cross-analysis
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-surface-container-high transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-auto custom-scrollbar p-6">
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <span className="material-symbols-outlined text-primary text-[32px] animate-spin">
                progress_activity
              </span>
              <p className="text-body-md text-on-surface-variant">Comparing documents...</p>
            </div>
          )}

          {error && (
            <div className="bg-error-container text-on-error-container text-body-md p-3 rounded-lg">
              {error}
            </div>
          )}

          {result && !loading && (
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="w-48 bg-primary-container text-on-primary-container p-4 rounded-tl-xl text-left font-label-md text-label-md uppercase tracking-wider">
                    Analysis Metric
                  </th>
                  <th className="bg-primary text-on-primary p-4 border-x border-primary-container text-left font-headline-md text-headline-md truncate">
                    {result.doc_a_filename}
                  </th>
                  <th className="bg-primary text-on-primary p-4 rounded-tr-xl text-left font-headline-md text-headline-md truncate">
                    {result.doc_b_filename}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {result.rows.map((row, i) => {
                  const meta = CATEGORY_META[row.category];
                  return (
                    <tr
                      key={i}
                      className={"group transition-colors " + ("rowClass" in meta ? meta.rowClass : "hover:bg-surface-container-low")}
                    >
                      <td className={"p-5 font-bold flex items-start gap-2 " + meta.colorClass}>
                        <span className="material-symbols-outlined text-[20px]">{meta.icon}</span>
                        <span className="font-label-md text-label-md">{meta.label}</span>
                      </td>
                      <td className="p-5 font-body-md text-body-md text-on-surface align-top">
                        {row.doc_a_text}
                        {row.doc_a_page && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-primary-fixed text-on-primary-fixed-variant text-[10px] font-bold ml-1">
                            [p. {row.doc_a_page}]
                          </span>
                        )}
                      </td>
                      <td className="p-5 font-body-md text-body-md text-on-surface align-top">
                        {row.doc_b_text}
                        {row.doc_b_page && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-primary-fixed text-on-primary-fixed-variant text-[10px] font-bold ml-1">
                            [p. {row.doc_b_page}]
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {result && (
          <div className="px-6 py-4 border-t border-outline-variant bg-surface-container-low flex justify-between items-center">
            <div className="flex items-center gap-4 text-on-surface-variant">
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-error"></span>
                <span className="font-label-md text-label-md">
                  {result.contradiction_count} Contradiction{result.contradiction_count !== 1 ? "s" : ""} found
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-tertiary"></span>
                <span className="font-label-md text-label-md">{result.difference_count} Differences</span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="px-6 py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md shadow-sm hover:shadow-md transition-all"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}