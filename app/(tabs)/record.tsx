import { useEffect, useRef, useState } from "react";
import { Alert, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { Audio } from "expo-av";
import { useQueryClient } from "@tanstack/react-query";
import { Header } from "../../components/Header";
import { RecordButton } from "../../components/RecordButton";
import { TranscriptView } from "../../components/TranscriptView";
import { api } from "../../lib/api";
import { getBoolPref } from "../../lib/keys";
import { theme } from "../../lib/theme";

type Phase =
  | { kind: "idle" }
  | { kind: "recording"; startedAt: number }
  | { kind: "transcribing" }
  | { kind: "summarizing"; transcript: string }
  | { kind: "saving"; transcript: string; summary?: string; tags?: string[]; title?: string }
  | { kind: "done"; transcript: string };

export default function RecordScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [transcript, setTranscript] = useState("");
  const recordingRef = useRef<Audio.Recording | null>(null);
  const elapsedRef = useRef<NodeJS.Timeout | null>(null);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    return () => {
      if (elapsedRef.current) clearInterval(elapsedRef.current);
      recordingRef.current?.stopAndUnloadAsync().catch(() => undefined);
    };
  }, []);

  async function startRecording() {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Mic permission required", "Enable microphone access in Settings.");
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
      );
      recordingRef.current = recording;
      setTranscript("");
      setElapsed(0);
      setPhase({ kind: "recording", startedAt: Date.now() });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);

      elapsedRef.current = setInterval(() => {
        setElapsed((e) => e + 1);
      }, 1000);
    } catch (err) {
      console.warn("[record] start failed", err);
      Alert.alert("Couldn't start recording", String(err));
      setPhase({ kind: "idle" });
    }
  }

  async function stopRecording() {
    const rec = recordingRef.current;
    if (!rec || phase.kind !== "recording") return;

    if (elapsedRef.current) {
      clearInterval(elapsedRef.current);
      elapsedRef.current = null;
    }

    const durationSeconds = Math.round((Date.now() - phase.startedAt) / 1000);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    try {
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      recordingRef.current = null;
      if (!uri) throw new Error("no audio uri");

      // 1) Transcribe
      setPhase({ kind: "transcribing" });
      const { transcript: tx } = await api.transcribe(uri);
      setTranscript(tx);

      // 2) Optionally summarize
      const autoSummarize = await getBoolPref("autoSummarize", true);
      let summary: string | undefined;
      let tags: string[] | undefined;
      let title: string | undefined;

      if (autoSummarize && tx.trim()) {
        setPhase({ kind: "summarizing", transcript: tx });
        try {
          const result = await api.summarize(tx);
          summary = result.summary;
          tags = result.tags;
          title = result.title;
        } catch (err) {
          // Server returns 501 if Claude key missing — silent skip.
          console.info("[record] summarize skipped:", err);
        }
      }

      // 3) Save dump
      setPhase({ kind: "saving", transcript: tx, summary, tags, title });
      const created = await api.createDump({
        rawTranscript: tx,
        summary,
        tags,
        title,
        durationSeconds,
        autoLink: true,
      });

      qc.invalidateQueries({ queryKey: ["dumps"] });
      qc.invalidateQueries({ queryKey: ["graph"] });

      setPhase({ kind: "done", transcript: tx });
      router.push(`/dump/${created.id}`);
    } catch (err) {
      console.warn("[record] stop pipeline failed", err);
      Alert.alert("Save failed", String(err));
      setPhase({ kind: "idle" });
    }
  }

  const statusLabel = labelForPhase(phase, elapsed);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }} edges={["top"]}>
      <Header eyebrow="CAPTURE" title="Speak your mind" />

      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 24,
          gap: 32,
        }}
      >
        <RecordButton
          recording={phase.kind === "recording"}
          disabled={!isInteractable(phase)}
          onPressIn={startRecording}
          onPressOut={stopRecording}
        />

        <Text
          style={{
            color: theme.colors.textMute,
            fontFamily: theme.font.mono,
            fontSize: 12,
            letterSpacing: 1.4,
          }}
        >
          {statusLabel}
        </Text>

        {transcript ? (
          <View style={{ width: "100%" }}>
            <TranscriptView transcript={transcript} height={240} />
          </View>
        ) : (
          <Text
            style={{
              color: theme.colors.textMute,
              fontFamily: theme.font.sans,
              fontSize: 13,
              textAlign: "center",
              maxWidth: 280,
              lineHeight: 20,
            }}
          >
            Hold the button. Speak. Release. Your thought is transcribed,
            summarized, and woven into your graph.
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

function isInteractable(phase: Phase): boolean {
  return phase.kind === "idle" || phase.kind === "recording" || phase.kind === "done";
}

function labelForPhase(phase: Phase, elapsed: number): string {
  switch (phase.kind) {
    case "idle":
      return "HOLD TO RECORD";
    case "recording":
      return `RECORDING · ${formatElapsed(elapsed)}`;
    case "transcribing":
      return "TRANSCRIBING…";
    case "summarizing":
      return "SUMMARIZING…";
    case "saving":
      return "SAVING…";
    case "done":
      return "DONE";
  }
}

function formatElapsed(s: number): string {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}
