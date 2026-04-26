import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null = null;

function getClient(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  if (!client) {
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
}

export function isClaudeAvailable(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

const MODEL = "claude-sonnet-4-6";

export interface SummaryResult {
  title: string;
  summary: string;
  tags: string[];
}

const SUMMARIZE_SYSTEM = `You analyze raw voice-note transcripts. Always reply with valid JSON only — no prose, no markdown fences.
Schema: { "title": string (max 60 chars, evocative), "summary": string (1-3 sentences), "tags": string[] (3-7 lowercase, single-word or kebab-case) }`;

export async function summarizeTranscript(
  transcript: string,
): Promise<SummaryResult> {
  const c = getClient();
  if (!c) throw new Error("Anthropic API key not configured");

  const message = await c.messages.create({
    model: MODEL,
    max_tokens: 600,
    system: [
      {
        type: "text",
        text: SUMMARIZE_SYSTEM,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      {
        role: "user",
        content: `Transcript:\n"""\n${transcript}\n"""\n\nReturn JSON.`,
      },
    ],
  });

  const text = message.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  return parseJsonObject<SummaryResult>(text, {
    title: "Untitled",
    summary: transcript.slice(0, 200),
    tags: [],
  });
}

export interface ExtractedLink {
  target_id: string;
  label: string;
  strength: number;
}

const LINK_SYSTEM = `You identify semantic relationships between brain-dump notes.
Reply with valid JSON only: { "links": [{ "target_id": string, "label": string, "strength": number }] }
- "strength" is 0.0-1.0 — only include links above 0.4
- Max 5 links
- "label" is a 1-4 word relationship descriptor (e.g. "extends", "contradicts", "shared topic")`;

export async function extractLinks(
  newSummary: string,
  existing: { id: string; summary: string }[],
): Promise<ExtractedLink[]> {
  const c = getClient();
  if (!c || existing.length === 0) return [];

  const message = await c.messages.create({
    model: MODEL,
    max_tokens: 500,
    system: [
      {
        type: "text",
        text: LINK_SYSTEM,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      {
        role: "user",
        content: `New dump:\n${newSummary}\n\nExisting dumps:\n${JSON.stringify(existing)}\n\nReturn JSON.`,
      },
    ],
  });

  const text = message.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  const parsed = parseJsonObject<{ links: ExtractedLink[] }>(text, { links: [] });
  return (parsed.links ?? [])
    .filter((l) => l.strength > 0.4)
    .slice(0, 5);
}

function parseJsonObject<T>(text: string, fallback: T): T {
  // Strip code fences if present.
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Try to extract first JSON object substring.
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]) as T;
      } catch {
        /* fall through */
      }
    }
    return fallback;
  }
}
