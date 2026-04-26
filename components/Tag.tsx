import { Text, View } from "react-native";
import { theme } from "../lib/theme";

export function Tag({ label, accent = false }: { label: string; accent?: boolean }) {
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        borderColor: accent ? theme.colors.accent : theme.colors.border,
        backgroundColor: accent ? theme.colors.accentSoft : "transparent",
      }}
    >
      <Text
        style={{
          color: accent ? theme.colors.accent : theme.colors.textMute,
          fontFamily: theme.font.mono,
          fontSize: 11,
          letterSpacing: 0.4,
        }}
      >
        #{label}
      </Text>
    </View>
  );
}
