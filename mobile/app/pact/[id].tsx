import React, { useState } from "react";
import { Image, Linking, View, Text, ScrollView } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OB, TYPO } from "../../src/theme/obsidian";
import {
  BackRow,
  CTA,
  FadeUp,
  MetricBox,
  NoticeCard,
  Pill,
  RuleBox,
  FieldLabel,
  InputField,
} from "../../src/components/ui/primitives";
import { ValidatorItem } from "../../src/components/pact/ValidatorItem";
import { useAppData } from "../../src/data/provider";
import {
  canEditCommitment,
  canSubmitProof,
  canVoteOnCommitment,
  countApprovals,
  countRejections,
  formatCurrency,
  formatDeadline,
  formatProofTypeLabel,
  getCommitmentStatusPresentation,
  getEffectiveCommitmentStatus,
  getUserName,
  getValidatorStatus,
} from "../../src/data/selectors";

function calendarDate(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export default function DetailScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { currentUser, getCommitment, cancelPact, updateCommitmentDetails } = useAppData();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [receiptError, setReceiptError] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDeadline, setEditDeadline] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const commitment = typeof id === "string" ? getCommitment(id) : undefined;
  const goBackToPacts = () => {
    router.replace("/(tabs)" as any);
  };

  if (!commitment) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: OB.bg }}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 60,
          paddingBottom: insets.bottom + 32,
        }}
      >
        <BackRow label="PACTS" onBack={goBackToPacts} />
        <NoticeCard title="Commitment not found" body="This Pact could not be loaded from the current data source." />
      </ScrollView>
    );
  }

  const lifecycleStatus = getEffectiveCommitmentStatus(commitment);
  const status = getCommitmentStatusPresentation(commitment);
  const approvals = countApprovals(commitment);
  const rejections = countRejections(commitment);
  const viewerId = currentUser?.id ?? "";
  const allowSubmitProof = canSubmitProof(commitment, viewerId);
  const allowVote = canVoteOnCommitment(commitment, viewerId);
  const allowEdit = canEditCommitment(commitment, viewerId);
  const startEditing = () => {
    setEditError(null);
    setEditTitle(commitment.title);
    setEditDescription(commitment.description ?? "");
    setEditDeadline(calendarDate(new Date(commitment.deadline)));
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setEditError(null);
    setIsEditing(false);
  };

  const handleSaveEdit = async () => {
    setEditError(null);

    if (!editTitle.trim()) {
      setEditError("Title is required.");
      return;
    }

    const parsedDeadline = new Date(commitment.deadline);
    const [year, month, day] = editDeadline.split("-").map(Number);
    if (calendarDate(parsedDeadline) !== editDeadline) parsedDeadline.setFullYear(year, month - 1, day);
    if (!Number.isFinite(parsedDeadline.getTime()) || calendarDate(parsedDeadline) !== editDeadline) {
      setEditError("Choose a valid deadline date.");
      return;
    }

    setIsSavingEdit(true);
    try {
      await updateCommitmentDetails(commitment.id, {
        title: editTitle,
        description: editDescription,
        deadline: parsedDeadline.toISOString(),
      });
      setIsEditing(false);
    } catch (error) {
      setEditError(error instanceof Error ? error.message : "Could not update commitment");
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: OB.bg }}
      contentContainerStyle={{
        paddingHorizontal: 24,
        paddingTop: 60,
        paddingBottom: insets.bottom + 36,
      }}
      showsVerticalScrollIndicator={false}
    >
      <FadeUp delay={0}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32 }}>
          <BackRow label="PACTS" onBack={goBackToPacts} />
          <Pill label={status.label} variant={status.variant} />
        </View>
        <Text style={[TYPO.h1, { marginBottom: 20, lineHeight: 36 }]}>{commitment.title}</Text>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 16, marginBottom: 40 }}>
          <Text style={TYPO.dataXl}>{formatCurrency(commitment.stakeAmount)}</Text>
          <Text style={[TYPO.label, { color: OB.textMuted }]}>AT STAKE</Text>
        </View>
        {commitment.description ? <Text style={[TYPO.body, { marginBottom: 32 }]}>{commitment.description}</Text> : null}
      </FadeUp>

      {allowEdit ? (
        <FadeUp delay={60}>
          {isEditing ? (
            <View
              style={{
                backgroundColor: OB.surface,
                borderWidth: 1,
                borderColor: OB.borderBright,
                borderRadius: 16,
                padding: 20,
                gap: 14,
                marginBottom: 28,
              }}
            >
              <FieldLabel text="EDIT TITLE" />
              <InputField value={editTitle} onChangeText={setEditTitle} placeholder="Commitment title" />
              <FieldLabel text="EDIT DESCRIPTION" />
              <InputField
                value={editDescription}
                onChangeText={setEditDescription}
                placeholder="What exactly are you committing to ship?"
                multiline
              />
              <FieldLabel text="EDIT DEADLINE" rightElement={<Text style={TYPO.small}>YYYY-MM-DD</Text>} />
              <InputField value={editDeadline} onChangeText={setEditDeadline} placeholder="2026-04-15" />
              <RuleBox text="You can edit the title, description and date before proof is due or submitted. The original local time stays the same." />
              {editError ? <NoticeCard title="Could not save edit" body={editError} /> : null}
              <View style={{ gap: 12, marginTop: 4 }}>
                <CTA label="SAVE CHANGES" onPress={handleSaveEdit} disabled={isSavingEdit} />
                <CTA label="CANCEL" variant="secondary" onPress={cancelEditing} disabled={isSavingEdit} />
              </View>
            </View>
          ) : (
            <View style={{ marginBottom: 24 }}>
              {editError ? <NoticeCard title="Could not cancel" body={editError}/> : null}
              <CTA label={confirmCancel ? "CONFIRM CANCELLATION" : "CANCEL PACT & REFUND"} variant="secondary" onPress={async ()=>{
                if (!confirmCancel) return setConfirmCancel(true);
                try { await cancelPact(commitment.id); }
                catch (error) { setEditError(error instanceof Error ? error.message : "Retry cancellation"); }
                finally { setConfirmCancel(false); }
              }} />
              <CTA label="EDIT DETAILS" variant="secondary" onPress={startEditing} />
            </View>
          )}
        </FadeUp>
      ) : null}

      <FadeUp delay={100}>
        <View style={{ gap: 12, marginBottom: 16 }}>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <MetricBox value={formatDeadline(commitment.deadline)} label="DEADLINE" valueColor={status.accentColor} />
            <MetricBox value={formatProofTypeLabel(commitment.proofType)} label="PROOF TYPE" />
          </View>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <MetricBox value={String(commitment.validators.length)} label="VALIDATORS" />
            <MetricBox value={`${approvals} / ${commitment.validators.length}`} label="APPROVED" valueColor={OB.accent} />
          </View>
        </View>
        <RuleBox
          text={`${Math.floor(commitment.validators.length / 2) + 1} of ${commitment.validators.length} validators must approve. Rejections: ${rejections}. Missed proof or a full tie forfeits the stake. If votes are missing and neither side has a majority 24 hours after the deadline, the stake is refunded.`}
        />
      </FadeUp>

      <FadeUp delay={200}>
        <View style={{ marginTop: 28, marginBottom: 8 }}>
          <Text style={[TYPO.label, { color: OB.textSecondary, marginBottom: 10 }]}>VALIDATION STATUS</Text>
          <View
            style={{
              backgroundColor: OB.surfaceLift,
              borderWidth: 1,
              borderColor: OB.border,
              borderRadius: 10,
              paddingHorizontal: 12,
              overflow: "hidden",
            }}
          >
            {commitment.validators.map((validator, index) => (
              <ValidatorItem
                key={validator.id}
                name={getUserName(validator.user)}
                letter={getUserName(validator.user).charAt(0).toUpperCase()}
                status={getValidatorStatus(commitment, validator.validatorId)}
                isLast={index === commitment.validators.length - 1}
              />
            ))}
          </View>
        </View>
      </FadeUp>

      <FadeUp delay={300}>
        {commitment.proof ? (
          <View style={{ marginBottom: 20 }}>
            <Image
              source={{ uri: commitment.proof.imageUrl }}
              style={{
                width: "100%",
                height: 220,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: OB.borderBright,
                marginBottom: 12,
                backgroundColor: OB.surface,
              }}
              resizeMode="cover"
            />
            <NoticeCard
              title="Photo evidence submitted"
              body={commitment.proof.note ?? "Evidence uploaded."}
            />
          </View>
        ) : null}
        <NoticeCard title={status.label} body={`Demo escrow · ${commitment.escrow.status.replace("_"," ")}`} />
        {commitment.escrow.mode === "spl_token" && commitment.environment === "devnet" ? (
          <View style={{ gap: 8, marginTop: 8 }}>
            {[
              ["STAKE", commitment.escrow.lockSignature],
              ["REFUND", commitment.escrow.refundSignature],
            ].map(([action, signature]) => signature ? (
              <Text key={action} accessibilityRole="link" style={[TYPO.label, { color: OB.accent }]}
                onPress={() => {
                  setReceiptError(false);
                  void Linking.openURL(`https://explorer.solana.com/tx/${encodeURIComponent(signature)}?cluster=devnet`)
                    .catch(() => setReceiptError(true));
                }}>
                {action} RECEIPT ON DEVNET
              </Text>
            ) : null)}
            {receiptError ? <Text style={TYPO.small}>Could not open Solana Explorer.</Text> : null}
          </View>
        ) : null}
        <View style={{ gap: 12, marginTop: 8 }}>
          {allowSubmitProof ? (
            <CTA label="SUBMIT PROOF" density="compact" onPress={() => router.push(`/pact/${id}/submit`)} />
          ) : null}
          {allowVote ? (
            <CTA label="REVIEW PROOF" variant="secondary" density="compact" onPress={() => router.push(`/pact/${id}/vote`)} />
          ) : null}
        </View>
        <View style={{ marginTop: 28, gap: 10 }}>
          <Text style={[TYPO.label, { color: OB.textSecondary, marginBottom: 2 }]}>TIMELINE</Text>
          {commitment.timeline.map((event) => (
            <View
              key={`${event.type}-${event.at}`}
              style={{
                backgroundColor: OB.surfaceLift,
                borderWidth: 1,
                borderColor: OB.border,
                borderRadius: 10,
                paddingVertical: 14,
                paddingHorizontal: 16,
              }}
            >
              <Text style={[TYPO.h3, { marginBottom: 4 }]}>{event.label}</Text>
              <Text style={[TYPO.small, { color: OB.textSecondary, letterSpacing: 0.3 }]}>
                {new Date(event.at).toLocaleString()}
              </Text>
            </View>
          ))}
        </View>
      </FadeUp>
    </ScrollView>
  );
}
