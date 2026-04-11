import React from "react";
import { View, Text, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { OB, TYPO } from "../../../src/theme/obsidian";
import { FadeUp, BackRow, BouncyPressable, FieldLabel, RuleBox, CTA } from "../../../src/components/ui/primitives";

export default function ProofScreen() {
  const router = useRouter();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: OB.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }} showsVerticalScrollIndicator={false}>
      <FadeUp delay={0}>
        <BackRow label="BACK" onBack={() => router.back()} />
        <Text style={[TYPO.h1, { marginBottom: 12 }]}>Submit Proof</Text>
        <Text style={[TYPO.body, { marginBottom: 40 }]}>30min workout streak · $20 at stake</Text>
      </FadeUp>

      <FadeUp delay={100}>
        <BouncyPressable>
          <View style={{
            borderWidth: 1.5, borderColor: OB.accentGlow, borderRadius: 16,
            borderStyle: "dashed", padding: 48, alignItems: "center", marginBottom: 32,
            backgroundColor: OB.accentDim,
          }}>
            {/* Geometric Crosshair Icon */}
            <View style={{ width: 32, height: 32, position: "relative", marginBottom: 20 }}>
              <View style={{ position: "absolute", left: 15, top: 0, bottom: 0, width: 2, backgroundColor: OB.accent, opacity: 0.8 }} />
              <View style={{ position: "absolute", top: 15, left: 0, right: 0, height: 2, backgroundColor: OB.accent, opacity: 0.8 }} />
            </View>
            <Text style={[TYPO.h3, { marginBottom: 8 }]}>Upload Evidence</Text>
            <Text style={TYPO.small}>TAP TO SELECT FROM CAMERA ROLL</Text>
          </View>
        </BouncyPressable>
      </FadeUp>

      <FadeUp delay={200}>
        <FieldLabel text="FIELD NOTES (OPTIONAL)" />
        <View style={{
          backgroundColor: OB.surface, borderWidth: 1, borderColor: OB.borderBright,
          borderRadius: 8, padding: 20, marginBottom: 32, minHeight: 120,
        }}>
          <Text style={TYPO.body}>
            "35 minutes on the treadmill at Gold's Gym. Heart rate monitor confirmed 148 avg BPM throughout..."
          </Text>
        </View>
      </FadeUp>

      <FadeUp delay={300}>
        <RuleBox text="Notifying: Sarah K, Ryan M" icon="//" />
        <View style={{ marginTop: 40 }}>
          <CTA label="SUBMIT FOR REVIEW" onPress={() => router.back()} />
          <Text style={[TYPO.small, { textAlign: "center", marginTop: 20 }]}>VALIDATORS WILL BE NOTIFIED IMMEDIATELY</Text>
        </View>
      </FadeUp>
    </ScrollView>
  );
}
