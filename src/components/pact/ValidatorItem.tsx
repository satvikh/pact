import React from "react";
import { View, Text } from "react-native";
import { OB, TYPO } from "../../theme/obsidian";
import { Avatar } from "../ui/primitives";

interface ValidatorItemProps {
  name: string;
  letter: string;
  status: "pending" | "approved" | "rejected";
}

export function ValidatorItem({ name, letter, status }: ValidatorItemProps) {
  const statusText = status === "approved" ? "APPROVED" : status === "rejected" ? "REJECTED" : "PENDING";
  const statusColor = status === "approved" ? OB.accent : status === "rejected" ? OB.danger : OB.textMuted;
  const isActionable = status !== "pending";

  return (
    <View style={{
      flexDirection: "row", alignItems: "center", gap: 16,
      paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: OB.border,
    }}>
      <Avatar letter={letter} size={36} bold />
      <Text style={[TYPO.h3, { flex: 1 }]}>{name}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {isActionable && <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: statusColor }} />}
        <Text style={[TYPO.label, { color: statusColor }]}>{statusText}</Text>
      </View>
    </View>
  );
}
