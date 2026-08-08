import { useEffect, useState } from "react";
import type { Conversation } from "../types";
import { api } from "../api/client";

interface Props {
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  refreshKey: number; // bump this after sending a message to refresh the list
}

export default function ConversationHistory({
  activeConversationId,
  onSelectConversation,
  refreshKey,
}: Props) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .listConversations()
      .then((data) => {
        if (!cancelled) setConversations(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  async function handleDelete(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    await api.deleteConversation(id);
    setConversations((prev) => prev.filter((c) => c.id !== id));
  }

  function formatTime(iso: string) {
    const date = new Date(iso);
    const diffMs = Date.now() - date.getTime();
    const diffHrs = diffMs / (1000 * 60 * 60);
    if (diffHrs < 1) return "Just now";
    if (diffHrs < 24) return Math.floor(diffHrs) + "h ago";
    if (diffHrs < 48) return "Yesterday";
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  const filtered = conversations.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <aside className="w-[240px] flex-shrink-0 border-l border-outline-variant bg-surface flex flex-col p-stack-md gap-stack-md z-20">
      <div className="relative">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant">
          search
        </span>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-body-md focus:ring-1 focus:ring-primary focus:border-primary transition-all"
          placeholder="Search chats..."
          type="text"
        />
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-stack-sm">
        <div className="flex items-center justify-between px-1 mb-2">
          <h3 className="font-label-md text-label-md text-on-surface-variant">Past Chats</h3>
        </div>

        {loading && (
          <p className="text-[11px] text-on-surface-variant px-1">Loading...</p>
        )}

        {!loading && filtered.length === 0 && (
          <p className="text-[11px] text-on-surface-variant px-1">No conversations yet.</p>
        )}

        {filtered.map((c) => (
          <button
            key={c.id}
            onClick={() => onSelectConversation(c.id)}
            className={
              "w-full text-left p-3 rounded-xl hover:bg-surface-container-high transition-all group flex flex-col gap-1 border " +
              (activeConversationId === c.id
                ? "border-primary/40 bg-surface-container-high"
                : "border-transparent hover:border-outline-variant/20")
            }
          >
            <div className="flex justify-between items-start gap-2">
              <span className="text-body-md font-semibold truncate group-hover:text-primary">
                {c.title || "New conversation"}
              </span>
              <div className="flex items-center gap-1 flex-shrink-0">
                <span className="text-[10px] text-on-surface-variant mt-0.5">
                  {formatTime(c.updated_at)}
                </span>
                <span
                  onClick={(e) => handleDelete(e, c.id)}
                  className="material-symbols-outlined text-[16px] text-on-surface-variant hover:text-error opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  delete
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}