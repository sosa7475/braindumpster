import { ActivityIndicator, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useWindowDimensions } from "react-native";
import { Header } from "../../components/Header";
import { NodeGraph } from "../../components/NodeGraph";
import { api } from "../../lib/api";
import { theme } from "../../lib/theme";

export default function GraphScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { data, isLoading } = useQuery({
    queryKey: ["graph"],
    queryFn: () => api.graph(),
    staleTime: 15_000,
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }} edges={["top"]}>
      <Header
        eyebrow="GRAPH"
        title="Your second brain"
      />

      <View style={{ flex: 1 }}>
        {isLoading || !data ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator color={theme.colors.accent} />
          </View>
        ) : (
          <NodeGraph
            graph={data}
            width={width}
            height={600}
            onNodePress={(id) => router.push(`/dump/${id}`)}
          />
        )}
      </View>
    </SafeAreaView>
  );
}
