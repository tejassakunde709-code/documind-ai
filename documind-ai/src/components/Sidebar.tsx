import type { DocumentItem } from "../types";

interface Props {
  documents: DocumentItem[];
  selectedIds: string[];
  isUploading: boolean;
  onUploadClick: () => void;
  onToggleSelect: (id: string) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  onSummarize: (id: string, filename: string) => void;
  onCompare: () => void;
}

export default function Sidebar({
  documents,
  selectedIds,
  isUploading,
  onUploadClick,
  onToggleSelect,
  onDelete,
  onSummarize,
  onCompare,
}: Props) {
  return (
    <aside className="w-[260px] h-full flex-shrink-0 border-r border-outline-variant bg-surface flex flex-col p-stack-md gap-stack-md">
      <div className="flex items-center gap-3 px-2 mb-2">
        <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
          <span className="material-symbols-outlined text-white text-[18px]">psychology</span>
        </div>
        <span className="font-display text-headline-md text-primary font-bold">DocuMind</span>
      </div>

      <button
        onClick={onUploadClick}
        disabled={isUploading}
        className="w-full bg-primary-container text-on-primary-container py-3 rounded-lg font-label-md flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        <span className="material-symbols-outlined">upload_file</span>
        {isUploading ? "Uploading..." : "Upload PDFs"}
      </button>

      <button
        onClick={onCompare}
        disabled={selectedIds.length !== 2}
        className="w-full border border-primary text-primary py-2.5 rounded-lg font-label-md flex items-center justify-center gap-2 hover:bg-primary/5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        title={selectedIds.length !== 2 ? "Select exactly 2 documents to compare" : "Compare selected documents"}
      >
        <span className="material-symbols-outlined text-[18px]">compare</span>
        Compare Selected
      </button>

      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-stack-sm">
        <h3 className="font-label-md text-on-surface-variant px-1 mt-2">Documents</h3>

        {documents.length === 0 && (
          <p className="text-[12px] text-on-surface-variant px-1 py-4 text-center">
            No documents yet. Upload a PDF to get started.
          </p>
        )}

        {documents.map((doc) => {
          const selected = selectedIds.includes(doc.id);
          return (
            <div
              key={doc.id}
              onClick={() => doc.status === "indexed" && onToggleSelect(doc.id)}
              className={`group flex items-center gap-3 p-3 rounded-xl transition-colors border cursor-pointer ${
                selected
                  ? "border-primary bg-primary-fixed/30"
                  : "border-outline-variant/30 bg-surface-container-lowest hover:bg-surface-container-high"
              }`}
            >
              <span className={`material-symbols-outlined ${selected ? "text-primary" : "text-on-surface-variant"}`}>
                article
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-body-md font-medium truncate">{doc.filename}</p>
                <p className="text-[10px] text-on-surface-variant">
                  {doc.status === "processing"
                    ? "Indexing..."
                    : doc.status === "failed"
                    ? "Failed"
                    : `${doc.page_count} pages`}
                </p>
              </div>
              {doc.status === "indexed" && selected && (
                <span className="material-symbols-outlined text-primary text-[18px]">check_circle</span>
              )}
              {doc.status === "processing" && (
                <span className="material-symbols-outlined text-primary text-[18px] animate-spin">progress_activity</span>
              )}
              {doc.status === "indexed" && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSummarize(doc.id, doc.filename);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-on-surface-variant hover:text-primary transition-opacity"
                  title="Summarize"
                >
                  <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                </button>
              )}
              <button
                onClick={(e) => onDelete(doc.id, e)}
                className="opacity-0 group-hover:opacity-100 text-on-surface-variant hover:text-error transition-opacity"
              >
                <span className="material-symbols-outlined text-[16px]">delete</span>
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}