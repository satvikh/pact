import React, { useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { OB, TYPO } from "../../src/theme/obsidian";
import {
  BackRow,
  CTA,
  FadeUp,
  MetricBox,
  NoticeCard,
  Pill,
  RuleBox,
} from "../../src/components/ui/primitives";
import { ValidatorItem } from "../../src/components/pact/ValidatorItem";
import { useAppData } from "../../src/data/provider";
import {
  canSubmitProof,
  canVoteOnCommitment,
  countApprovals,
  countRejections,
  formatCurrency,
  formatDeadline,
  getCommitmentStatusPresentation,
  getUserName,
  getValidatorStatus,
} from "../../src/data/selectors";

export default function DetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { currentUser, getCommitment, resolveCommitment } = useAppData();
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const commitment = typeof id === "string" ? getCommitment(id) : undefined;

  if (!commitment) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: OB.bg }}
        contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }}
      >
        <BackRow label="PACTS" onBack={() => router.back()} />
        <NoticeCard title="Commitment not found" body="This Pact could not be loaded from the current data source." />
      </ScrollView>
    );
  }

  const status = getCommitmentStatusPresentation(commitment.status);
  const approvals = countApprovals(commitment);
  const rejections = countRejections(commitment);
  const viewerId = currentUser?.id ?? "";
  const allowSubmitProof = canSubmitProof(commitment, viewerId);
  const allowVote = canVoteOnCommitment(commitment, viewerId);
  const canResolve =
    commitment.creatorId === viewerId && commitment.status === "awaiting_votes";

  const handleResolve = async () => {
    setResolveError(null);
    setIsResolving(true);
    try {
      await resolveCommitment(commitment.id);
    } catch (error) {
      setResolveError(error instanceof Error ? error.message : "Could not resolve commitment");
    } finally {
      setIsResolving(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: OB.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }} showsVerticalScrollIndicator={false}>
      <FadeUp delay={0}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32 }}>
          <BackRow label="PACTS" onBack={() => router.back()} />
          <Pill label={status.label} variant={status.variant} />
        </View>
        <Text style={[TYPO.h1, { marginBottom: 20, lineHeight: 36 }]}>{commitment.title}</Text>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 16, marginBottom: 40 }}>
          <Text style={TYPO.dataXl}>{formatCurrency(commitment.stakeAmount)}</Text>
          <Text style={[TYPO.label, { color: OB.textMuted }]}>AT STAKE</Text>
        </View>
        {commitment.description ? <Text style={[TYPO.body, { marginBottom: 32 }]}>{commitment.description}</Text> : null}
      </FadeUp>

      <FadeUp delay={100}>
        <View style={{ gap: 16, marginBottom: 32 }}>
          <View style={{ flexDirection: "row", gap: 16 }}>
            <MetricBox value={formatDeadline(commitment.deadline)} label="DEADLINE" valueColor={status.accentColor} />
            <MetricBox value={commitment.proofType} label="PROOF TYPE" />
          </View>
          <View style={{ flexDirection: "row", gap: 16 }}>
            <MetricBox value={String(commitment.validators.length)} label="VALIDATORS" />
            <MetricBox value={`${approvals} / ${commitment.validators.length}`} label="APPROVED" valueColor={OB.accent} />
          </View>
        </View>
        <RuleBox text={`${Math.floor(commitment.validators.length / 2) + 1} of ${commitment.validators.length} validators must approve. Rejections: ${rejections}.`} />
      </FadeUp>

      <FadeUp delay={200}>
        <View style={{ marginTop: 32, marginBottom: 40 }}>
          <Text style={[TYPO.label, { color: OB.textSecondary, marginBottom: 16 }]}>VALIDATION STATUS</Text>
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
        {commitment.proof ? (
          <View style={{ marginBottom: 24 }}>
            <NoticeCard
              title="Proof submitted"
              body={commitment.proof.note ?? "Evidence uploaded and waiting for validator decisions."}
            />
          </View>
        ) : null}
        {commitment.status === "won" || commitment.status === "lost" ? (
          <View style={{ marginBottom: 24 }}>
            <NoticeCard
              title={commitment.status === "won" ? "Commitment won" : "Commitment lost"}
              body={
                commitment.status === "won"
                  ? `Escrow status: ${commitment.escrow.status}. Funds are marked as released.`
                  : `Escrow status: ${commitment.escrow.status}. Stake is marked as forfeited.`
              }
            />
          </View>
        ) : null}
        {allowSubmitProof ? (
          <CTA label="SUBMIT PROOF" onPress={() => router.push(`/pact/${id}/submit`)} />
        ) : null}
        {allowVote ? (
          <View style={{ marginTop: allowSubmitProof ? 16 : 0 }}>
            <CTA label="REVIEW PROOF" variant="secondary" onPress={() => router.push(`/pact/${id}/vote`)} />
          </View>
        ) : null}
        {canResolve ? (
          <View style={{ marginTop: allowSubmitProof || allowVote ? 16 : 0 }}>
            <CTA
              label="RUN RESOLUTION CHECK"
              variant="secondary"
              onPress={handleResolve}
              disabled={isResolving}
            />
          </View>
        ) : null}
        {resolveError ? (
          <View style={{ marginTop: 16 }}>
            <NoticeCard title="Could not resolve commitment" body={resolveError} />
          </View>
        ) : null}
        <View style={{ marginTop: 32, gap: 12 }}>
          <Text style={[TYPO.label, { color: OB.textSecondary }]}>TIMELINE</Text>
          {commitment.timeline.map((event) => (
            <View
              key={`${event.type}-${event.at}`}
              style={{
                backgroundColor: OB.surface,
                borderWidth: 1,
                borderColor: OB.border,
                borderRadius: 8,
                padding: 16,
              }}
            >
              <Text style={[TYPO.h3, { marginBottom: 6 }]}>{event.label}</Text>
              <Text style={TYPO.small}>{new Date(event.at).toLocaleString()}</Text>
            </View>
          ))}
        </View>
      </FadeUp>
    </ScrollView>
  );
}
