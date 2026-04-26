import { Pressable, Text, View } from "react-native";
import { theme } from "../lib/theme";
import { formatDuration, previewText, timeAgo } from "../lib/format";
import type { Dump } from "../lib/types";
import { Tag } from "./Tag";

interface Props {
  dump: Dump;
  onPress: (dump: Dump) => void;
}

export function DumpCard({ dump, onPress }: Props) {
  return (
    <Pressable
      onPress={() => onPress(dump)}
      style={({ pressed }) => ({
        backgroundColor: theme.colors.bgRaised,
        borderColor: theme.colors.border,
        borderWidth: 1,
        borderRadius: theme.radius.card,
        padding: 16,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <Text
          style={{
            color: theme.colors.textMute,
            fontFamily: theme.font.mono,
            fontSize: 11,
            letterSpacing: 0.6,
          }}
        >
          {timeAgo(dump.createdAt)} · {formatDuration(dump.durationSeconds)}
        </Text>
        {dump.pending && (
          <Text style={{ color: theme.colors.accent, fontFamily: theme.font.mono, fontSize: 10 }}>
            SYNCING…
          </Text>
        )}
      </View>

      <Text
        style={{
          color: theme.colors.text,
          fontFamily: theme.font.serif,
          fontSize: 18,
          lineHeight: 24,
          marginBottom: dump.tags.length > 0 ? 12 : 0,
        }}
        numberOfLines={3}
      >
        {previewText(dump)}
      </Text>

      {dump.tags.length > 0 && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {dump.tags.slice(0, 5).map((tag) => (
            <Tag key={tag} label={tag} />
          ))}
        </View>
      )}
    </Pressable>
  );
}
