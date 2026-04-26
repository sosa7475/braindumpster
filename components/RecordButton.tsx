import { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, View } from "react-native";
import { theme } from "../lib/theme";

interface Props {
  recording: boolean;
  disabled?: boolean;
  onPressIn: () => void;
  onPressOut: () => void;
}

const BAR_COUNT = 5;

/**
 * Hold-to-record button. Pulses + animates waveform bars while recording.
 */
export function RecordButton({ recording, disabled, onPressIn, onPressOut }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const bars = useRef(
    Array.from({ length: BAR_COUNT }, () => new Animated.Value(0.3)),
  ).current;

  useEffect(() => {
    if (recording) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(scale, {
            toValue: 1.06,
            duration: 700,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 1,
            duration: 700,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ).start();

      Animated.loop(
        Animated.sequence([
          Animated.timing(glow, {
            toValue: 1,
            duration: 900,
            useNativeDriver: false,
          }),
          Animated.timing(glow, {
            toValue: 0,
            duration: 900,
            useNativeDriver: false,
          }),
        ]),
      ).start();

      bars.forEach((bar, i) => {
        const animate = () => {
          Animated.sequence([
            Animated.timing(bar, {
              toValue: 0.3 + Math.random() * 0.7,
              duration: 220 + i * 40,
              useNativeDriver: false,
            }),
            Animated.timing(bar, {
              toValue: 0.3,
              duration: 220 + i * 40,
              useNativeDriver: false,
            }),
          ]).start(animate);
        };
        animate();
      });
    } else {
      scale.stopAnimation();
      glow.stopAnimation();
      bars.forEach((b) => b.stopAnimation());
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
      Animated.timing(glow, { toValue: 0, duration: 200, useNativeDriver: false }).start();
      bars.forEach((b) => Animated.timing(b, { toValue: 0.3, duration: 200, useNativeDriver: false }).start());
    }
  }, [recording, scale, glow, bars]);

  const shadowRadius = glow.interpolate({ inputRange: [0, 1], outputRange: [12, 36] });

  return (
    <Pressable
      disabled={disabled}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      hitSlop={20}
      style={{ alignItems: "center", justifyContent: "center" }}
    >
      <Animated.View
        style={{
          width: 120,
          height: 120,
          borderRadius: 60,
          backgroundColor: recording ? theme.colors.accent : theme.colors.bgRaised,
          borderWidth: 1,
          borderColor: recording ? theme.colors.accent : theme.colors.borderStrong,
          alignItems: "center",
          justifyContent: "center",
          transform: [{ scale }],
          shadowColor: theme.colors.accent,
          shadowOpacity: recording ? 0.7 : 0,
          shadowRadius: shadowRadius as unknown as number,
          shadowOffset: { width: 0, height: 0 },
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          {recording ? (
            bars.map((bar, i) => (
              <Animated.View
                key={i}
                style={{
                  width: 4,
                  height: bar.interpolate({ inputRange: [0, 1], outputRange: [8, 56] }),
                  borderRadius: 2,
                  backgroundColor: theme.colors.bg,
                }}
              />
            ))
          ) : (
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: theme.colors.accent,
              }}
            />
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
}
