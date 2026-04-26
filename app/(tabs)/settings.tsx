import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as FileSystem from "expo-file-system";
import { Header } from "../../components/Header";
import { api } from "../../lib/api";
import {
  getBoolPref,
  getKey,
  setBoolPref,
  setKey,
  type KEY_NAMES,
} from "../../lib/keys";
import { theme } from "../../lib/theme";
import { clearCache } from "../../lib/cache";

export default function SettingsScreen() {
  const qc = useQueryClient();

  const { data: health } = useQuery({
    queryKey: ["health"],
    queryFn: () => api.health(),
    staleTime: 30_000,
  });

  const [openai, setOpenai] = useState("");
  const [anthropic, setAnthropic] = useState("");
  const [eleven, setEleven] = useState("");
  const [voiceId, setVoiceId] = useState("");
  const [autoSummarize, setAutoSummarize] = useState(true);
  const [autoTts, setAutoTts] = useState(false);

  useEffect(() => {
    (async () => {
      setOpenai((await getKey("openai")) ?? "");
      setAnthropic((await getKey("anthropic")) ?? "");
      setEleven((await getKey("elevenlabs")) ?? "");
      setVoiceId((await getKey("voiceId")) ?? "");
      setAutoSummarize(await getBoolPref("autoSummarize", true));
      setAutoTts(await getBoolPref("autoTts", false));
    })();
  }, []);

  async function persistKey(name: keyof typeof KEY_NAMES, value: string) {
    await setKey(name, value || null);
  }

  async function exportAll() {
    try {
      const all = await api.listDumps(1, 200);
      const md = all.items
        .map((d) => {
          const tags = d.tags.length ? `\n_tags: ${d.tags.join(", ")}_` : "";
          return `# ${d.title ?? "Untitled"}\n_${new Date(d.createdAt).toISOString()}_${tags}\n\n${d.summary ?? ""}\n\n---\n\n${d.rawTranscript}\n\n`;
        })
        .join("\n");
      const path = `${FileSystem.cacheDirectory}braindump-export.md`;
      await FileSystem.writeAsStringAsync(path, md);
      Alert.alert("Exported", `Saved to ${path}`);
    } catch (err) {
      Alert.alert("Export failed", String(err));
    }
  }

  async function deleteAll() {
    Alert.alert(
      "Delete all data?",
      "This clears the local cache and stored API keys. Server data is untouched.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await Promise.all([
              setKey("openai", null),
              setKey("anthropic", null),
              setKey("elevenlabs", null),
              setKey("voiceId", null),
            ]);
            await clearCache();
            qc.clear();
            setOpenai("");
            setAnthropic("");
            setEleven("");
            setVoiceId("");
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }} edges={["top"]}>
      <Header eyebrow="CONFIGURE" title="Settings" />

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 28 }}
      >
        <Section title="Server status">
          <Row label="Transcription" value={health?.features.transcribe ? "ENABLED" : "OFFLINE"} />
          <Row label="Summarization" value={health?.features.summarize ? "ENABLED" : "DISABLED"} />
          <Row label="Text-to-speech" value={health?.features.tts ? "ENABLED" : "DISABLED"} />
        </Section>

        <Section title="API keys (BYOK)">
          <Caption>
            Stored in expo-secure-store on this device only. Used when the
            backend is configured to forward user-supplied keys.
          </Caption>
          <KeyInput label="OpenAI" value={openai} onChangeText={setOpenai} onBlur={() => persistKey("openai", openai)} />
          <KeyInput label="Anthropic" value={anthropic} onChangeText={setAnthropic} onBlur={() => persistKey("anthropic", anthropic)} />
          <KeyInput label="ElevenLabs" value={eleven} onChangeText={setEleven} onBlur={() => persistKey("elevenlabs", eleven)} />
          <KeyInput
            label="ElevenLabs voice ID"
            value={voiceId}
            onChangeText={setVoiceId}
            onBlur={() => persistKey("voiceId", voiceId)}
            secure={false}
          />
        </Section>

        <Section title="Preferences">
          <ToggleRow
            label="Auto-summarize on save"
            value={autoSummarize}
            onValueChange={(v) => {
              setAutoSummarize(v);
              setBoolPref("autoSummarize", v);
            }}
          />
          <ToggleRow
            label="Auto-play summary"
            value={autoTts}
            onValueChange={(v) => {
              setAutoTts(v);
              setBoolPref("autoTts", v);
            }}
          />
        </Section>

        <Section title="Data">
          <ActionButton label="Export all dumps as markdown" onPress={exportAll} />
          <ActionButton label="Delete local data + keys" destructive onPress={deleteAll} />
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View>
      <Text
        style={{
          color: theme.colors.accent,
          fontFamily: theme.font.mono,
          fontSize: 11,
          letterSpacing: 1.4,
          marginBottom: 12,
        }}
      >
        {title.toUpperCase()}
      </Text>
      <View style={{ gap: 10 }}>{children}</View>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: theme.colors.bgRaised,
        borderColor: theme.colors.border,
        borderWidth: 1,
        borderRadius: theme.radius.card,
        paddingHorizontal: 16,
        paddingVertical: 12,
      }}
    >
      <Text style={{ color: theme.colors.text, fontFamily: theme.font.sans, fontSize: 14 }}>
        {label}
      </Text>
      <Text style={{ color: theme.colors.textMute, fontFamily: theme.font.mono, fontSize: 11 }}>
        {value}
      </Text>
    </View>
  );
}

function ToggleRow({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: theme.colors.bgRaised,
        borderColor: theme.colors.border,
        borderWidth: 1,
        borderRadius: theme.radius.card,
        paddingHorizontal: 16,
        paddingVertical: 12,
      }}
    >
      <Text style={{ color: theme.colors.text, fontFamily: theme.font.sans, fontSize: 14 }}>
        {label}
      </Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: theme.colors.surface, true: theme.colors.accent }}
        thumbColor={theme.colors.text}
      />
    </View>
  );
}

function KeyInput({
  label,
  value,
  onChangeText,
  onBlur,
  secure = true,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  onBlur?: () => void;
  secure?: boolean;
}) {
  return (
    <View>
      <Text
        style={{
          color: theme.colors.textMute,
          fontFamily: theme.font.mono,
          fontSize: 10,
          marginBottom: 6,
          letterSpacing: 0.6,
        }}
      >
        {label.toUpperCase()}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onBlur={onBlur}
        secureTextEntry={secure}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="—"
        placeholderTextColor={theme.colors.textMute}
        style={{
          color: theme.colors.text,
          fontFamily: theme.font.mono,
          fontSize: 13,
          backgroundColor: theme.colors.bgRaised,
          borderColor: theme.colors.border,
          borderWidth: 1,
          borderRadius: theme.radius.card,
          paddingHorizontal: 16,
          paddingVertical: 12,
        }}
      />
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  destructive,
}: {
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: theme.colors.bgRaised,
        borderColor: destructive ? theme.colors.danger : theme.colors.border,
        borderWidth: 1,
        borderRadius: theme.radius.card,
        paddingHorizontal: 16,
        paddingVertical: 14,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Text
        style={{
          color: destructive ? theme.colors.danger : theme.colors.text,
          fontFamily: theme.font.sans,
          fontSize: 14,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Caption({ children }: { children: React.ReactNode }) {
  return (
    <Text
      style={{
        color: theme.colors.textMute,
        fontFamily: theme.font.sans,
        fontSize: 12,
        lineHeight: 18,
        marginBottom: 4,
      }}
    >
      {children}
    </Text>
  );
}
