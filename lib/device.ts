import * as SecureStore from "expo-secure-store";

const KEY = "braindump.deviceId";

let cached: string | null = null;

function uuid(): string {
  // RFC4122-v4-ish — good enough for a stable device id.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function getDeviceId(): Promise<string> {
  if (cached) return cached;
  let stored = await SecureStore.getItemAsync(KEY);
  if (!stored) {
    stored = uuid();
    await SecureStore.setItemAsync(KEY, stored);
  }
  cached = stored;
  return stored;
}
