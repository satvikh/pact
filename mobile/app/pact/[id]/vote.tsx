import React, { useState } from "react";
import { View, Text, ScrollView, Image } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { OB, TYPO } from "../../../src/theme/obsidian";
import { BackRow, CTA, FadeUp, NoticeCard, Pill } from "../../../src/components/ui/primitives";
import { ValidatorItem } from "../../../src/components/pact/ValidatorItem";
import { useAppData } from "../../../src/data/provider";
import {
  canVoteOnCommitment,
  countApprovals,
  formatCurrency,
  getCommitmentStatusPresentation,
  getUserName,
  getValidatorStatus,
} from "../../../src/data/selectors";

export default function VoteScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { castVote, currentUser, getCommitment } = useAppData();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const commitment = typeof id === "string" ? getCommitment(id) : undefined;
  const goBackToPact = () => {
    if (typeof id === "string") {
      router.replace(`/pact/${id}`);
      return;
    }

    router.replace("/(tabs)" as any);
  };

  if (!commitment || !currentUser) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: OB.bg }}
        contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }}
      >
        <BackRow label="BACK" onBack={goBackToPact} />
        <NoticeCard title="Voting unavailable" body="This commitment is not loaded in the current app state." />
      </ScrollView>
    );
  }

  const canVote = canVoteOnCommitment(commitment, currentUser.id);
  const status = getCommitmentStatusPresentation(commitment.status);

  const handleVote = async (decision: "approve" | "reject") => {
    setError(null);
    setIsSubmitting(true);
    try {
      await castVote(commitment.id, decision);
      router.replace(`/pact/${commitment.id}`);
    } catch (voteError) {
      setError(voteError instanceof Error ? voteError.message : "Could not record vote");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: OB.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }} showsVerticalScrollIndicator={false}>
      <FadeUp delay={0}>
        <BackRow label="BACK" onBack={goBackToPact} />
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <Text style={TYPO.h1}>Review Proof</Text>
          <Pill label={status.label} variant={status.variant} />
        </View>
        <Text style={[TYPO.body, { marginBottom: 32 }]}>
          {getUserName(commitment.creator)} submitted proof · {formatCurrency(commitment.stakeAmount)} at stake
        </Text>
      </FadeUp>

      <FadeUp delay={100}>
        {commitment.proof ? (
          <Image
            source={{ uri: commitment.proof.imageUrl }}
            style={{
              height: 220,
              borderRadius: 12,
              marginBottom: 20,
              borderWidth: 1,
              borderColor: OB.borderBright,
            }}
          />
        ) : (
          <NoticeCard title="No proof yet" body="This screen becomes actionable only after proof has been submitted." />
        )}
      </FadeUp>

      <FadeUp delay={150}>
        <View style={{ backgroundColor: OB.surface, padding: 20, borderRadius: 8, borderWidth: 1, borderColor: OB.borderBright, marginBottom: 32 }}>
          <Text style={[TYPO.body, { fontStyle: "italic", color: OB.textPrimary }]}>
            {commitment.proof?.note ?? "No validator note was provided."}
          </Text>
        </View>
      </FadeUp>

      <FadeUp delay={200}>
        <View style={{
          flexDirection: "row", justifyContent: "space-between", alignItems: "center",
          backgroundColor: "#040404", borderWidth: 1, borderColor: OB.borderBright,
          borderRadius: 8, paddingHorizontal: 20, paddingVertical: 18, marginBottom: 32,
        }}>
          <Text style={TYPO.label}>CONSENSUS</Text>
          <Text style={[TYPO.dataMd, { color: OB.accent }]}>{countApprovals(commitment)} / {commitment.validators.length} APPROVED</Text>
        </View>
      </FadeUp>

      <FadeUp delay={250}>
        <View style={{ marginTop: 8, marginBottom: 40 }}>
          <Text style={[TYPO.label, { color: OB.textSecondary, marginBottom: 16 }]}>VOTER TALLY</Text>
          {commitment.validators.map((validator) => (
            <ValidatorItem
              key={validator.id}
              name={getUserName(validator.user)}
              letter={getUserName(validator.user).charAt(0).toUpperCase()}
              status={getValidatorStatus(commitment, validator.validatorId)}
            />
          ))}
        </View>
      </FadeUp>

      <FadeUp delay={300}>
        {error ? (
          <View style={{ marginBottom: 16 }}>
            <NoticeCard title="Could not record vote" body={error} />
          </View>
        ) : null}
        <View style={{ flexDirection: "row", gap: 16 }}>
          <View style={{ flex: 1 }}><CTA label="REJECT" variant="danger" onPress={() => handleVote("reject")} disabled={!canVote || isSubmitting} /></View>
          <View style={{ flex: 1 }}><CTA label="APPROVE" variant="primary" onPress={() => handleVote("approve")} disabled={!canVote || isSubmitting} /></View>
        </View>
      </FadeUp>
    </ScrollView>
  );
}
