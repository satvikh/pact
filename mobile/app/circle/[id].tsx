import React, { useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { OB, TYPO } from "../../src/theme/obsidian";
import {
  Avatar,
  BackRow,
  CTA,
  FadeUp,
  MetricBox,
  NoticeCard,
  RuleBox,
  SectionLabel,
} from "../../src/components/ui/primitives";
import { PactCard } from "../../src/components/pact/PactCard";
import { useAppData } from "../../src/data/provider";
import {
  countApprovals,
  formatCurrency,
  formatDeadline,
  getAvatarLetter,
  getCommitmentStatusPresentation,
} from "../../src/data/selectors";

export default function CircleDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { circles, commitments, createCircleInvite, people } = useAppData();
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [isCreatingInvite, setIsCreatingInvite] = useState(false);
  const circle = typeof id === "string" ? circles.find((item) => item.id === id) : undefined;
  const goBackToCircles = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/(tabs)" as any);
  };

  if (!circle) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: OB.bg }}
        contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }}
      >
        <BackRow label="CIRCLES" onBack={goBackToCircles} />
        <NoticeCard title="Circle not found" body="This circle could not be loaded from the current data source." />
      </ScrollView>
    );
  }

  const circlePacts = commitments.filter((commitment) => commitment.circleId === circle.id);
  const members = circle.members.map((member) => {
    const person = people.find((candidate) => candidate.id === member.userId);
    return {
      ...member,
      name: person?.name ?? "Unknown member",
      email: person?.email ?? "",
    };
  });

  const handleInvite = async () => {
    setInviteError(null);
    setIsCreatingInvite(true);
    try {
      const invite = await createCircleInvite(circle.id);
      setInviteCode(invite.inviteCode);
    } catch (error) {
      setInviteError(error instanceof Error ? error.message : "Could not create invite");
    } finally {
      setIsCreatingInvite(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: OB.bg }}
      contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }}
      showsVerticalScrollIndicator={false}
    >
      <FadeUp delay={0}>
        <BackRow label="CIRCLES" onBack={goBackToCircles} />
        <Text style={[TYPO.h1, { marginBottom: 12 }]}>{circle.title}</Text>
        {circle.description ? (
          <Text style={[TYPO.body, { marginBottom: 28 }]}>{circle.description}</Text>
        ) : null}
        <View style={{ flexDirection: "row", gap: 16, marginBottom: 28 }}>
          <MetricBox value={String(circle.members.length)} label="MEMBERS" valueColor={OB.accent} />
          <MetricBox
            value={circle.chainSyncStatus.toUpperCase()}
            label="WALLET"
            valueColor={circle.chainSyncStatus === "synced" ? OB.accent : OB.warning}
          />
        </View>
        <RuleBox
          text={
            circle.chainSyncStatus === "synced"
              ? `Circle wallet ${circle.onchainCircleAddress ?? "ready"} backs pacts in this circle.`
              : circle.chainSyncError ?? "Circle wallet sync is pending."
          }
        />
      </FadeUp>

      <FadeUp delay={100}>
        <SectionLabel label="INVITE CODE" />
        {inviteCode ? (
          <View
            style={{
              backgroundColor: OB.surfaceHover,
              borderWidth: 1,
              borderColor: OB.accent,
              borderRadius: 8,
              padding: 20,
              marginBottom: 16,
              alignItems: "center",
            }}
          >
            <Text style={[TYPO.label, { color: OB.textSecondary, marginBottom: 8 }]}>SHARE THIS CODE</Text>
            <Text style={[TYPO.dataXl, { color: OB.accent }]}>{inviteCode}</Text>
          </View>
        ) : null}
        <CTA
          label={inviteCode ? "REFRESH INVITE CODE" : "GET INVITE CODE"}
          variant={inviteCode ? "secondary" : "primary"}
          onPress={handleInvite}
          disabled={isCreatingInvite}
        />
        {inviteError ? (
          <View style={{ marginTop: 16 }}>
            <NoticeCard title="Could not create invite" body={inviteError} />
          </View>
        ) : null}
      </FadeUp>

      <FadeUp delay={180}>
        <SectionLabel label="MEMBERS" />
        <View style={{ gap: 10 }}>
          {members.map((member) => (
            <View
              key={member.userId}
              style={{
                backgroundColor: OB.surface,
                borderWidth: 1,
                borderColor: OB.borderBright,
                borderRadius: 8,
                padding: 16,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
              }}
            >
              <Avatar letter={getAvatarLetter(member.name)} bold />
              <View style={{ flex: 1 }}>
                <Text style={TYPO.h3}>{member.name}</Text>
                <Text style={TYPO.small}>{member.role.toUpperCase()}</Text>
              </View>
            </View>
          ))}
        </View>
      </FadeUp>

      <FadeUp delay={260}>
        <SectionLabel label="CIRCLE PACTS" />
        {circlePacts.length > 0 ? (
          circlePacts.map((commitment) => {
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
          })
        ) : (
          <NoticeCard
            title="No pacts yet"
            body="Use the create tab to make the first pact inside this circle."
          />
        )}
      </FadeUp>
    </ScrollView>
  );
}
