import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AudioPlayer } from "../../components/AudioPlayer";
import { Header } from "../../components/Header";
import { Tag } from "../../components/Tag";
import { TranscriptView } from "../../components/TranscriptView";
import { api } from "../../lib/api";
import { timeAgo, formatDuration } from "../../lib/format";
import { theme } from "../../lib/theme";

export default function DumpDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const { data: dump, isLoading } = useQuery({
    queryKey: ["dump", id],
    queryFn: () => api.getDump(id!),
    enabled: Boolean(id),
  });

  const { data: links } = useQuery({
    queryKey: ["dump-links", id],
    queryFn: () => api.getLinks(id!),
    enabled: Boolean(id),
  });

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [tagDraft, setTagDraft] = useState("");

  const updateMut = useMutation({
    mutationFn: (body: { title?: string | null; tags?: string[] }) =>
      api.updateDump(id!, body),
    onSuccess: (updated) => {
      qc.setQueryData(["dump", id], updated);
      qc.invalidateQueries({ queryKey: ["dumps"] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: () => api.deleteDump(id!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dumps"] });
      qc.invalidateQueries({ queryKey: ["graph"] });
      router.back();
    },
  });

  if (isLoading || !dump) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }} edges={["top"]}>
        <Header eyebrow="LOADING" title="…" />
      </SafeAreaView>
    );
  }

  const tagList = dump.tags;

  function commitTitle() {
    setEditingTitle(false);
    if (titleDraft.trim() && titleDraft !== dump.title) {
      updateMut.mutate({ title: titleDraft.trim() });
    }
  }

  function addTag() {
    const next = tagDraft.trim().toLowerCase().replace(/\s+/g, "-");
    if (!next || tagList.includes(next)) {
      setTagDraft("");
      return;
    }
    updateMut.mutate({ tags: [...tagList, next] });
    setTagDraft("");
  }

  function removeTag(t: string) {
    updateMut.mutate({ tags: tagList.filter((x) => x !== t) });
  }

  function confirmDelete() {
    Alert.alert("Delete this dump?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteMut.mutate() },
    ]);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }} edges={["top"]}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 20,
          paddingTop: 8,
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text
            style={{
              color: theme.colors.accent,
              fontFamily: theme.font.mono,
              fontSize: 12,
              letterSpacing: 1.2,
            }}
          >
            ← BACK
          </Text>
        </Pressable>
        <Pressable onPress={confirmDelete} hitSlop={12}>
          <Text
            style={{
              color: theme.colors.danger,
              fontFamily: theme.font.mono,
              fontSize: 12,
              letterSpacing: 1.2,
            }}
          >
            DELETE
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40, gap: 24 }}
      >
        <View>
          <Text
            style={{
              color: theme.colors.textMute,
              fontFamily: theme.font.mono,
              fontSize: 11,
              letterSpacing: 0.6,
              marginBottom: 8,
            }}
          >
            {timeAgo(dump.createdAt)} · {formatDuration(dump.durationSeconds)}
          </Text>

          {editingTitle ? (
            <TextInput
              value={titleDraft}
              onChangeText={setTitleDraft}
              onBlur={commitTitle}
              onSubmitEditing={commitTitle}
              autoFocus
              style={{
                color: theme.colors.text,
                fontFamily: theme.font.serif,
                fontSize: 28,
                paddingVertical: 4,
                borderBottomColor: theme.colors.borderStrong,
                borderBottomWidth: 1,
              }}
            />
          ) : (
            <Pressable
              onPress={() => {
                setTitleDraft(dump.title ?? "");
                setEditingTitle(true);
              }}
            >
              <Text
                style={{
                  color: theme.colors.text,
                  fontFamily: theme.font.serif,
                  fontSize: 28,
                  lineHeight: 34,
                }}
              >
                {dump.title ?? "Untitled"}
              </Text>
            </Pressable>
          )}
        </View>

        {dump.summary && (
          <View>
            <SectionLabel>SUMMARY</SectionLabel>
            <Text
              style={{
                color: theme.colors.text,
                fontFamily: theme.font.serif,
                fontSize: 17,
                lineHeight: 26,
              }}
            >
              {dump.summary}
            </Text>
          </View>
        )}

        {dump.summary && (
          <AudioPlayer text={dump.summary} disabled={false} />
        )}

        <View>
          <SectionLabel>TAGS</SectionLabel>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {tagList.map((t) => (
              <Pressable key={t} onLongPress={() => removeTag(t)}>
                <Tag label={t} accent />
              </Pressable>
            ))}
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginTop: 8,
              gap: 8,
            }}
          >
            <TextInput
              value={tagDraft}
              onChangeText={setTagDraft}
              onSubmitEditing={addTag}
              autoCapitalize="none"
              placeholder="add tag"
              placeholderTextColor={theme.colors.textMute}
              style={{
                flex: 1,
                color: theme.colors.text,
                fontFamily: theme.font.mono,
                fontSize: 12,
                backgroundColor: theme.colors.bgRaised,
                borderColor: theme.colors.border,
                borderWidth: 1,
                borderRadius: theme.radius.pill,
                paddingHorizontal: 12,
                paddingVertical: 6,
              }}
            />
            <Pressable onPress={addTag}>
              <Text style={{ color: theme.colors.accent, fontFamily: theme.font.mono, fontSize: 11 }}>
                ADD
              </Text>
            </Pressable>
          </View>
        </View>

        <View>
          <SectionLabel>TRANSCRIPT</SectionLabel>
          <TranscriptView transcript={dump.rawTranscript} />
        </View>

        {links && links.length > 0 && (
          <View>
            <SectionLabel>RELATED</SectionLabel>
            <View style={{ gap: 8 }}>
              {links.map((l) => (
                <Pressable
                  key={l.id}
                  onPress={() =>
                    router.push(
                      `/dump/${l.sourceDumpId === id ? l.targetDumpId : l.sourceDumpId}`,
                    )
                  }
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    backgroundColor: theme.colors.bgRaised,
                    borderColor: theme.colors.border,
                    borderWidth: 1,
                    borderRadius: theme.radius.card,
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                  }}
                >
                  <Text style={{ color: theme.colors.text, fontFamily: theme.font.sans, fontSize: 13 }}>
                    {l.relationshipLabel ?? "related"}
                  </Text>
                  <Text style={{ color: theme.colors.accent, fontFamily: theme.font.mono, fontSize: 11 }}>
                    {Math.round(l.strength * 100)}%
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Text
      style={{
        color: theme.colors.accent,
        fontFamily: theme.font.mono,
        fontSize: 10,
        letterSpacing: 1.4,
        marginBottom: 10,
      }}
    >
      {children}
    </Text>
  );
}
