const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function handleResponse(res: Response) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  async listDocuments() {
    const res = await fetch(`${API_URL}/api/documents`);
    return handleResponse(res);
  },

  async uploadDocuments(files: File[]) {
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    const res = await fetch(`${API_URL}/api/documents/upload`, {
      method: "POST",
      body: formData,
    });
    return handleResponse(res);
  },

  async deleteDocument(id: string) {
    const res = await fetch(`${API_URL}/api/documents/${id}`, { method: "DELETE" });
    return handleResponse(res);
  },

  getDocumentFileUrl(id: string) {
    return `${API_URL}/api/documents/${id}/file`;
  },

  async sendChat(question: string, documentIds: string[], conversationId: string | null) {
    const res = await fetch(`${API_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        document_ids: documentIds,
        conversation_id: conversationId,
      }),
    });
    return handleResponse(res);
  },

  async listConversations() {
    const res = await fetch(`${API_URL}/api/conversations`);
    return handleResponse(res);
  },

  async getConversation(id: string) {
    const res = await fetch(`${API_URL}/api/conversations/${id}`);
    return handleResponse(res);
  },

  async deleteConversation(id: string) {
    const res = await fetch(`${API_URL}/api/conversations/${id}`, { method: "DELETE" });
    return handleResponse(res);
  },

  async summarizeDocument(documentId: string) {
    const res = await fetch(`${API_URL}/api/documents/${documentId}/summary`, {
      method: "POST",
    });
    return handleResponse(res);
  },

  async compareDocuments(documentIdA: string, documentIdB: string) {
    const res = await fetch(`${API_URL}/api/documents/compare`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        document_id_a: documentIdA,
        document_id_b: documentIdB,
      }),
    });
    return handleResponse(res);
  },
};