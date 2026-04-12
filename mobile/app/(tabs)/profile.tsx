import React from "react";
import { ScrollView, Text, View } from "react-native";
import {
  CTA,
  FadeUp,
  MetricBox,
  NoticeCard,
  SectionLabel,
} from "../../src/components/ui/primitives";
import { usePactAuth } from "../../src/auth/PactAuthProvider";
import { useAppData } from "../../src/data/provider";
import {
  formatCurrency,
  formatSolBalance,
  formatWalletAddress,
  getProfileStats,
} from "../../src/data/selectors";
import { OB, TYPO } from "../../src/theme/obsidian";

export default function ProfileScreen() {
  const { commitments, currentUser, wallet } = useAppData();
  const { logout } = usePactAuth();

  if (!currentUser) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: OB.bg }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: 140,
          paddingTop: 64,
        }}
      >
        <NoticeCard
          title="Profile unavailable"
          body="Sign in to view your account."
        />
      </ScrollView>
    );
  }

  const stats = getProfileStats(commitments, currentUser.id);
  const walletUsdValue =
    wallet?.solUsdValue !== null && wallet?.solUsdValue !== undefined
      ? formatCurrency(wallet.solUsdValue)
      : "—";

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: OB.bg }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingBottom: 140,
        paddingTop: 64,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Header ── */}
      <FadeUp delay={0}>
        <Text style={[TYPO.label, { color: OB.accent, marginBottom: 10 }]}>
          PROFILE
        </Text>
        <Text style={[TYPO.h1, { marginBottom: 6 }]}>{currentUser.name}</Text>
        <Text style={[TYPO.body, { color: OB.textMuted, marginBottom: 28 }]}>
          {currentUser.email}
        </Text>

        {/* ── Wallet Card ── */}
        <View
          style={{
            backgroundColor: OB.surfaceHover,
            borderWidth: 1,
            borderColor: OB.accentDim,
            borderRadius: 16,
            padding: 26,
            overflow: "hidden",
          }}
        >
          <Text style={[TYPO.label, { color: OB.accent, marginBottom: 14 }]}>
            WALLET
          </Text>
          <Text style={TYPO.dataLg}>{walletUsdValue}</Text>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              marginTop: 14,
            }}
          >
            <Text style={[TYPO.body, { color: OB.textSecondary }]}>
              {wallet ? formatSolBalance(wallet.solBalance) : "Loading..."}
            </Text>
            {wallet && (
              <>
                <View
                  style={{
                    width: 1,
                    height: 12,
                    backgroundColor: OB.borderBright,
                  }}
                />
                <Text style={[TYPO.small, { color: OB.textMuted }]}>
                  {formatWalletAddress(wallet.publicKey)}
                </Text>
              </>
            )}
          </View>

          {wallet?.environment && (
            <View
              style={{
                alignSelf: "flex-start",
                marginTop: 16,
                backgroundColor: OB.accentDim,
                borderWidth: 1,
                borderColor: "rgba(0,255,136,0.15)",
                borderRadius: 4,
                paddingHorizontal: 9,
                paddingVertical: 4,
              }}
            >
              <Text
                style={[
                  TYPO.small,
                  {
                    color: OB.accent,
                    letterSpacing: 1.2,
                    textTransform: "uppercase",
                  },
                ]}
              >
                {wallet.environment}
              </Text>
            </View>
          )}
        </View>
      </FadeUp>

      {/* ── Stats ── */}
      <FadeUp delay={100}>
        <SectionLabel label="STATS" />
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <MetricBox
              value={String(stats.active)}
              label="ACTIVE"
              valueColor={OB.accent}
            />
            <MetricBox value={`${stats.winRate}%`} label="WIN RATE" />
          </View>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <MetricBox
              value={String(stats.validating)}
              label="VALIDATING"
            />
            <MetricBox
              value={formatCurrency(stats.totalStaked)}
              label="STAKED"
            />
          </View>
        </View>
      </FadeUp>

      {/* ── Sign Out ── */}
      <FadeUp delay={180}>
        <View style={{ marginTop: 48 }}>
          <CTA
            label="SIGN OUT"
            variant="secondary"
            onPress={() => void logout()}
          />
        </View>
      </FadeUp>
    </ScrollView>
  );
}
