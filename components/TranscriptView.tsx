import { ScrollView, Text } from "react-native";
import { theme } from "../lib/theme";

interface Props {
  transcript: string;
  height?: number;
}

export function TranscriptView({ transcript, height }: Props) {
  return (
    <ScrollView
      style={{
        backgroundColor: theme.colors.bgRaised,
        borderRadius: theme.radius.card,
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: 16,
        maxHeight: height,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Text
        selectable
        style={{
          color: theme.colors.text,
          fontFamily: theme.font.sans,
          fontSize: 15,
          lineHeight: 24,
        }}
      >
        {transcript || "—"}
      </Text>
    </ScrollView>
  );
}
