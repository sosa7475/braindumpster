import { Text, View } from "react-native";
import { theme } from "../lib/theme";

interface Props {
  eyebrow?: string;
  title: string;
  right?: React.ReactNode;
}

export function Header({ eyebrow, title, right }: Props) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 16,
      }}
    >
      <View style={{ flex: 1 }}>
        {eyebrow && (
          <Text
            style={{
              color: theme.colors.accent,
              fontFamily: theme.font.mono,
              fontSize: 11,
              letterSpacing: 1.2,
              marginBottom: 6,
            }}
          >
            {eyebrow}
          </Text>
        )}
        <Text
          style={{
            color: theme.colors.text,
            fontFamily: theme.font.serif,
            fontSize: 32,
            lineHeight: 36,
          }}
        >
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}
