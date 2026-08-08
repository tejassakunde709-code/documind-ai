export interface DocumentItem {
  id: string;
  filename: string;
  status: "processing" | "indexed" | "failed";
  page_count: number;
  error_message?: string | null;
  uploaded_at?: string;
}

export interface SourceCitation {
  document_id: string;
  filename: string;
  page_number: number;
  excerpt: string;
  relevance_distance?: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceCitation[];
}

export interface Conversation {
  id: string;
  title: string;
  document_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface SummaryResponse {
  executive_overview: string;
  main_topics: string[];
  key_points: string[];
  definitions?: { term: string; definition: string }[];
  page_citations: { page_number: number; label: string }[];
}

export interface CompareResponse {
  doc_a_filename: string;
  doc_b_filename: string;
  rows: {
    category: "similarity" | "difference" | "contradiction" | "structural";
    doc_a_text: string;
    doc_a_page?: number;
    doc_b_text: string;
    doc_b_page?: number;
  }[];
  contradiction_count: number;
  difference_count: number;
}