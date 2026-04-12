import React from "react";
import { View, Text } from "react-native";
import { OB, TYPO, FONT_MONO } from "../../theme/obsidian";
import { Avatar } from "../ui/primitives";

interface ValidatorItemProps {
  name: string;
  letter: string;
  status: "pending" | "approved" | "rejected";
  /** Omit bottom divider (e.g. last row in a card). */
  isLast?: boolean;
}

export function ValidatorItem({ name, letter, status, isLast }: ValidatorItemProps) {
  const statusText = status === "approved" ? "APPROVED" : status === "rejected" ? "REJECTED" : "PENDING";
  const statusColor = status === "approved" ? OB.accent : status === "rejected" ? OB.danger : OB.warning;
  const isActionable = status !== "pending";

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        paddingVertical: 14,
        paddingHorizontal: 4,
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: OB.border,
      }}
    >
      <Avatar letter={letter} size={34} bold />
      <Text style={[TYPO.h3, { flex: 1, minWidth: 0 }]} numberOfLines={1}>
        {name}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minWidth: 96, justifyContent: "flex-end" }}>
        {isActionable ? <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: statusColor }} /> : null}
        <Text
          style={{
            fontFamily: FONT_MONO,
            fontSize: 11,
            fontWeight: "700",
            letterSpacing: 1.1,
            color: statusColor,
            textTransform: "uppercase",
          }}
        >
          {statusText}
        </Text>
      </View>
    </View>
  );
}
