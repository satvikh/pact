import React from "react";
import { View, Text, ScrollView } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { OB, TYPO } from "../../src/theme/obsidian";
import { FadeUp, BackRow, Pill, MetricBox, RuleBox, CTA } from "../../src/components/ui/primitives";
import { ValidatorItem } from "../../src/components/pact/ValidatorItem";

export default function DetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: OB.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }} showsVerticalScrollIndicator={false}>
      <FadeUp delay={0}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32 }}>
          <BackRow label="PACTS" onBack={() => router.back()} />
          <Pill label="ACTIVE" variant="green" />
        </View>
        <Text style={[TYPO.h1, { marginBottom: 20, lineHeight: 36 }]}>Ship MVP by Friday</Text>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 16, marginBottom: 40 }}>
          <Text style={TYPO.dataXl}>$50</Text>
          <Text style={[TYPO.label, { color: OB.textMuted }]}>AT STAKE</Text>
        </View>
      </FadeUp>

      <FadeUp delay={100}>
        <View style={{ gap: 16, marginBottom: 32 }}>
          <View style={{ flexDirection: "row", gap: 16 }}>
            <MetricBox value="2d 6h" label="DEADLINE" valueColor={OB.warning} />
            <MetricBox value="Photo" label="PROOF TYPE" />
          </View>
          <View style={{ flexDirection: "row", gap: 16 }}>
            <MetricBox value="3" label="VALIDATORS" />
            <MetricBox value="0 / 3" label="APPROVED" valueColor={OB.accent} />
          </View>
        </View>
        <RuleBox text="2 of 3 validators must approve" />
      </FadeUp>

      <FadeUp delay={200}>
        <View style={{ marginTop: 32, marginBottom: 40 }}>
          <Text style={[TYPO.label, { color: OB.textSecondary, marginBottom: 16 }]}>VALIDATION STATUS</Text>
          <ValidatorItem name="Alex Chen" letter="A" status="pending" />
          <ValidatorItem name="Marcus Lee" letter="M" status="pending" />
          <ValidatorItem name="Jordan Park" letter="J" status="pending" />
        </View>
      </FadeUp>

      <FadeUp delay={300}>
        <CTA label="SUBMIT PROOF" onPress={() => router.push(`/pact/${id}/submit`)} />
        <View style={{ marginTop: 16 }}>
          <CTA label="REVIEW PROOF (DEMO)" variant="secondary" onPress={() => router.push(`/pact/${id}/vote`)} />
        </View>
      </FadeUp>
    </ScrollView>
  );
}
