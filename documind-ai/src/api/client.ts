const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function authHeaders(extra: Record<string, string> = {}) {
  const token = localStorage.getItem("access_token");
  return token ? { ...extra, Authorization: `Bearer ${token}` } : extra;
}

async function handleResponse(res: Response) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  async listDocuments() {
    const res = await fetch(`${API_URL}/api/documents`, { headers: authHeaders() });
    return handleResponse(res);
  },

  async uploadDocuments(files: File[]) {
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    const res = await fetch(`${API_URL}/api/documents/upload`, {
      method: "POST",
      headers: authHeaders(), // don't set Content-Type — browser sets multipart boundary itself
      body: formData,
    });
    return handleResponse(res);
  },

  async deleteDocument(id: string) {
    const res = await fetch(`${API_URL}/api/documents/${id}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  getDocumentFileUrl(id: string) {
    // NOTE: this raw URL requires an Authorization header the backend expects,
    // which <a href>/<img src>/<iframe src> cannot attach. Don't use this
    // directly as a link target — use getDocumentFileBlob() instead and open
    // the resulting blob URL.
    return `${API_URL}/api/documents/${id}/file`;
  },

  async getDocumentFileBlob(id: string) {
    const res = await fetch(`${API_URL}/api/documents/${id}/file`, {
      headers: authHeaders(),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail || `Request failed: ${res.status}`);
    }
    return res.blob();
  },

  async sendChat(question: string, documentIds: string[], conversationId: string | null) {
    const res = await fetch(`${API_URL}/api/chat`, {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        question,
        document_ids: documentIds,
        conversation_id: conversationId,
      }),
    });
    return handleResponse(res);
  },

  async listConversations() {
    const res = await fetch(`${API_URL}/api/conversations`, { headers: authHeaders() });
    return handleResponse(res);
  },

  async getConversation(id: string) {
    const res = await fetch(`${API_URL}/api/conversations/${id}`, { headers: authHeaders() });
    return handleResponse(res);
  },

  async deleteConversation(id: string) {
    const res = await fetch(`${API_URL}/api/conversations/${id}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  async summarizeDocument(documentId: string) {
    const res = await fetch(`${API_URL}/api/documents/${documentId}/summary`, {
      method: "POST",
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  async compareDocuments(documentIdA: string, documentIdB: string) {
    const res = await fetch(`${API_URL}/api/documents/compare`, {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        document_id_a: documentIdA,
        document_id_b: documentIdB,
      }),
    });
    return handleResponse(res);
  },

  async login(email: string, password: string) {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await handleResponse(res);
    localStorage.setItem("access_token", data.access_token);
    return data;
  },

  async register(email: string, password: string, fullName?: string) {
    const res = await fetch(`${API_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, name: fullName }),
    });
    return handleResponse(res);
  },

  async getCurrentUser() {
    const res = await fetch(`${API_URL}/api/auth/me`, { headers: authHeaders() });
    return handleResponse(res);
  },

  logout() {
    localStorage.removeItem("access_token");
  },
};