export interface Dump {
  id: string;
  userId: string;
  title: string | null;
  rawTranscript: string;
  summary: string | null;
  tags: string[];
  audioUrl: string | null;
  durationSeconds: number | null;
  createdAt: string;
  updatedAt: string;
  // Local-only flag for optimistic rows.
  pending?: boolean;
}

export interface DumpLink {
  id: string;
  sourceDumpId: string;
  targetDumpId: string;
  relationshipLabel: string | null;
  strength: number;
  createdAt: string;
}

export interface GraphNode {
  id: string;
  title: string | null;
  summary: string | null;
  tags: string[];
  createdAt: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  label: string | null;
  strength: number;
}

export interface GraphPayload {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface SummaryResult {
  title: string;
  summary: string;
  tags: string[];
}

export interface HealthResponse {
  ok: boolean;
  features: {
    transcribe: boolean;
    summarize: boolean;
    tts: boolean;
  };
}
