import React from "react";
import { ScrollView, Text, View } from "react-native";

import { CTA, FadeUp, MetricBox, NoticeCard, SectionLabel } from "../../src/components/ui/primitives";
import { usePactAuth } from "../../src/auth/PactAuthProvider";
import { useAppData } from "../../src/data/provider";
import {
  formatCurrency,
  formatSolBalance,
  formatWalletAddress,
  getProfileStats,
} from "../../src/data/selectors";
import { OB, TYPO } from "../../src/theme/obsidian";

const futureSections = [
  {
    title: "Notifications",
    body: "Delivery, reminders, and vote prompts will live here once the in-app inbox lands.",
  },
  {
    title: "Friends and circles",
    body: "Manage collaborators, circle membership, and trusted validators from one place.",
  },
  {
    title: "Coupons and referrals",
    body: "Referral boosts, token incentives, and growth experiments can plug into this area later.",
  },
  {
    title: "Invite codes and account tools",
    body: "Reserve space for shareable IDs, debug tools, and account-level controls without crowding Home.",
  },
];

export default function ProfileScreen() {
  const { commitments, currentUser, wallet } = useAppData();
  const { isConfigured, logout, session } = usePactAuth();

  if (!currentUser) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: OB.bg }}
        contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }}
      >
        <NoticeCard title="Profile unavailable" body="Sign in first to load account details." />
      </ScrollView>
    );
  }

  const stats = getProfileStats(commitments, currentUser.id);
  const walletValue =
    wallet?.solUsdValue !== null && wallet?.solUsdValue !== undefined
      ? formatCurrency(wallet.solUsdValue)
      : "Unavailable";

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: OB.bg }}
      contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }}
      showsVerticalScrollIndicator={false}
    >
      <FadeUp delay={0}>
        <Text style={[TYPO.label, { color: OB.accent, marginBottom: 10 }]}>PROFILE</Text>
        <Text style={[TYPO.h1, { marginBottom: 10 }]}>{currentUser.name}</Text>
        <Text style={[TYPO.body, { marginBottom: 24 }]}>{currentUser.email}</Text>

        <View
          style={{
            backgroundColor: OB.surface,
            borderWidth: 1,
            borderColor: OB.borderBright,
            borderRadius: 16,
            padding: 24,
            gap: 10,
          }}
        >
          <Text style={[TYPO.label, { color: OB.accent }]}>ACCOUNT WALLET</Text>
          <Text style={TYPO.dataLg}>{walletValue}</Text>
          <Text style={TYPO.body}>
            {wallet
              ? `${formatSolBalance(wallet.solBalance)} • ${formatWalletAddress(wallet.publicKey)}`
              : "Wallet still loading from the backend."}
          </Text>
          <Text style={TYPO.small}>
            {wallet ? `Environment: ${wallet.environment}` : "No wallet environment available yet."}
          </Text>
        </View>
      </FadeUp>

      <FadeUp delay={100}>
        <SectionLabel label="STATS" />
        <View style={{ gap: 16 }}>
          <View style={{ flexDirection: "row", gap: 16 }}>
            <MetricBox value={String(stats.active)} label="ACTIVE" valueColor={OB.accent} />
            <MetricBox value={`${stats.winRate}%`} label="WIN RATE" />
          </View>
          <View style={{ flexDirection: "row", gap: 16 }}>
            <MetricBox value={String(stats.validating)} label="VALIDATING" />
            <MetricBox value={formatCurrency(stats.totalStaked)} label="TOTAL STAKED" />
          </View>
        </View>
      </FadeUp>

      <FadeUp delay={160}>
        <SectionLabel label="ACCOUNT HUB" />
        <View style={{ gap: 16 }}>
          {futureSections.map((section) => (
            <NoticeCard key={section.title} title={section.title} body={section.body} />
          ))}
        </View>
      </FadeUp>

      <FadeUp delay={220}>
        <SectionLabel label="SESSION" />
        <View style={{ gap: 16 }}>
          <NoticeCard
            title="Environment"
            body={
              isConfigured
                ? "Supabase auth is configured and this account is using the live session flow."
                : "Supabase env vars are missing. This device can render the shell, but live auth is not configured."
            }
          />
          {session?.user.email ? (
            <NoticeCard
              title="Authenticated session"
              body={`Signed in through Supabase as ${session.user.email}.`}
            />
          ) : null}
          <CTA label="SIGN OUT" variant="secondary" onPress={() => void logout()} />
        </View>
      </FadeUp>
    </ScrollView>
  );
}
