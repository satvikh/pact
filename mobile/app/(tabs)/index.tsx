import React from "react";
import { View, Text, ScrollView, Platform, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { OB, TYPO } from "../../src/theme/obsidian";
import { FadeUp, NoticeCard, SectionLabel, WalletDot } from "../../src/components/ui/primitives";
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
  const { circles, commitments, currentUser, error, isLoading, wallet } = useAppData();

  const dashboard = currentUser
    ? groupCommitmentsForDashboard(commitments, currentUser.id)
    : { actionRequired: [], active: [], resolved: [] };
  const activeCommitmentIds = new Set(dashboard.actionRequired.map((commitment) => commitment.id));
  const activeCards = dashboard.active.filter((commitment) => !activeCommitmentIds.has(commitment.id));
  const totalEscrowed =
    currentUser
      ? commitments
          .filter(
            (commitment) =>
              commitment.creatorId === currentUser.id && commitment.escrow.status === "locked",
          )
          .reduce((sum, commitment) => sum + commitment.stakeAmount, 0)
      : 0;
  const liveWalletBalance = wallet
    ? formatSolBalance(wallet.solBalance)
    : "loading";
  const liveWalletUsdValue =
    wallet?.solUsdValue !== null && wallet?.solUsdValue !== undefined
      ? formatCurrency(wallet.solUsdValue)
      : "unavailable";
  const liveWalletRate = wallet ? `SOL @ ${formatCurrency(wallet.solUsdPrice)}` : "live api";

  const renderCommitmentCard = (commitment: (typeof commitments)[number]) => {
    const status = getCommitmentStatusPresentation(commitment.status);
    const approvals = countApprovals(commitment);
    const progress =
      commitment.status === "awaiting_proof"
        ? 35
        : commitment.status === "awaiting_votes"
          ? Math.round((approvals / Math.max(commitment.validators.length, 1)) * 100)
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
          .map((validator) => getAvatarLetter(validator.user?.name ?? validator.validatorId))
          .slice(0, 3)}
        progress={progress}
        onPress={() => router.push(`/pact/${commitment.id}`)}
      />
    );
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: OB.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }} showsVerticalScrollIndicator={false}>
      <FadeUp delay={0}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 40 }}>
          <View style={{ gap: 8 }}>
            <Text style={[TYPO.label, { color: OB.accent }]}>HOME DASHBOARD</Text>
            <Text style={[TYPO.h1, { letterSpacing: -0.8, fontSize: 30 }]}>
              {currentUser ? `Welcome back, ${currentUser.name.split(" ")[0]}` : "PACT"}
            </Text>
            <Text style={TYPO.body}>
              Track your live balance, active commitments, and anything that needs a response.
            </Text>
          </View>
          <View style={{
            flexDirection: "row", alignItems: "center", gap: 12,
            backgroundColor: OB.surface, borderWidth: 1, borderColor: OB.borderBright,
            borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10,
          }}>
            <WalletDot />
            <View style={{ alignItems: "flex-end", gap: 2 }}>
              <Text style={[TYPO.dataMd, { color: OB.accent, fontSize: 12 }]}>
                {liveWalletUsdValue}
              </Text>
              <Text style={[TYPO.small, { color: OB.textSecondary, letterSpacing: 1.5, marginTop: Platform.OS === 'ios' ? 2 : 0 }]}>
                {wallet ? `${liveWalletBalance} - ${formatWalletAddress(wallet.publicKey)}` : "loading"}
              </Text>
            </View>
          </View>
        </View>
      </FadeUp>

      <FadeUp delay={100}>
        <View style={{
          backgroundColor: OB.surfaceHover, borderWidth: 1, borderColor: OB.accentDim,
          borderRadius: 16, padding: 32, marginBottom: 40, position: "relative", overflow: "hidden"
        }}>
          <View style={{ position: "absolute", right: -60, top: -60, width: 160, height: 160, borderRadius: 80, backgroundColor: OB.accent, opacity: 0.04, transform: [{ scale: 2 }], filter: "blur(40px)" as any }} />
          
          <Text style={[TYPO.label, { color: OB.accent, marginBottom: 12 }]}>ACCOUNT OVERVIEW</Text>
          <Text style={TYPO.dataXl}>{formatCurrency(totalEscrowed)}</Text>
          <Text style={[TYPO.body, { marginTop: 10, maxWidth: 280 }]}>
            Capital currently locked across your active Pacts. Open any card below to submit proof,
            review votes, or inspect resolution status.
          </Text>
          
          <View style={{ position: "absolute", bottom: 32, right: 32, alignItems: "flex-end" }}>
            <Text style={[TYPO.label, { color: OB.textSecondary, marginBottom: 6 }]}>LIVE WALLET</Text>
            <Text style={[TYPO.dataMd, { color: OB.textPrimary }]}>{liveWalletUsdValue}</Text>
            <Text style={[TYPO.small, { color: OB.textMuted, marginTop: 6, textTransform: "uppercase" }]}>
              {wallet ? `${liveWalletBalance} - ${liveWalletRate}` : "live api"}
            </Text>
          </View>
        </View>
      </FadeUp>

      {isLoading ? (
        <FadeUp delay={150}>
          <NoticeCard title="Loading dashboard" body="Hydrating commitments, wallet state, and your demo workspace." />
        </FadeUp>
      ) : error ? (
        <FadeUp delay={150}>
          <NoticeCard title="Could not load data" body={error} />
        </FadeUp>
      ) : null}

      {!isLoading && !error ? (
        <FadeUp delay={150}>
          <SectionLabel label="YOUR CIRCLES" />
          {circles.length > 0 ? (
            <View style={{ gap: 12 }}>
              {circles.map((circle) => {
                const circlePacts = commitments.filter(
                  (commitment) => commitment.circleId === circle.id,
                );
                return (
                  <Pressable
                    key={circle.id}
                    onPress={() => router.push(`/circle/${circle.id}` as any)}
                  >
                    <View
                      style={{
                        backgroundColor: OB.surface,
                        borderWidth: 1,
                        borderColor: OB.borderBright,
                        borderRadius: 8,
                        padding: 18,
                        gap: 8,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 16,
                        }}
                      >
                        <Text style={TYPO.h3}>{circle.title}</Text>
                        <Text style={[TYPO.label, { color: OB.accent }]}>
                          {circle.members.length} MEMBERS
                        </Text>
                      </View>
                      <Text style={TYPO.body}>
                        {circle.description ?? "A private circle for pacts and validation."}
                      </Text>
                      <Text style={[TYPO.small, { color: OB.textSecondary }]}>
                        {circlePacts.length} pact{circlePacts.length === 1 ? "" : "s"} in this circle
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <NoticeCard
              title="No circles yet"
              body="Create a circle or join one with a code to start making pacts."
            />
          )}
        </FadeUp>
      ) : null}

      {!isLoading && !error ? (
        <FadeUp delay={200}>
          <SectionLabel label="ACTION REQUIRED" />
          {dashboard.actionRequired.length > 0 ? (
            dashboard.actionRequired.map(renderCommitmentCard)
          ) : (
            <NoticeCard
              title="Nothing blocking you"
              body="No commitments currently require proof or a vote from this account."
            />
          )}
        </FadeUp>
      ) : null}

      {!isLoading && !error ? (
        <FadeUp delay={250}>
        <SectionLabel label="ONGOING PACTS" />
          {activeCards.length > 0 ? (
            activeCards.map(renderCommitmentCard)
          ) : (
            <NoticeCard
              title="No active commitments"
              body="Create a new Pact to see it show up here once your backend data loads."
            />
          )}
        </FadeUp>
      ) : null}

      {!isLoading && !error ? (
        <FadeUp delay={300}>
        <SectionLabel label="RESOLVED" />
          {dashboard.resolved.length > 0 ? (
            dashboard.resolved.map(renderCommitmentCard)
          ) : (
            <NoticeCard title="No resolved history" body="Resolved commitments will show up here once votes close out." />
          )}
        </FadeUp>
      ) : null}
    </ScrollView>
  );
}
