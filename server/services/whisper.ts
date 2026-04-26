import OpenAI from "openai";
import { toFile } from "openai/uploads";

let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY not configured");
  }
  if (!client) {
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}

export async function transcribeAudio(
  buffer: Buffer,
  filename: string,
): Promise<string> {
  const file = await toFile(buffer, filename);
  const result = await getClient().audio.transcriptions.create({
    file,
    model: "whisper-1",
    response_format: "text",
  });
  // result is a string when response_format=text
  return typeof result === "string" ? result : (result as { text: string }).text;
}
