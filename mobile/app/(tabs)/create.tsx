import React, { useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { OB, TYPO } from "../../src/theme/obsidian";
import { FadeUp, FieldLabel, BlinkingCursor, BouncyPressable, SectionLabel, Avatar, RuleBox, CTA } from "../../src/components/ui/primitives";

export default function CreateScreen() {
  const [proofType, setProofType] = useState(0);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: OB.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }} showsVerticalScrollIndicator={false}>
      <FadeUp delay={0}>
        <Text style={[TYPO.h1, { marginBottom: 12 }]}>New Pact</Text>
        <Text style={[TYPO.body, { marginBottom: 40 }]}>Stake capital. Commit publicly. No excuses.</Text>
      </FadeUp>

      <FadeUp delay={100}>
        <FieldLabel text="COMMITMENT" />
        <View style={{
          backgroundColor: OB.surface, borderWidth: 1, borderColor: OB.borderBright,
          borderRadius: 8, padding: 20, marginBottom: 32,
        }}>
          <Text style={[TYPO.h3, { color: OB.textPrimary }]}>Ship MVP by Friday</Text>
        </View>
      </FadeUp>

      <FadeUp delay={150}>
        <FieldLabel text="STAKE AMOUNT" />
        <View style={{
          backgroundColor: "#030A06", borderWidth: 1, borderColor: OB.accentGlow,
          borderRadius: 8, padding: 32, marginBottom: 24, alignItems: "center",
          flexDirection: "row", justifyContent: "center"
        }}>
          <Text style={TYPO.dataLg}>$50</Text>
          <BlinkingCursor />
        </View>
        <Text style={[TYPO.small, { textAlign: "center", marginTop: -12, marginBottom: 32 }]}>≈ 0.35 SOL</Text>
      </FadeUp>

      <FadeUp delay={200}>
        <FieldLabel text="DEADLINE" />
        <View style={{
          backgroundColor: OB.surface, borderWidth: 1, borderColor: OB.borderBright,
          borderRadius: 8, padding: 20, marginBottom: 32, flexDirection: "row", justifyContent: "space-between", alignItems: "center"
        }}>
          <Text style={TYPO.h3}>In 3 Days</Text>
          <Text style={TYPO.small}>APR 14, 2026</Text>
        </View>
      </FadeUp>

      <FadeUp delay={250}>
        <FieldLabel text="PROOF TYPE" />
        <View style={{ flexDirection: "row", gap: 12, marginBottom: 32 }}>
          {["PHOTO", "LINK", "TEXT"].map((t, i) => (
            <BouncyPressable key={t} onPress={() => setProofType(i)} style={{ flex: 1 }}>
              <View style={{
                backgroundColor: i === proofType ? OB.accentDim : OB.surface,
                borderWidth: 1, borderColor: i === proofType ? OB.accent : OB.borderBright,
                borderRadius: 8, padding: 18, alignItems: "center",
              }}>
                <Text style={[TYPO.label, { color: i === proofType ? OB.accent : OB.textSecondary, fontWeight: i === proofType ? "700" : "500" }]}>{t}</Text>
              </View>
            </BouncyPressable>
          ))}
        </View>
      </FadeUp>

      <FadeUp delay={300}>
        <SectionLabel label="VALIDATORS" />
        <View style={{ backgroundColor: OB.surface, borderWidth: 1, borderColor: OB.borderBright, borderRadius: 8, overflow: "hidden", marginBottom: 20 }}>
          {[{ name: "Alex Chen", letter: "A" }, { name: "Marcus Lee", letter: "M" }].map((v, i) => (
            <View key={v.letter} style={{ flexDirection: "row", alignItems: "center", gap: 16, padding: 18, borderBottomWidth: 1, borderBottomColor: OB.border }}>
              <Avatar letter={v.letter} size={32} bold />
              <Text style={[TYPO.h3, { flex: 1 }]}>{v.name}</Text>
              <Text style={[TYPO.label, { color: OB.accent }]}>ADDED</Text>
            </View>
          ))}
          <BouncyPressable>
            <View style={{ padding: 20, alignItems: "center", backgroundColor: OB.surfaceHover }}>
              <Text style={[TYPO.label, { color: OB.textSecondary }]}>+ ADD VALIDATOR</Text>
            </View>
          </BouncyPressable>
        </View>
        <RuleBox text="2 of 2 validators must approve" />
      </FadeUp>

      <FadeUp delay={350}>
        <View style={{ marginTop: 40 }}>
          <CTA label="CREATE PACT & STAKE $50" />
        </View>
      </FadeUp>
    </ScrollView>
  );
}
