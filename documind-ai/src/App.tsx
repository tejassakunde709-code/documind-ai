import { useState, useEffect, useRef } from "react";
import Sidebar from "./components/Sidebar";
import ChatPanel from "./components/ChatPanel";
import ConversationHistory from "./components/ConversationHistory";
import SummaryModal from "./components/SummaryModal";
import CompareView from "./components/CompareView";
import LoginScreen from "./components/LoginScreen";
import { api } from "./api/client";
import type { DocumentItem, ChatMessage } from "./types";

function App() {
  const [isAuthed, setIsAuthed] = useState<boolean>(!!localStorage.getItem("access_token"));
  const [authChecked, setAuthChecked] = useState(false);
  const [userEmail, setUserEmail] = useState<string>("");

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

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Verify any stored token is still valid before trusting it, and load the user's email
  useEffect(() => {
    if (!isAuthed) {
      setAuthChecked(true);
      return;
    }
    api
      .getCurrentUser()
      .then((user: any) => {
        setUserEmail(user.email ?? user.username ?? "");
        setAuthChecked(true);
      })
      .catch(() => {
        api.logout();
        setIsAuthed(false);
        setAuthChecked(true);
      });
  }, [isAuthed]);

  useEffect(() => {
    if (isAuthed && authChecked) {
      refreshDocuments();
    }
  }, [isAuthed, authChecked]);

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
      setIsHistoryOpen(false);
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

  function handleLogout() {
    api.logout();
    setIsAuthed(false);
    setUserEmail("");
    setDocuments([]);
    setMessages([]);
    setSelectedIds([]);
    setConversationId(null);
  }

  if (!authChecked) {
    return (
      <div className="bg-background text-on-background h-screen flex items-center justify-center">
        <p className="text-on-surface-variant">Loading...</p>
      </div>
    );
  }

  if (!isAuthed) {
    return <LoginScreen onSuccess={() => setIsAuthed(true)} />;
  }

  return (
    <div className="bg-background text-on-background h-screen flex flex-col md:flex-row overflow-hidden relative">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        multiple
        hidden
        onChange={handleFileSelect}
      />

      {/* Mobile drawer backdrop */}
      {(isSidebarOpen || isHistoryOpen) && (
        <div
          className="md:hidden fixed inset-0 bg-black/40 z-40"
          onClick={() => {
            setIsSidebarOpen(false);
            setIsHistoryOpen(false);
          }}
        />
      )}

      {/* Sidebar: drawer on mobile, static column on desktop */}
      <div
        className={
          "fixed md:static inset-y-0 left-0 z-50 md:z-auto h-full overflow-hidden transition-transform duration-200 md:translate-x-0 " +
          (isSidebarOpen ? "translate-x-0" : "-translate-x-full")
        }
      >
        <Sidebar
          documents={documents}
          selectedIds={selectedIds}
          isUploading={isUploading}
          onUploadClick={() => {
            triggerUpload();
            setIsSidebarOpen(false);
          }}
          onToggleSelect={toggleDocSelection}
          onDelete={handleDelete}
          onSummarize={(id, filename) => {
            openSummary(id, filename);
            setIsSidebarOpen(false);
          }}
          onCompare={() => {
            openCompare();
            setIsSidebarOpen(false);
          }}
        />
      </div>

      <ChatPanel
        messages={messages}
        input={input}
        isSending={isSending}
        error={error}
        selectedCount={selectedIds.length}
        currentUser={userEmail ? { email: userEmail } : null}
        onInputChange={setInput}
        onSend={handleSend}
        onNewChat={startNewChat}
        onOpenSidebar={() => setIsSidebarOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onLogout={handleLogout}
      />

      {/* History: drawer on mobile, static column on desktop */}
      <div
        className={
          "fixed md:static inset-y-0 right-0 z-50 md:z-auto transition-transform duration-200 md:translate-x-0 " +
          (isHistoryOpen ? "translate-x-0" : "translate-x-full")
        }
      >
        <ConversationHistory
          activeConversationId={conversationId}
          onSelectConversation={handleSelectConversation}
          refreshKey={historyRefreshKey}
        />
      </div>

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