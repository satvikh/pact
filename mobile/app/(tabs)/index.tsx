import React from "react";
import { View, Text, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { OB, TYPO, FONT_MONO } from "../../src/theme/obsidian";
import {
  FadeUp,
  NoticeCard,
  SectionLabel,
  WalletDot,
} from "../../src/components/ui/primitives";
import { PactCard } from "../../src/components/pact/PactCard";
import { useAppData } from "../../src/data/provider";
import {
  countApprovals,
  formatCurrency,
  formatDeadline,
  formatSolBalance,
  formatWalletAddress,
  getAvatarLetter,
  getCommitmentStatusPresentation,
  groupCommitmentsForDashboard,
} from "../../src/data/selectors";

export default function HomeScreen() {
  const router = useRouter();
  const { commitments, currentUser, error, isLoading, wallet } = useAppData();

  const dashboard = currentUser
    ? groupCommitmentsForDashboard(commitments, currentUser.id)
    : { actionRequired: [], active: [], resolved: [] };

  const activeCommitmentIds = new Set(
    dashboard.actionRequired.map((c) => c.id)
  );
  const activeCards = dashboard.active.filter(
    (c) => !activeCommitmentIds.has(c.id)
  );

  const totalEscrowed = currentUser
    ? commitments
        .filter(
          (c) =>
            c.creatorId === currentUser.id && c.escrow.status === "locked"
        )
        .reduce((sum, c) => sum + c.stakeAmount, 0)
    : 0;

  const liveWalletUsdValue =
    wallet?.solUsdValue !== null && wallet?.solUsdValue !== undefined
      ? formatCurrency(wallet.solUsdValue)
      : "—";
  const liveWalletBalance = wallet ? formatSolBalance(wallet.solBalance) : null;

  const today = new Date();
  const dateStr = today
    .toLocaleDateString("en-US", { month: "short", day: "numeric" })
    .toUpperCase();

  const renderCommitmentCard = (commitment: (typeof commitments)[number]) => {
    const status = getCommitmentStatusPresentation(commitment.status);
    const approvals = countApprovals(commitment);
    const progress =
      commitment.status === "awaiting_proof"
        ? 35
        : commitment.status === "awaiting_votes"
        ? Math.round(
            (approvals / Math.max(commitment.validators.length, 1)) * 100
          )
        : undefined;

    return (
      <PactCard
        key={commitment.id}
        title={commitment.title}
        stake={formatCurrency(commitment.stakeAmount)}
        time={formatDeadline(commitment.deadline)}
        status={status.label}
        statusVariant={status.variant}
        accentColor={status.accentColor}
        validators={commitment.validators
          .map((v) => getAvatarLetter(v.user?.name ?? v.validatorId))
          .slice(0, 3)}
        progress={progress}
        onPress={() => router.push(`/pact/${commitment.id}`)}
      />
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: OB.bg }}
      contentContainerStyle={{
        paddingHorizontal: 24,
        paddingBottom: 140,
        paddingTop: 68,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Hero Header ── */}
      <FadeUp delay={0}>
        {/* Name + date row */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            justifyContent: "space-between",
            marginBottom: 18,
          }}
        >
          <Text
            style={[TYPO.h1, { fontSize: 46, letterSpacing: -2.5 }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {currentUser?.name.split(" ")[0] ?? "Resolve"}
          </Text>
          <Text
            style={[
              TYPO.label,
              { color: OB.textMuted, marginBottom: 7, letterSpacing: 2 },
            ]}
          >
            {dateStr}
          </Text>
        </View>

        {/* Thin rule */}
        <View
          style={{ height: 1, backgroundColor: OB.border, marginBottom: 18 }}
        />

        {/* Flat inline wallet strip */}
        {wallet ? (
          <View
            style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
          >
            <WalletDot />
            <Text
              style={[TYPO.dataMd, { color: OB.accent, fontSize: 17 }]}
            >
              {liveWalletUsdValue}
            </Text>
            <View
              style={{
                width: 1,
                height: 13,
                backgroundColor: OB.borderBright,
              }}
            />
            <Text style={[TYPO.small, { color: OB.textSecondary }]}>
              {liveWalletBalance}
            </Text>
            <View
              style={{
                width: 1,
                height: 13,
                backgroundColor: OB.borderBright,
              }}
            />
            <Text style={[TYPO.small, { color: OB.textMuted }]}>
              {formatWalletAddress(wallet.publicKey)}
            </Text>
          </View>
        ) : (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <WalletDot />
            <Text style={[TYPO.small, { color: OB.textMuted }]}>
              Syncing wallet...
            </Text>
          </View>
        )}
      </FadeUp>

      {/* ── Account Overview ── */}
      <FadeUp delay={80}>
        <View
          style={{
            marginTop: 28,
            backgroundColor: OB.surfaceHover,
            borderWidth: 1,
            borderColor: OB.accentDim,
            borderTopWidth: 2,
            borderTopColor: "rgba(0,255,136,0.4)",
            borderRadius: 14,
            padding: 26,
          }}
        >
          <Text
            style={[TYPO.label, { color: OB.textMuted, marginBottom: 12 }]}
          >
            LOCKED IN PACTS
          </Text>
          <Text style={TYPO.dataXl}>{formatCurrency(totalEscrowed)}</Text>

          {/* Data table row with vertical dividers */}
          <View
            style={{
              flexDirection: "row",
              marginTop: 24,
              borderTopWidth: 1,
              borderTopColor: OB.border,
              paddingTop: 18,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  TYPO.dataMd,
                  {
                    fontSize: 26,
                    color: OB.textPrimary,
                    fontVariant: ["tabular-nums"],
                  },
                ]}
              >
                {dashboard.active.length}
              </Text>
              <Text
                style={[TYPO.small, { color: OB.textMuted, marginTop: 5 }]}
              >
                ACTIVE
              </Text>
            </View>

            <View
              style={{
                width: 1,
                backgroundColor: OB.border,
                marginHorizontal: 6,
              }}
            />

            <View style={{ flex: 1, paddingLeft: 18 }}>
              <Text
                style={[
                  TYPO.dataMd,
                  {
                    fontSize: 26,
                    color:
                      dashboard.actionRequired.length > 0
                        ? OB.warning
                        : OB.textPrimary,
                    fontVariant: ["tabular-nums"],
                  },
                ]}
              >
                {dashboard.actionRequired.length}
              </Text>
              <Text
                style={[TYPO.small, { color: OB.textMuted, marginTop: 5 }]}
              >
                ACTION
              </Text>
            </View>

            <View
              style={{
                width: 1,
                backgroundColor: OB.border,
                marginHorizontal: 6,
              }}
            />

            <View style={{ flex: 1, paddingLeft: 18 }}>
              <Text
                style={[
                  TYPO.dataMd,
                  {
                    fontSize: 26,
                    color: OB.textPrimary,
                    fontVariant: ["tabular-nums"],
                  },
                ]}
              >
                {dashboard.resolved.length}
              </Text>
              <Text
                style={[TYPO.small, { color: OB.textMuted, marginTop: 5 }]}
              >
                DONE
              </Text>
            </View>
          </View>
        </View>
      </FadeUp>

      {/* ── Loading / Error ── */}
      {isLoading && (
        <FadeUp delay={120}>
          <View style={{ marginTop: 28 }}>
            <NoticeCard title="Loading" body="Fetching your pacts." />
          </View>
        </FadeUp>
      )}
      {!isLoading && error && (
        <FadeUp delay={120}>
          <View style={{ marginTop: 28 }}>
            <NoticeCard title="Error" body={error} />
          </View>
        </FadeUp>
      )}

      {/* ── Action Required ── */}
      {!isLoading && !error && dashboard.actionRequired.length > 0 && (
        <FadeUp delay={140}>
          <SectionLabel label="ACTION REQUIRED" />
          {dashboard.actionRequired.map(renderCommitmentCard)}
        </FadeUp>
      )}

      {/* ── Ongoing Pacts ── */}
      {!isLoading && !error && (
        <FadeUp delay={180}>
          <SectionLabel label="ONGOING PACTS" />
          {activeCards.length > 0 ? (
            activeCards.map(renderCommitmentCard)
          ) : (
            <NoticeCard title="No active pacts" body="Tap + to create one." />
          )}
        </FadeUp>
      )}

      {/* ── Resolved ── */}
      {!isLoading && !error && dashboard.resolved.length > 0 && (
        <FadeUp delay={220}>
          <SectionLabel label="RESOLVED" />
          {dashboard.resolved.map(renderCommitmentCard)}
        </FadeUp>
      )}
    </ScrollView>
  );
}
