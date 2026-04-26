import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Audio, type AVPlaybackStatus } from "expo-av";
import * as FileSystem from "expo-file-system";
import { api } from "../lib/api";
import { getDeviceId } from "../lib/device";
import { theme } from "../lib/theme";

interface Props {
  text: string;
  voiceId?: string;
  disabled?: boolean;
}

/**
 * Streams ElevenLabs audio. Caches the synthesized clip on disk so subsequent
 * plays are instant. Falls back to a disabled state if the server returns 501.
 */
export function AudioPlayer({ text, voiceId, disabled }: Props) {
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "error">("idle");
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    return () => {
      soundRef.current?.unloadAsync().catch(() => undefined);
    };
  }, []);

  async function play() {
    if (disabled || status === "loading") return;

    if (status === "playing") {
      await soundRef.current?.pauseAsync();
      setStatus("idle");
      return;
    }

    setStatus("loading");
    try {
      const { url, body } = api.speakUrl(text, voiceId);
      const filename = `${FileSystem.cacheDirectory}tts-${hash(text)}.mp3`;
      const info = await FileSystem.getInfoAsync(filename);

      if (!info.exists) {
        const deviceId = await getDeviceId();
        const dl = await FileSystem.downloadAsync(url, filename, {
          // expo-file-system download uses GET; we have to POST instead.
          // Fall back to fetch + writeAsStringAsync.
          headers: { "X-Device-ID": deviceId },
        }).catch(async () => {
          const deviceId2 = await getDeviceId();
          const res = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Device-ID": deviceId2,
            },
            body: JSON.stringify(body),
          });
          if (!res.ok) throw new Error(`tts ${res.status}`);
          const arr = await res.arrayBuffer();
          await FileSystem.writeAsStringAsync(
            filename,
            arrayBufferToBase64(arr),
            { encoding: FileSystem.EncodingType.Base64 },
          );
          return { uri: filename };
        });

        if (!dl?.uri) throw new Error("download failed");
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: filename },
        { shouldPlay: true },
      );
      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((s: AVPlaybackStatus) => {
        if ("didJustFinish" in s && s.didJustFinish) {
          setStatus("idle");
          sound.unloadAsync().catch(() => undefined);
        }
      });
      setStatus("playing");
    } catch (err) {
      console.warn("[AudioPlayer]", err);
      setStatus("error");
    }
  }

  return (
    <Pressable
      onPress={play}
      disabled={disabled}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: theme.radius.card,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.bgRaised,
        opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
      })}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: theme.colors.accentSoft,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {status === "loading" ? (
          <ActivityIndicator color={theme.colors.accent} size="small" />
        ) : (
          <Text style={{ color: theme.colors.accent, fontSize: 14 }}>
            {status === "playing" ? "❚❚" : "▶"}
          </Text>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.colors.text, fontFamily: theme.font.sans, fontSize: 14 }}>
          {disabled ? "TTS unavailable" : status === "error" ? "Playback failed" : "Listen"}
        </Text>
        <Text style={{ color: theme.colors.textMute, fontFamily: theme.font.mono, fontSize: 10 }}>
          ELEVENLABS
        </Text>
      </View>
    </Pressable>
  );
}

function hash(text: string): string {
  let h = 0;
  for (let i = 0; i < text.length; i++) {
    h = (h * 31 + text.charCodeAt(i)) | 0;
  }
  return Math.abs(h).toString(36);
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  // eslint-disable-next-line no-restricted-globals
  return globalThis.btoa(binary);
}
