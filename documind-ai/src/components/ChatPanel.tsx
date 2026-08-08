import { useRef, useEffect, createElement } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ChatMessage } from "../types";
import { api } from "../api/client";

interface Props {
  messages: ChatMessage[];
  input: string;
  isSending: boolean;
  error: string | null;
  selectedCount: number;
  onInputChange: (value: string) => void;
  onSend: () => void;
  onNewChat: () => void;
}

export default function ChatPanel({
  messages,
  input,
  isSending,
  error,
  selectedCount,
  onInputChange,
  onSend,
  onNewChat,
}: Props) {
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  }

  function renderSourceLink(sourceDocId: string, filename: string, pageNumber: number, index: number) {
    const fileUrl = api.getDocumentFileUrl(sourceDocId) + "#page=" + pageNumber;
    const label = "[" + filename + " - p. " + pageNumber + "]";
    return createElement(
      "a",
      {
        key: index,
        href: fileUrl,
        target: "_blank",
        rel: "noreferrer",
        className:
          "inline-flex items-center gap-1.5 bg-primary-fixed/20 text-on-primary-fixed-variant px-2 py-1 rounded-full text-[11px] font-medium hover:bg-primary-fixed/40 transition-colors border border-primary/10",
      },
      label
    );
  }

  return (
    <main className="flex-1 flex flex-col min-w-0 bg-surface-container-low">
      <header className="h-16 flex-shrink-0 border-b border-outline-variant bg-surface-bright flex items-center justify-between px-container-padding shadow-sm">
        <h2 className="font-headline-md text-headline-md font-bold text-primary">DocuMind AI</h2>
        <button
          onClick={onNewChat}
          className="bg-primary text-on-primary px-4 py-2 rounded-lg font-label-md hover:brightness-110 transition-all"
        >
          New Chat
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-container-padding flex flex-col gap-stack-lg max-w-3xl mx-auto w-full">
        {messages.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <span className="material-symbols-outlined text-[80px] text-primary/30 mb-stack-md">auto_awesome</span>
            <h1 className="font-headline-lg text-headline-lg text-on-surface mb-stack-sm">
              Ask anything about your documents
            </h1>
            <p className="text-body-lg text-on-surface-variant">
              {selectedCount === 0
                ? "Select one or more documents from the library to get started."
                : selectedCount + " document(s) selected. Ask a question below."}
            </p>
          </div>
        )}

        {messages.map((msg) => {
          if (msg.role === "user") {
            return (
              <div key={msg.id} className="flex flex-col items-end gap-2">
                <div className="max-w-[80%] bg-surface-container-lowest border border-primary/20 rounded-2xl rounded-tr-none p-4 shadow-sm">
                  <p className="text-body-lg text-on-surface">{msg.content}</p>
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="flex flex-col items-start gap-2">
              <div className="flex gap-3 max-w-[90%]">
                <div className="w-8 h-8 rounded-lg bg-primary flex-shrink-0 flex items-center justify-center">
                  <span className="material-symbols-outlined text-on-primary text-[18px]">smart_toy</span>
                </div>
                <div className="flex flex-col gap-3">
                  <div className="bg-surface-container-low rounded-2xl rounded-tl-none p-4 shadow-sm border border-outline-variant/30">
                    <div className="text-body-lg text-on-surface leading-relaxed markdown-content">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  </div>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="bg-surface-container/50 rounded-xl p-3 border border-outline-variant/20">
                      <p className="font-label-md text-on-surface-variant mb-2">
                        Sources ({msg.sources.length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {msg.sources.map((s, i) =>
                          renderSourceLink(s.document_id, s.filename, s.page_number, i)
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-surface-container flex-shrink-0 flex items-center justify-center">
              <span className="material-symbols-outlined text-on-surface-variant text-[18px]">smart_toy</span>
            </div>
            <div className="bg-surface-container-low rounded-2xl rounded-tl-none py-2 px-4 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-on-surface-variant rounded-full animate-pulse" />
              <span className="w-1.5 h-1.5 bg-on-surface-variant rounded-full animate-pulse" />
              <span className="w-1.5 h-1.5 bg-on-surface-variant rounded-full animate-pulse" />
            </div>
          </div>
        )}

        {error && (
          <div className="bg-error-container text-on-error-container text-body-md p-3 rounded-lg">
            {error}
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      <div className="p-container-padding flex-shrink-0">
        <div className="max-w-3xl mx-auto relative">
          <div className="flex items-end gap-3 bg-surface-container-lowest border border-outline rounded-2xl p-3 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-all shadow-lg">
            <textarea
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question about your selected documents..."
              rows={1}
              className="flex-1 bg-transparent border-none focus:ring-0 text-body-lg resize-none py-2 placeholder:text-on-surface-variant/50"
            />
            <button
              onClick={onSend}
              disabled={isSending || !input.trim()}
              className="bg-primary text-on-primary w-10 h-10 rounded-xl flex items-center justify-center hover:brightness-110 transition-all disabled:opacity-50"
            >
              <span className="material-symbols-outlined">send</span>
            </button>
          </div>
          <p className="text-[10px] text-center text-on-surface-variant/60 mt-2">
            DocuMind can make mistakes. Verify important information from the citations.
          </p>
        </div>
      </div>
    </main>
  );
}