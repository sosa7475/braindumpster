import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Header } from "../../components/Header";
import { DumpCard } from "../../components/DumpCard";
import { api } from "../../lib/api";
import { cacheDumps, getCachedDumps } from "../../lib/cache";
import { theme } from "../../lib/theme";
import type { Dump } from "../../lib/types";

export default function HomeScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["dumps", search],
    queryFn: async ({ pageParam = 1 }) => {
      const res = await api.listDumps(pageParam, 20, search || undefined);
      cacheDumps(res.items).catch(() => undefined);
      return res;
    },
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.items.length === last.limit ? last.page + 1 : undefined,
    placeholderData: (prev) => prev,
  });

  // Refetch on tab focus so newly recorded dumps appear immediately.
  useFocusEffect(
    useCallback(() => {
      qc.invalidateQueries({ queryKey: ["dumps"] });
    }, [qc]),
  );

  const items: Dump[] = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }} edges={["top"]}>
      <Header eyebrow="BRAINDUMP" title="Recent thoughts" />

      <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search transcripts…"
          placeholderTextColor={theme.colors.textMute}
          style={{
            color: theme.colors.text,
            fontFamily: theme.font.sans,
            fontSize: 15,
            backgroundColor: theme.colors.bgRaised,
            borderColor: theme.colors.border,
            borderWidth: 1,
            borderRadius: theme.radius.card,
            paddingHorizontal: 16,
            paddingVertical: 12,
          }}
        />
      </View>

      {isError && (
        <OfflineFallback
          message={(error as Error)?.message ?? "Couldn't load dumps."}
          onRetry={refetch}
        />
      )}

      <FlatList
        data={items}
        keyExtractor={(d) => d.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 12 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={theme.colors.accent}
          />
        }
        renderItem={({ item }) => (
          <DumpCard dump={item} onPress={(d) => router.push(`/dump/${d.id}`)} />
        )}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) fetchNextPage();
        }}
        ListEmptyComponent={
          isLoading ? (
            <View style={{ paddingTop: 80, alignItems: "center" }}>
              <ActivityIndicator color={theme.colors.accent} />
            </View>
          ) : (
            <EmptyState />
          )
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 16 }} />
          ) : null
        }
      />
    </SafeAreaView>
  );
}

function EmptyState() {
  return (
    <View style={{ paddingTop: 80, alignItems: "center", paddingHorizontal: 32 }}>
      <Text
        style={{
          color: theme.colors.text,
          fontFamily: theme.font.serif,
          fontSize: 22,
          textAlign: "center",
          marginBottom: 12,
        }}
      >
        Your mind, externalized.
      </Text>
      <Text
        style={{
          color: theme.colors.textMute,
          fontFamily: theme.font.sans,
          fontSize: 14,
          textAlign: "center",
          lineHeight: 22,
        }}
      >
        Hit the RECORD tab to capture your first thought.
      </Text>
    </View>
  );
}

function OfflineFallback({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View
      style={{
        marginHorizontal: 20,
        padding: 16,
        borderRadius: theme.radius.card,
        borderColor: theme.colors.danger,
        borderWidth: 1,
        marginBottom: 12,
      }}
    >
      <Text style={{ color: theme.colors.danger, fontFamily: theme.font.mono, fontSize: 11, marginBottom: 4 }}>
        OFFLINE — SHOWING CACHE
      </Text>
      <Text style={{ color: theme.colors.textMute, fontFamily: theme.font.sans, fontSize: 13 }}>
        {message}
      </Text>
    </View>
  );
}

// Pre-warm cache on import so initial paint can show offline data.
getCachedDumps().catch(() => undefined);
