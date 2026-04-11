import React from "react";
import { View, Text, ScrollView, Platform } from "react-native";
import { useRouter } from "expo-router";
import { OB, TYPO } from "../../src/theme/obsidian";
import { FadeUp, WalletDot, SectionLabel } from "../../src/components/ui/primitives";
import { PactCard } from "../../src/components/pact/PactCard";

export default function HomeScreen() {
  const router = useRouter();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: OB.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }} showsVerticalScrollIndicator={false}>
      <FadeUp delay={0}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 40 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
            <Text style={[TYPO.h1, { letterSpacing: 2, fontSize: 32 }]}>PACT</Text>
            <View style={{ width: 6, height: 6, backgroundColor: OB.accent, marginBottom: -6, marginLeft: 2 }} />
          </View>
          <View style={{
            flexDirection: "row", alignItems: "center", gap: 12,
            backgroundColor: OB.surface, borderWidth: 1, borderColor: OB.borderBright,
            borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10,
          }}>
            <WalletDot />
            <Text style={[TYPO.small, { color: OB.textSecondary, letterSpacing: 1.5, marginTop: Platform.OS === 'ios' ? 2 : 0 }]}>9xH3...mK2a</Text>
          </View>
        </View>
      </FadeUp>

      <FadeUp delay={100}>
        <View style={{
          backgroundColor: OB.surfaceHover, borderWidth: 1, borderColor: OB.accentDim,
          borderRadius: 16, padding: 32, marginBottom: 40, position: "relative", overflow: "hidden"
        }}>
          {/* Decorative mesh/glow */}
          <View style={{ position: "absolute", right: -60, top: -60, width: 160, height: 160, borderRadius: 80, backgroundColor: OB.accent, opacity: 0.04, transform: [{ scale: 2 }], filter: "blur(40px)" as any }} />
          
          <Text style={[TYPO.label, { color: OB.accent, marginBottom: 12 }]}>TOTAL ESCROWED</Text>
          <Text style={TYPO.dataXl}>$85.00</Text>
          
          <View style={{ position: "absolute", bottom: 32, right: 32, alignItems: "flex-end" }}>
            <Text style={[TYPO.label, { color: OB.textSecondary, marginBottom: 6 }]}>ACTIVE</Text>
            <Text style={[TYPO.dataMd, { color: OB.textPrimary }]}>3 PACTS</Text>
          </View>
        </View>
      </FadeUp>

      <FadeUp delay={150}>
        <SectionLabel label="ACTION REQUIRED" />
        <PactCard
          title="30min workout streak"
          stake="$20" time="6h left"
          status="PROOF DUE" statusVariant="amber"
          accentColor={OB.warning}
          validators={["S", "R"]}
          onPress={() => router.push("/pact/1")}
        />
      </FadeUp>

      <FadeUp delay={200}>
        <SectionLabel label="ACTIVE PACTS" />
        <PactCard
          title="Ship MVP by Friday"
          stake="$50" time="2d 6h left"
          status="ACTIVE" statusVariant="green"
          accentColor={OB.accent}
          validators={["A", "M", "J"]}
          progress={28}
          onPress={() => router.push("/pact/2")}
        />
      </FadeUp>

      <FadeUp delay={250}>
        <SectionLabel label="RESOLVED" />
        <PactCard
          title="Read 10 pages daily"
          stake="$15" time="3 days ago"
          status="WON" statusVariant="muted"
          accentColor={OB.textMuted}
        />
      </FadeUp>
    </ScrollView>
  );
}
