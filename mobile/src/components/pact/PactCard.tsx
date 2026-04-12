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
  title, stake, time, status, statusVariant, accentColor, validators, progress, onPress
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
      <View style={{
        backgroundColor: OB.surface, borderWidth: 1, borderColor: OB.border,
        borderRadius: 12, padding: 20, marginBottom: 16,
        opacity: dimmed ? 0.6 : 1, overflow: "hidden"
      }}>
        {/* Refined Geometric Corner Accent */}
        <View style={{ 
          position: "absolute", left: -1, top: -1, width: 24, height: 24, 
          borderTopLeftRadius: 12, 
          borderTopWidth: 1.5, borderLeftWidth: 3, 
          borderColor: accentColor 
        }} />

        <Text style={[TYPO.h2, { color: dimmed ? OB.textSecondary : OB.textPrimary, marginBottom: 16 }]}>{title}</Text>

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 10 }}>
            <Text style={[TYPO.dataMd, { color: stakeColor }]}>{stake}</Text>
            <Text style={[TYPO.small, { color: OB.textSecondary }]}>{time}</Text>
          </View>
          <Pill label={status} variant={statusVariant} />
        </View>

        {validators && validators.length > 0 && (
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 20, borderTopWidth: 1, borderTopColor: OB.border, paddingTop: 16 }}>
            <View style={{ flexDirection: "row", marginRight: 12 }}>
              {validators.map((v, i) => (
                <View key={i} style={{ marginLeft: i > 0 ? -8 : 0, borderWidth: 2, borderColor: OB.surface, borderRadius: 12 }}>
                  <Avatar letter={v} size={22} />
                </View>
              ))}
            </View>
            <Text style={TYPO.small}>{validators.length} VALIDATORS</Text>
          </View>
        )}

        {progress !== undefined && <ProgressBar fill={progress} />}
      </View>
    </BouncyPressable>
  );
}
