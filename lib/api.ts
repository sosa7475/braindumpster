import { Platform } from "react-native";
import * as FileSystem from "expo-file-system";
import { getDeviceId } from "./device";
import type {
  Dump,
  DumpLink,
  GraphPayload,
  HealthResponse,
  SummaryResult,
} from "./types";

const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:3001";

async function authHeaders(extra: Record<string, string> = {}): Promise<HeadersInit> {
  const deviceId = await getDeviceId();
  return {
    "X-Device-ID": deviceId,
    ...extra,
  };
}

async function request<T>(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const { json, headers, ...rest } = init;
  const baseHeaders = await authHeaders(
    json !== undefined ? { "Content-Type": "application/json" } : {},
  );
  const res = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers: { ...baseHeaders, ...(headers as Record<string, string> | undefined) },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new ApiError(res.status, text || res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const api = {
  health: () => request<HealthResponse>("/api/health"),

  listDumps: (page = 1, limit = 20, q?: string) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (q) params.set("q", q);
    return request<{ page: number; limit: number; items: Dump[] }>(
      `/api/dumps?${params.toString()}`,
    );
  },

  getDump: (id: string) => request<Dump>(`/api/dumps/${id}`),

  createDump: (body: {
    rawTranscript: string;
    title?: string;
    summary?: string;
    tags?: string[];
    audioUrl?: string;
    durationSeconds?: number;
    autoLink?: boolean;
  }) => request<Dump>("/api/dumps", { method: "POST", json: body }),

  updateDump: (
    id: string,
    body: { title?: string | null; summary?: string | null; tags?: string[] },
  ) => request<Dump>(`/api/dumps/${id}`, { method: "PATCH", json: body }),

  deleteDump: (id: string) =>
    request<void>(`/api/dumps/${id}`, { method: "DELETE" }),

  getLinks: (id: string) => request<DumpLink[]>(`/api/dumps/${id}/links`),

  createLink: (body: {
    sourceDumpId: string;
    targetDumpId: string;
    relationshipLabel?: string;
    strength?: number;
  }) => request<DumpLink>("/api/links", { method: "POST", json: body }),

  graph: () => request<GraphPayload>("/api/graph"),

  summarize: (transcript: string) =>
    request<SummaryResult>("/api/summarize", {
      method: "POST",
      json: { transcript },
    }),

  /**
   * Uploads an audio file from disk to /api/transcribe.
   * Uses expo-file-system to keep memory usage bounded.
   */
  async transcribe(audioUri: string): Promise<{ transcript: string }> {
    const deviceId = await getDeviceId();

    if (Platform.OS === "web") {
      const blob = await fetch(audioUri).then((r) => r.blob());
      const fd = new FormData();
      fd.append("audio", blob, "audio.webm");
      const res = await fetch(`${BASE_URL}/api/transcribe`, {
        method: "POST",
        headers: { "X-Device-ID": deviceId },
        body: fd,
      });
      if (!res.ok) throw new ApiError(res.status, await res.text());
      return res.json();
    }

    const result = await FileSystem.uploadAsync(
      `${BASE_URL}/api/transcribe`,
      audioUri,
      {
        httpMethod: "POST",
        uploadType: FileSystem.FileSystemUploadType.MULTIPART,
        fieldName: "audio",
        mimeType: Platform.OS === "ios" ? "audio/m4a" : "audio/mp4",
        headers: { "X-Device-ID": deviceId },
      },
    );
    if (result.status >= 400) throw new ApiError(result.status, result.body);
    return JSON.parse(result.body) as { transcript: string };
  },

  speakUrl: (text: string, voiceId?: string) => ({
    url: `${BASE_URL}/api/speak`,
    body: { text, voice_id: voiceId },
  }),
};
