import { useState, useEffect, useRef } from "react";
import Sidebar from "./components/Sidebar";
import ChatPanel from "./components/ChatPanel";
import ConversationHistory from "./components/ConversationHistory";
import SummaryModal from "./components/SummaryModal";
import CompareView from "./components/CompareView";
import { api } from "./api/client";
import type { DocumentItem, ChatMessage } from "./types";

function App() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  const [summaryTarget, setSummaryTarget] = useState<{ id: string; filename: string } | null>(null);
  const [compareTarget, setCompareTarget] = useState<{ a: string; b: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    refreshDocuments();
  }, []);

  async function refreshDocuments() {
    try {
      const docs = await api.listDocuments();
      setDocuments(docs);
    } catch (e: any) {
      setError(e.message);
    }
  }

  function triggerUpload() {
    fileInputRef.current?.click();
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setError(null);
    try {
      const result = await api.uploadDocuments(Array.from(files));
      if (result.errors && result.errors.length > 0) {
        setError(result.errors.join("; "));
      }
      await refreshDocuments();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function toggleDocSelection(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await api.deleteDocument(id);
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      await refreshDocuments();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function handleSend() {
    const question = input.trim();
    if (!question || isSending) return;

    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: "user", content: question };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsSending(true);
    setError(null);

    try {
      const result = await api.sendChat(question, selectedIds, conversationId);
      setConversationId(result.conversation_id);
      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: result.answer,
        sources: result.sources,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setHistoryRefreshKey((k) => k + 1);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsSending(false);
    }
  }

  function startNewChat() {
    setMessages([]);
    setConversationId(null);
  }

  async function handleSelectConversation(id: string) {
    try {
      const convo = await api.getConversation(id);
      setConversationId(convo.id);
      setSelectedIds(convo.document_ids || []);
      const loadedMessages: ChatMessage[] = (convo.messages || []).map((m: any) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        sources: m.sources_json ? JSON.parse(m.sources_json) : undefined,
      }));
      setMessages(loadedMessages);
    } catch (e: any) {
      setError(e.message);
    }
  }

  function openSummary(id: string, filename: string) {
    setSummaryTarget({ id, filename });
  }

  function openCompare() {
    if (selectedIds.length !== 2) {
      setError("Select exactly two documents to compare.");
      return;
    }
    setCompareTarget({ a: selectedIds[0], b: selectedIds[1] });
  }

  return (
    <div className="bg-background text-on-background h-screen flex overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        multiple
        hidden
        onChange={handleFileSelect}
      />

      <Sidebar
        documents={documents}
        selectedIds={selectedIds}
        isUploading={isUploading}
        onUploadClick={triggerUpload}
        onToggleSelect={toggleDocSelection}
        onDelete={handleDelete}
        onSummarize={openSummary}
        onCompare={openCompare}
      />

      <ChatPanel
        messages={messages}
        input={input}
        isSending={isSending}
        error={error}
        selectedCount={selectedIds.length}
        onInputChange={setInput}
        onSend={handleSend}
        onNewChat={startNewChat}
      />

      <ConversationHistory
        activeConversationId={conversationId}
        onSelectConversation={handleSelectConversation}
        refreshKey={historyRefreshKey}
      />

      {summaryTarget && (
        <SummaryModal
          documentId={summaryTarget.id}
          filename={summaryTarget.filename}
          onClose={() => setSummaryTarget(null)}
        />
      )}

      {compareTarget && (
        <CompareView
          documentIdA={compareTarget.a}
          documentIdB={compareTarget.b}
          onClose={() => setCompareTarget(null)}
        />
      )}
    </div>
  );
}

export default App;