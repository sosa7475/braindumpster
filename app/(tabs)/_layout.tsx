import { Tabs } from "expo-router";
import { Text, View } from "react-native";
import { theme } from "../../lib/theme";

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center", paddingTop: 6 }}>
      <Text
        style={{
          color: focused ? theme.colors.accent : theme.colors.textMute,
          fontFamily: theme.font.mono,
          fontSize: 10,
          letterSpacing: 1.4,
        }}
      >
        {label}
      </Text>
      <View
        style={{
          width: 4,
          height: 4,
          borderRadius: 2,
          marginTop: 4,
          backgroundColor: focused ? theme.colors.accent : "transparent",
        }}
      />
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: theme.colors.bgRaised,
          borderTopWidth: 1,
          borderTopColor: theme.colors.border,
          height: 72,
          paddingBottom: 16,
          paddingTop: 4,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="DUMPS" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="record"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="RECORD" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="graph"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="GRAPH" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="SETTINGS" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
