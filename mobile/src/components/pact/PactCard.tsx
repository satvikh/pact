import React from "react";
import { View, Text } from "react-native";
import { OB, TYPO } from "../../theme/obsidian";
import { BouncyPressable, Avatar, Pill, ProgressBar } from "../ui/primitives";

interface PactCardProps {
  title: string;
  stake: string;
  time: string;
  status: string;
  statusVariant: "green" | "amber" | "red" | "muted";
  accentColor: string;
  validators?: string[];
  progress?: number;
  onPress?: () => void;
}

export function PactCard({
  title,
  stake,
  time,
  status,
  statusVariant,
  accentColor,
  validators,
  progress,
  onPress,
}: PactCardProps) {
  const stakeColor =
    statusVariant === "green"
      ? OB.accent
      : statusVariant === "amber"
      ? OB.warning
      : statusVariant === "red"
      ? OB.danger
      : OB.textMuted;
  const dimmed = statusVariant === "muted";

  return (
    <BouncyPressable onPress={onPress}>
      <View
        style={{
          backgroundColor: OB.surfaceLift,
          borderWidth: 1,
          borderColor: OB.borderBright,
          borderRadius: 14,
          marginBottom: 14,
          opacity: dimmed ? 0.5 : 1,
          overflow: "hidden",
          flexDirection: "row",
          shadowColor: "#000",
          shadowOpacity: 0.6,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 3 },
        }}
      >
        {/* Left accent bar OKAYYYYYYYY */}
        <View
          style={{
            width: 4,
            backgroundColor: accentColor,
            opacity: dimmed ? 0.3 : 1,
          }}
        />

        <View style={{ flex: 1, padding: 22 }}>
          <Text
            style={[
              TYPO.h2,
              {
                color: dimmed ? OB.textSecondary : OB.textPrimary,
                marginBottom: 18,
              },
            ]}
          >
            {title}
          </Text>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "baseline", gap: 10 }}
            >
              <Text style={[TYPO.dataMd, { color: stakeColor, fontSize: 19 }]}>
                {stake}
              </Text>
              <Text style={[TYPO.small, { color: OB.textSecondary }]}>
                {time}
              </Text>
            </View>
            <Pill label={status} variant={statusVariant} />
          </View>

          {validators && validators.length > 0 && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 18,
                borderTopWidth: 1,
                borderTopColor: OB.border,
                paddingTop: 14,
              }}
            >
              <View style={{ flexDirection: "row", marginRight: 12 }}>
                {validators.map((v, i) => (
                  <View
                    key={i}
                    style={{
                      marginLeft: i > 0 ? -8 : 0,
                      borderWidth: 2,
                      borderColor: OB.surfaceLift,
                      borderRadius: 14,
                    }}
                  >
                    <Avatar letter={v} size={26} />
                  </View>
                ))}
              </View>
              <Text style={[TYPO.small, { color: OB.textSecondary }]}>
                {validators.length} validator{validators.length !== 1 ? "s" : ""}
              </Text>
            </View>
          )}

          {progress !== undefined && <ProgressBar fill={progress} />}
        </View>
      </View>
    </BouncyPressable>
  );
}
