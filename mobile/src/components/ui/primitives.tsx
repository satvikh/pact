import React, { useRef, useEffect } from "react";
import { View, Text, Pressable, Animated, Easing, TextInput, ActivityIndicator } from "react-native";
import { OB, TYPO, FONT_DISPLAY, FONT_MONO } from "../../theme/obsidian";

export function FadeUp({
  delay = 0,
  children,
  distance = 24,
}: {
  delay?: number;
  children: React.ReactNode;
  distance?: number;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(distance)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 600,
        delay,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.spring(ty, {
        toValue: 0,
        delay,
        useNativeDriver: true,
        friction: 8,
        tension: 42,
      }),
    ]).start();
  }, []);
  return (
    <Animated.View style={{ opacity, transform: [{ translateY: ty }] }}>
      {children}
    </Animated.View>
  );
}

export function BouncyPressable({
  children,
  onPress,
  style,
  disabled,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: any;
  disabled?: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={() =>
        Animated.spring(scale, {
          toValue: 0.95,
          useNativeDriver: true,
          speed: 40,
        }).start()
      }
      onPressOut={() => {
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          speed: 26,
          bounciness: 8,
        }).start();
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

export function BlinkingCursor() {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
          easing: Easing.step0,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
          easing: Easing.step0,
        }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View
      style={{
        width: 12,
        height: 24,
        backgroundColor: OB.accent,
        opacity,
        marginLeft: 8,
        marginTop: 4,
      }}
    />
  );
}

export function WalletDot() {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.1,
          duration: 2000,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
      ])
    ).start();
  }, []);
  return (
    <View
      style={{
        position: "relative",
        justifyContent: "center",
        alignItems: "center",
        width: 16,
        height: 16,
      }}
    >
      <Animated.View
        style={{
          position: "absolute",
          width: 16,
          height: 16,
          borderRadius: 8,
          backgroundColor: OB.accent,
          opacity: Animated.multiply(pulse, 0.45),
        }}
      />
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: OB.accent,
          shadowColor: OB.accent,
          shadowOpacity: 1,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 0 },
        }}
      />
    </View>
  );
}

// Terminal-prompt style section label
export function SectionLabel({
  label,
  compact = false,
}: {
  label: string;
  compact?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginBottom: compact ? 12 : 16,
        marginTop: compact ? 22 : 40,
      }}
    >
      <Text
        style={{
          fontFamily: FONT_MONO,
          fontSize: 12,
          color: OB.accent,
          fontWeight: "700",
        }}
      >
        ›
      </Text>
      <Text style={[TYPO.label, { color: OB.textSecondary, letterSpacing: 2.2 }]}>
        {label}
      </Text>
      <View style={{ height: 1, flex: 1, backgroundColor: OB.border }} />
    </View>
  );
}

export function Avatar({
  letter,
  size = 24,
  bold = false,
}: {
  letter: string;
  size?: number;
  bold?: boolean;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: OB.surfaceHover,
        borderWidth: 1,
        borderColor: OB.borderBright,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontFamily: FONT_MONO,
          fontSize: size * 0.42,
          color: bold ? OB.textPrimary : OB.textSecondary,
          fontWeight: bold ? "700" : "500",
        }}
      >
        {letter}
      </Text>
    </View>
  );
}

export function Pill({
  label,
  variant = "green",
}: {
  label: string;
  variant?: "green" | "amber" | "red" | "muted";
}) {
  const colors = {
    green: {
      color: OB.accent,
      bg: OB.accentDim,
      border: "rgba(0, 255, 136, 0.25)",
    },
    amber: {
      color: OB.warning,
      bg: OB.warningDim,
      border: "rgba(255, 176, 0, 0.25)",
    },
    red: {
      color: OB.danger,
      bg: OB.dangerDim,
      border: "rgba(255, 51, 102, 0.25)",
    },
    muted: {
      color: OB.textMuted,
      bg: OB.surfaceHover,
      border: OB.borderBright,
    },
  }[variant];

  return (
    <View
      style={{
        backgroundColor: colors.bg,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 4,
        paddingHorizontal: 9,
        paddingVertical: 5,
      }}
    >
      <Text
        style={[
          TYPO.small,
          {
            color: colors.color,
            fontWeight: "700",
            letterSpacing: 1.5,
            textTransform: "uppercase",
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export function ProgressBar({ fill }: { fill: number }) {
  const width = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(width, {
      toValue: fill,
      duration: 1000,
      delay: 500,
      useNativeDriver: false,
      easing: Easing.out(Easing.cubic),
    }).start();
  }, [fill]);
  return (
    <View
      style={{
        height: 4,
        backgroundColor: OB.border,
        marginTop: 18,
        borderRadius: 2,
        overflow: "hidden",
      }}
    >
      <Animated.View
        style={{
          height: "100%",
          borderRadius: 2,
          backgroundColor: OB.accent,
          width: width.interpolate({
            inputRange: [0, 100],
            outputRange: ["0%", "100%"],
          }),
          shadowColor: OB.accent,
          shadowOpacity: 0.9,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 0 },
        }}
      />
    </View>
  );
}

export function CTA({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  busy = false,
  density = "default",
}: {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
  /** In-flight state: keeps primary styling while blocking presses. */
  busy?: boolean;
  density?: "default" | "compact";
}) {
  const isPrimary = variant === "primary";
  const isDanger = variant === "danger";
  const inactive = disabled && !busy;
  const blockPress = disabled || busy;
  const compact = density === "compact";

  return (
    <BouncyPressable onPress={onPress} disabled={blockPress}>
      <View
        style={{
          backgroundColor: isPrimary
            ? inactive
              ? OB.borderBright
              : OB.accent
            : isDanger
            ? "transparent"
            : OB.surfaceLift,
          borderWidth: isPrimary ? 0 : 1,
          borderColor: isDanger ? OB.danger : OB.borderBright,
          borderRadius: compact ? 10 : 12,
          paddingVertical: compact ? 14 : 20,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          shadowColor: isPrimary && !inactive ? OB.accent : "transparent",
          shadowOpacity: compact ? 0.35 : 0.45,
          shadowRadius: compact ? 14 : 24,
          shadowOffset: { width: 0, height: compact ? 5 : 8 },
        }}
      >
        {busy ? (
          <ActivityIndicator
            color={isPrimary ? "#000000" : OB.textPrimary}
            size="small"
          />
        ) : null}
        <Text
          style={{
            fontFamily: FONT_DISPLAY,
            fontSize: compact ? 13 : 14,
            fontWeight: "700",
            color: isPrimary
              ? inactive
                ? OB.textMuted
                : "#000000"
              : isDanger
              ? OB.danger
              : OB.textPrimary,
            letterSpacing: compact ? 0.65 : 0.8,
          }}
        >
          {label}
        </Text>
      </View>
    </BouncyPressable>
  );
}

export function FieldLabel({
  text,
  rightElement,
}: {
  text: string;
  rightElement?: React.ReactNode;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-end",
        marginBottom: 10,
      }}
    >
      <Text style={TYPO.label}>{text}</Text>
      {rightElement}
    </View>
  );
}

export function BackRow({
  label,
  onBack,
}: {
  label: string;
  onBack?: () => void;
}) {
  return (
    <BouncyPressable
      onPress={onBack}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginBottom: 32,
        alignSelf: "flex-start",
      }}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: OB.surfaceLift,
          borderWidth: 1,
          borderColor: OB.borderBright,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: 7,
            height: 7,
            borderLeftWidth: 1.5,
            borderBottomWidth: 1.5,
            borderColor: OB.textPrimary,
            transform: [{ rotate: "45deg" }, { translateX: 2 }, { translateY: -2 }],
          }}
        />
      </View>
      <Text style={[TYPO.label, { color: OB.textPrimary, letterSpacing: 2 }]}>
        {label}
      </Text>
    </BouncyPressable>
  );
}

export function MetricBox({
  value,
  label,
  valueColor,
}: {
  value: string;
  label: string;
  valueColor?: string;
}) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        backgroundColor: OB.surfaceLift,
        borderWidth: 1,
        borderColor: OB.border,
        borderTopWidth: 2,
        borderTopColor: valueColor ?? OB.borderBright,
        borderRadius: 10,
        paddingVertical: 16,
        paddingHorizontal: 14,
      }}
    >
      <Text
        style={{
          fontFamily: FONT_MONO,
          fontSize: 26,
          fontWeight: "700",
          color: valueColor || OB.textPrimary,
          marginBottom: 8,
          letterSpacing: -0.6,
          lineHeight: 30,
          fontVariant: ["tabular-nums"],
        }}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {value}
      </Text>
      <Text style={[TYPO.label, { color: OB.textMuted, fontSize: 9 }]}>{label}</Text>
    </View>
  );
}

export function RuleBox({
  text,
  icon = "::",
}: {
  text: string;
  icon?: string;
}) {
  return (
    <View
      style={{
        backgroundColor: OB.surfaceLift,
        borderWidth: 1,
        borderColor: OB.border,
        borderRadius: 10,
        paddingHorizontal: 18,
        paddingVertical: 16,
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
      }}
    >
      <Text
        style={{
          fontFamily: FONT_MONO,
          fontSize: 13,
          color: OB.accent,
          fontWeight: "700",
          marginTop: 2,
        }}
      >
        {icon}
      </Text>
      <Text style={[TYPO.body, { color: OB.textSecondary, flex: 1 }]}>{text}</Text>
    </View>
  );
}

export function InputField({
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType,
  secureTextEntry = false,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: "default" | "numeric" | "email-address" | "url";
  secureTextEntry?: boolean;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={OB.textMuted}
      keyboardType={keyboardType}
      multiline={multiline}
      secureTextEntry={secureTextEntry}
      style={{
        backgroundColor: OB.surfaceLift,
        borderWidth: 1,
        borderColor: OB.borderBright,
        borderRadius: 10,
        paddingHorizontal: 18,
        paddingVertical: multiline ? 18 : 17,
        minHeight: multiline ? 100 : undefined,
        color: OB.textPrimary,
        fontFamily: FONT_MONO,
        fontSize: 14,
        lineHeight: multiline ? 22 : undefined,
        textAlignVertical: multiline ? "top" : "center",
      }}
    />
  );
}

// Solid-fill chip — selected = solid green, unselected = transparent
export function ChoiceChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <BouncyPressable onPress={onPress}>
      <View
        style={{
          backgroundColor: selected ? OB.accent : "transparent",
          borderWidth: 1,
          borderColor: selected ? OB.accent : OB.borderBright,
          borderRadius: 7,
          paddingHorizontal: 16,
          paddingVertical: 11,
        }}
      >
        <Text
          style={{
            fontFamily: FONT_MONO,
            fontSize: 11,
            fontWeight: "700",
            color: selected ? "#000000" : OB.textSecondary,
            letterSpacing: 1.5,
            textTransform: "uppercase",
          }}
        >
          {label}
        </Text>
      </View>
    </BouncyPressable>
  );
}

export function NoticeCard({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <View
      style={{
        backgroundColor: OB.surfaceLift,
        borderTopWidth: 1,
        borderRightWidth: 1,
        borderBottomWidth: 1,
        borderLeftWidth: 3,
        borderTopColor: OB.border,
        borderRightColor: OB.border,
        borderBottomColor: OB.border,
        borderLeftColor: OB.borderBright,
        borderRadius: 10,
        padding: 20,
      }}
    >
      <Text style={[TYPO.h3, { marginBottom: 6 }]}>{title}</Text>
      <Text style={TYPO.body}>{body}</Text>
    </View>
  );
}
