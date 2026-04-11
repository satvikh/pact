import React from "react";
import { View, Text, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { OB, TYPO } from "../../../src/theme/obsidian";
import { FadeUp, BackRow, Pill, RuleBox, CTA } from "../../../src/components/ui/primitives";
import { ValidatorItem } from "../../../src/components/pact/ValidatorItem";

export default function VoteScreen() {
  const router = useRouter();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: OB.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }} showsVerticalScrollIndicator={false}>
      <FadeUp delay={0}>
        <BackRow label="BACK" onBack={() => router.back()} />
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <Text style={TYPO.h1}>Review Proof</Text>
          <Pill label="VOTING OPEN" variant="amber" />
        </View>
        <Text style={[TYPO.body, { marginBottom: 32 }]}>Alex Chen submitted · 2h ago</Text>
      </FadeUp>

      <FadeUp delay={100}>
        <View style={{
          height: 220, borderRadius: 12, marginBottom: 20,
          borderWidth: 1, borderColor: OB.borderBright,
          alignItems: "center", justifyContent: "center",
          backgroundColor: OB.surfaceHover, position: "relative", overflow: "hidden"
        }}>
          {/* Generative Tech Wireframe Overlay */}
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, opacity: 0.15, flexDirection: "row", flexWrap: "wrap" }}>
            {Array.from({ length: 40 }).map((_, i) => (
              <View key={i} style={{ width: "10%", height: "25%", borderWidth: 0.5, borderColor: OB.textPrimary }} />
            ))}
          </View>
          <Text style={[TYPO.label, { color: OB.textSecondary, letterSpacing: 3 }]}>[ ATTACHMENT_DATA ]</Text>
        </View>
      </FadeUp>

      <FadeUp delay={150}>
        <View style={{ backgroundColor: OB.surface, padding: 20, borderRadius: 8, borderWidth: 1, borderColor: OB.borderBright, marginBottom: 32 }}>
          <Text style={[TYPO.body, { fontStyle: "italic", color: OB.textPrimary }]}>
            "Shipped the auth flow and dashboard. Pushed to staging at 11:47pm. PR #42 merged."
          </Text>
        </View>
      </FadeUp>

      <FadeUp delay={200}>
        <View style={{
          flexDirection: "row", justifyContent: "space-between", alignItems: "center",
          backgroundColor: "#040404", borderWidth: 1, borderColor: OB.borderBright,
          borderRadius: 8, paddingHorizontal: 20, paddingVertical: 18, marginBottom: 32,
        }}>
          <Text style={TYPO.label}>CONSENSUS</Text>
          <Text style={[TYPO.dataMd, { color: OB.accent }]}>1 / 3 APPROVED</Text>
        </View>
      </FadeUp>

      <FadeUp delay={250}>
        <View style={{ marginTop: 8, marginBottom: 40 }}>
          <Text style={[TYPO.label, { color: OB.textSecondary, marginBottom: 16 }]}>VOTER TALLY</Text>
          <ValidatorItem name="Marcus Lee" letter="M" status="approved" />
          <ValidatorItem name="Jordan Park" letter="J" status="pending" />
        </View>
      </FadeUp>

      <FadeUp delay={300}>
        <View style={{ flexDirection: "row", gap: 16 }}>
          <View style={{ flex: 1 }}><CTA label="REJECT" variant="danger" onPress={() => router.back()} /></View>
          <View style={{ flex: 1 }}><CTA label="APPROVE" variant="primary" onPress={() => router.back()} /></View>
        </View>
      </FadeUp>
    </ScrollView>
  );
}
