import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { GestureDetector, Gesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import Svg, { Circle, G, Line } from "react-native-svg";
import { layoutGraph, type PositionedNode } from "../lib/graph";
import { theme } from "../lib/theme";
import type { GraphPayload } from "../lib/types";

interface Props {
  graph: GraphPayload;
  width: number;
  height: number;
  onNodePress?: (id: string) => void;
}

export function NodeGraph({ graph, width, height, onNodePress }: Props) {
  const layout = useMemo(
    () => layoutGraph(graph.nodes, graph.edges, width, height),
    [graph, width, height],
  );

  const [selected, setSelected] = useState<PositionedNode | null>(null);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.max(0.5, Math.min(3, savedScale.value * e.scale));
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      tx.value = savedTx.value + e.translationX;
      ty.value = savedTy.value + e.translationY;
    })
    .onEnd(() => {
      savedTx.value = tx.value;
      savedTy.value = ty.value;
    });

  const composed = Gesture.Simultaneous(pinch, pan);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { scale: scale.value },
    ],
  }));

  function handleNodeTap(node: PositionedNode) {
    setSelected((prev) => (prev?.id === node.id ? null : node));
  }

  function resetView() {
    scale.value = withSpring(1);
    tx.value = withSpring(0);
    ty.value = withSpring(0);
    savedScale.value = 1;
    savedTx.value = 0;
    savedTy.value = 0;
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <GestureDetector gesture={composed}>
        <Animated.View style={[{ width, height }, animatedStyle]}>
          <Svg width={width} height={height}>
            <G>
              {layout.edges.map((edge, i) => {
                const s = edge.source as PositionedNode;
                const t = edge.target as PositionedNode;
                if (typeof s !== "object" || typeof t !== "object") return null;
                return (
                  <Line
                    key={i}
                    x1={s.x ?? 0}
                    y1={s.y ?? 0}
                    x2={t.x ?? 0}
                    y2={t.y ?? 0}
                    stroke={theme.colors.borderStrong}
                    strokeWidth={Math.max(0.5, edge.data.strength * 1.6)}
                    opacity={0.6}
                  />
                );
              })}
              {layout.nodes.map((node) => {
                const isSelected = selected?.id === node.id;
                return (
                  <Circle
                    key={node.id}
                    cx={node.x ?? 0}
                    cy={node.y ?? 0}
                    r={node.radius}
                    fill={isSelected ? theme.colors.accent : node.color}
                    opacity={isSelected ? 1 : 0.85}
                    stroke={isSelected ? theme.colors.accent : "rgba(255,255,255,0.15)"}
                    strokeWidth={isSelected ? 3 : 1}
                    onPress={() => handleNodeTap(node)}
                  />
                );
              })}
            </G>
          </Svg>
        </Animated.View>
      </GestureDetector>

      <Pressable
        onPress={resetView}
        style={{
          position: "absolute",
          top: 16,
          right: 16,
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.bgRaised,
        }}
      >
        <Text style={{ color: theme.colors.textMute, fontFamily: theme.font.mono, fontSize: 11 }}>
          RESET
        </Text>
      </Pressable>

      {selected && (
        <Pressable
          onPress={() => onNodePress?.(selected.id)}
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: 16,
            padding: 16,
            borderRadius: theme.radius.card,
            borderWidth: 1,
            borderColor: theme.colors.borderStrong,
            backgroundColor: theme.colors.bgRaised,
          }}
        >
          <Text
            style={{
              color: theme.colors.textMute,
              fontFamily: theme.font.mono,
              fontSize: 10,
              marginBottom: 6,
            }}
          >
            TAP TO OPEN
          </Text>
          <Text
            style={{
              color: theme.colors.text,
              fontFamily: theme.font.serif,
              fontSize: 16,
              lineHeight: 22,
            }}
            numberOfLines={3}
          >
            {selected.data.title ?? selected.data.summary ?? "Untitled"}
          </Text>
        </Pressable>
      )}

      {layout.nodes.length === 0 && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            style={{
              color: theme.colors.textMute,
              fontFamily: theme.font.mono,
              fontSize: 12,
              letterSpacing: 0.6,
            }}
          >
            NO DUMPS YET — RECORD ONE
          </Text>
        </View>
      )}
    </View>
  );
}
