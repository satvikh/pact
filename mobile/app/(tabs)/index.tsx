import React from "react";
import { View, Text, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { OB, TYPO } from "../../src/theme/obsidian";
import {
  BouncyPressable,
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
  const { circles, commitments, currentUser, error, isLoading, wallet } =
    useAppData();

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

  const liveWalletBalance = wallet
    ? formatSolBalance(wallet.solBalance)
    : null;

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
        paddingHorizontal: 20,
        paddingBottom: 140,
        paddingTop: 64,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Header ── */}
      <FadeUp delay={0}>
        <Text
          style={[TYPO.label, { color: OB.accent, marginBottom: 10 }]}
        >
          HOME
        </Text>
        <Text style={[TYPO.h1, { marginBottom: 20 }]}>
          {currentUser
            ? `Welcome back,\n${currentUser.name.split(" ")[0]}`
            : "Resolve"}
        </Text>

        {/* Wallet strip */}
        {wallet ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              backgroundColor: OB.surface,
              borderWidth: 1,
              borderColor: OB.borderBright,
              borderRadius: 10,
              paddingVertical: 12,
              paddingHorizontal: 16,
              alignSelf: "flex-start",
            }}
          >
            <WalletDot />
            <Text
              style={[TYPO.dataMd, { color: OB.accent, fontSize: 15 }]}
            >
              {liveWalletUsdValue}
            </Text>
            <View
              style={{
                width: 1,
                height: 14,
                backgroundColor: OB.borderBright,
              }}
            />
            <Text style={[TYPO.small, { color: OB.textSecondary }]}>
              {liveWalletBalance} · {formatWalletAddress(wallet.publicKey)}
            </Text>
          </View>
        ) : (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              backgroundColor: OB.surface,
              borderWidth: 1,
              borderColor: OB.border,
              borderRadius: 10,
              paddingVertical: 12,
              paddingHorizontal: 16,
              alignSelf: "flex-start",
            }}
          >
            <WalletDot />
            <Text style={[TYPO.small, { color: OB.textMuted }]}>
              Loading wallet...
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
            borderRadius: 16,
            padding: 28,
            overflow: "hidden",
          }}
        >
          <Text
            style={[TYPO.label, { color: OB.accent, marginBottom: 14 }]}
          >
            LOCKED IN PACTS
          </Text>
          <Text style={TYPO.dataXl}>{formatCurrency(totalEscrowed)}</Text>

          <View
            style={{
              height: 1,
              backgroundColor: OB.border,
              marginTop: 24,
              marginBottom: 22,
            }}
          />

          <View style={{ flexDirection: "row", gap: 32 }}>
            <View>
              <Text
                style={[
                  TYPO.dataMd,
                  { color: OB.textPrimary, fontSize: 22 },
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
            <View>
              <Text
                style={[
                  TYPO.dataMd,
                  {
                    color:
                      dashboard.actionRequired.length > 0
                        ? OB.warning
                        : OB.textPrimary,
                    fontSize: 22,
                  },
                ]}
              >
                {dashboard.actionRequired.length}
              </Text>
              <Text
                style={[TYPO.small, { color: OB.textMuted, marginTop: 5 }]}
              >
                NEED ACTION
              </Text>
            </View>
            <View>
              <Text
                style={[
                  TYPO.dataMd,
                  { color: OB.textPrimary, fontSize: 22 },
                ]}
              >
                {dashboard.resolved.length}
              </Text>
              <Text
                style={[TYPO.small, { color: OB.textMuted, marginTop: 5 }]}
              >
                RESOLVED
              </Text>
            </View>
          </View>
        </View>
      </FadeUp>

      {/* ── Loading / Error ── */}
      {isLoading && (
        <FadeUp delay={140}>
          <View style={{ marginTop: 28 }}>
            <NoticeCard title="Loading" body="Fetching your pacts and wallet." />
          </View>
        </FadeUp>
      )}
      {!isLoading && error && (
        <FadeUp delay={140}>
          <View style={{ marginTop: 28 }}>
            <NoticeCard title="Could not load data" body={error} />
          </View>
        </FadeUp>
      )}

      {/* ── Circles ── */}
      {!isLoading && !error && (
        <FadeUp delay={140}>
          <SectionLabel label="CIRCLES" />
          {circles.length > 0 ? (
            <View style={{ gap: 10 }}>
              {circles.map((circle) => {
                const circlePacts = commitments.filter(
                  (c) => c.circleId === circle.id
                );
                return (
                  <BouncyPressable
                    key={circle.id}
                    onPress={() =>
                      router.push(`/circle/${circle.id}` as any)
                    }
                  >
                    <View
                      style={{
                        backgroundColor: OB.surface,
                        borderWidth: 1,
                        borderColor: OB.borderBright,
                        borderRadius: 12,
                        padding: 20,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                          marginBottom: 8,
                        }}
                      >
                        <Text style={TYPO.h3}>{circle.title}</Text>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 5,
                          }}
                        >
                          <Text
                            style={[
                              TYPO.small,
                              { color: OB.textSecondary },
                            ]}
                          >
                            {circle.members.length} members
                          </Text>
                          <Text
                            style={{ color: OB.textMuted, fontSize: 16 }}
                          >
                            ›
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={TYPO.body}
                        numberOfLines={2}
                      >
                        {circle.description ??
                          "A private circle for pacts and validation."}
                      </Text>
                      {circlePacts.length > 0 && (
                        <Text
                          style={[
                            TYPO.small,
                            { color: OB.accent, marginTop: 10 },
                          ]}
                        >
                          {circlePacts.length} pact
                          {circlePacts.length === 1 ? "" : "s"}
                        </Text>
                      )}
                    </View>
                  </BouncyPressable>
                );
              })}
            </View>
          ) : (
            <NoticeCard
              title="No circles yet"
              body="Join or create a circle to start making pacts."
            />
          )}
        </FadeUp>
      )}

      {/* ── Action Required ── */}
      {!isLoading && !error && dashboard.actionRequired.length > 0 && (
        <FadeUp delay={180}>
          <SectionLabel label="ACTION REQUIRED" />
          {dashboard.actionRequired.map(renderCommitmentCard)}
        </FadeUp>
      )}

      {/* ── Ongoing Pacts ── */}
      {!isLoading && !error && (
        <FadeUp delay={220}>
          <SectionLabel label="ONGOING PACTS" />
          {activeCards.length > 0 ? (
            activeCards.map(renderCommitmentCard)
          ) : (
            <NoticeCard
              title="No active pacts"
              body="Create a new pact to track a commitment."
            />
          )}
        </FadeUp>
      )}

      {/* ── Resolved (only when populated) ── */}
      {!isLoading && !error && dashboard.resolved.length > 0 && (
        <FadeUp delay={260}>
          <SectionLabel label="RESOLVED" />
          {dashboard.resolved.map(renderCommitmentCard)}
        </FadeUp>
      )}
    </ScrollView>
  );
}
