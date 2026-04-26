import * as SecureStore from "expo-secure-store";

/**
 * Note: these keys live on-device only. The mobile app sends transcripts to
 * the backend, which uses its own server-side keys. These exist for users who
 * later opt to bring their own keys (BYOK), proxied through the backend.
 */
export const KEY_NAMES = {
  openai: "braindump.key.openai",
  anthropic: "braindump.key.anthropic",
  elevenlabs: "braindump.key.elevenlabs",
  voiceId: "braindump.elevenlabs.voiceId",
  autoSummarize: "braindump.pref.autoSummarize",
  autoTts: "braindump.pref.autoTts",
} as const;

export async function getKey(name: keyof typeof KEY_NAMES): Promise<string | null> {
  return SecureStore.getItemAsync(KEY_NAMES[name]);
}

export async function setKey(
  name: keyof typeof KEY_NAMES,
  value: string | null,
): Promise<void> {
  if (value === null || value === "") {
    await SecureStore.deleteItemAsync(KEY_NAMES[name]);
  } else {
    await SecureStore.setItemAsync(KEY_NAMES[name], value);
  }
}

export async function getBoolPref(
  name: keyof typeof KEY_NAMES,
  fallback = true,
): Promise<boolean> {
  const v = await getKey(name);
  if (v === null) return fallback;
  return v === "true";
}

export async function setBoolPref(
  name: keyof typeof KEY_NAMES,
  value: boolean,
): Promise<void> {
  await setKey(name, value ? "true" : "false");
}
