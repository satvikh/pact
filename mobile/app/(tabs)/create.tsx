import React, { useEffect, useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { OB, TYPO } from "../../src/theme/obsidian";
import {
  CTA,
  ChoiceChip,
  FadeUp,
  FieldLabel,
  InputField,
  NoticeCard,
  RuleBox,
  SectionLabel,
} from "../../src/components/ui/primitives";
import { useAppData } from "../../src/data/provider";
import { formatCurrency } from "../../src/data/selectors";

type CreateMode = "pact" | "circle" | "join";

export default function CreateScreen() {
  const router = useRouter();
  const {
    acceptInvite,
    circles,
    createCircle,
    createCommitment,
    currentUser,
    isLoading,
  } = useAppData();
  const [mode, setMode] = useState<CreateMode>("pact");
  const [circleTitle, setCircleTitle] = useState("Launch Crew");
  const [circleDescription, setCircleDescription] = useState(
    "A small circle for shipping, proving, and keeping each other honest.",
  );
  const [inviteCode, setInviteCode] = useState("");
  const [selectedCircleId, setSelectedCircleId] = useState<string | null>(null);
  const [title, setTitle] = useState("Ship MVP by Friday");
  const [description, setDescription] = useState(
    "Finish the demo flow, submit proof, and let the circle validate it.",
  );
  const [stakeAmount, setStakeAmount] = useState("50");
  const [deadlineDays, setDeadlineDays] = useState(3);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!selectedCircleId && circles.length > 0) {
      setSelectedCircleId(circles[0].id);
    }
  }, [circles, selectedCircleId]);

  useEffect(() => {
    if (!isLoading && circles.length === 0 && mode === "pact") {
      setMode("circle");
    }
  }, [circles.length, isLoading, mode]);

  const selectedCircle = circles.find((circle) => circle.id === selectedCircleId);
  const validatorCount = selectedCircle
    ? selectedCircle.members.filter((member) => member.userId !== currentUser?.id).length
    : 0;

  const handleCreateCircle = async () => {
    setSubmitError(null);
    if (!circleTitle.trim()) {
      setSubmitError("Circle name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const circle = await createCircle({
        title: circleTitle,
        description: circleDescription,
      });
      router.push(`/circle/${circle.id}` as any);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not create circle");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinCircle = async () => {
    setSubmitError(null);
    if (!inviteCode.trim()) {
      setSubmitError("Enter a circle invite code.");
      return;
    }

    setIsSubmitting(true);
    try {
      const accepted = await acceptInvite(inviteCode);
      router.push(`/circle/${accepted.circleId}` as any);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not join circle");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreatePact = async () => {
    setSubmitError(null);
    const numericStake = Number(stakeAmount);

    if (!selectedCircleId) {
      setSubmitError("Create or join a circle first.");
      return;
    }
    if (selectedCircle?.chainSyncStatus !== "synced") {
      setSubmitError("This circle wallet is not ready yet. Open the circle and try again after sync.");
      return;
    }
    if (validatorCount < 1) {
      setSubmitError("Invite at least one other person to this circle before creating a pact.");
      return;
    }
    if (!title.trim()) {
      setSubmitError("Title is required.");
      return;
    }
    if (!Number.isFinite(numericStake) || numericStake <= 0) {
      setSubmitError("Stake amount must be a positive number.");
      return;
    }

    setIsSubmitting(true);
    try {
      const commitment = await createCommitment({
        circleId: selectedCircleId,
        title,
        description,
        stakeAmount,
        deadlineDays,
        validatorIds: [],
      });
      router.push(`/pact/${commitment.id}`);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not create pact");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderError = () =>
    submitError ? (
      <View style={{ marginTop: 16 }}>
        <NoticeCard title="Could not continue" body={submitError} />
      </View>
    ) : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: OB.bg }}
      contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }}
      showsVerticalScrollIndicator={false}
    >
      <FadeUp delay={0}>
        <Text style={[TYPO.h1, { marginBottom: 12 }]}>Create</Text>
        <Text style={[TYPO.body, { marginBottom: 20 }]}>
          Build a circle, join one with a code, or make a pact for your circle to validate.
        </Text>
        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
          <ChoiceChip label="PACT" selected={mode === "pact"} onPress={() => setMode("pact")} />
          <ChoiceChip label="CIRCLE" selected={mode === "circle"} onPress={() => setMode("circle")} />
          <ChoiceChip label="JOIN CODE" selected={mode === "join"} onPress={() => setMode("join")} />
        </View>
      </FadeUp>

      {mode === "circle" ? (
        <FadeUp delay={100}>
          <SectionLabel label="NEW CIRCLE" />
          <FieldLabel text="CIRCLE NAME" />
          <InputField value={circleTitle} onChangeText={setCircleTitle} placeholder="Launch Crew" />
          <View style={{ marginTop: 12 }}>
            <FieldLabel text="PURPOSE" />
            <InputField
              value={circleDescription}
              onChangeText={setCircleDescription}
              placeholder="What will this group hold each other to?"
              multiline
            />
          </View>
          <View style={{ marginTop: 20 }}>
            <RuleBox text="After creation, open the circle to generate one reusable invite code." />
          </View>
          {renderError()}
          <View style={{ marginTop: 32 }}>
            <CTA
              label={currentUser ? "CREATE CIRCLE" : "LOADING ACCOUNT"}
              onPress={handleCreateCircle}
              disabled={isSubmitting || !currentUser}
            />
          </View>
        </FadeUp>
      ) : null}

      {mode === "join" ? (
        <FadeUp delay={100}>
          <SectionLabel label="JOIN CIRCLE" />
          <FieldLabel text="INVITE CODE" />
          <InputField
            value={inviteCode}
            onChangeText={setInviteCode}
            placeholder="PACT-AB12"
          />
          <View style={{ marginTop: 20 }}>
            <RuleBox text="One code gets you into the circle. New pacts created there will use circle members as validators." />
          </View>
          {renderError()}
          <View style={{ marginTop: 32 }}>
            <CTA label="JOIN CIRCLE" onPress={handleJoinCircle} disabled={isSubmitting || !currentUser} />
          </View>
        </FadeUp>
      ) : null}

      {mode === "pact" ? (
        <>
          <FadeUp delay={100}>
            <SectionLabel label="CIRCLE" />
            {isLoading ? (
              <NoticeCard title="Loading circles" body="Hydrating your circles and pact roster." />
            ) : circles.length === 0 ? (
              <View style={{ gap: 16 }}>
                <NoticeCard
                  title="Create a circle first"
                  body="Pacts now live inside circles so members can validate each other."
                />
                <CTA label="CREATE A CIRCLE" onPress={() => setMode("circle")} />
              </View>
            ) : (
              <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
                {circles.map((circle) => (
                  <ChoiceChip
                    key={circle.id}
                    label={circle.title.toUpperCase()}
                    selected={selectedCircleId === circle.id}
                    onPress={() => setSelectedCircleId(circle.id)}
                  />
                ))}
              </View>
            )}
            {selectedCircle ? (
              <RuleBox
                text={
                  selectedCircle.chainSyncStatus === "synced"
                    ? `${validatorCount} circle member${validatorCount === 1 ? "" : "s"} will validate this pact.`
                    : `Circle wallet sync is ${selectedCircle.chainSyncStatus}. Pacts unlock once the circle wallet is synced.`
                }
              />
            ) : null}
          </FadeUp>

          <FadeUp delay={150}>
            <FieldLabel text="PACT" />
            <InputField value={title} onChangeText={setTitle} placeholder="Ship MVP by Friday" />
            <View style={{ marginTop: 12, marginBottom: 32 }}>
              <InputField
                value={description}
                onChangeText={setDescription}
                placeholder="Describe the proof your circle should expect."
                multiline
              />
            </View>
          </FadeUp>

          <FadeUp delay={200}>
            <FieldLabel text="STAKE AMOUNT" />
            <InputField
              value={stakeAmount}
              onChangeText={setStakeAmount}
              placeholder="50"
              keyboardType="numeric"
            />
            <Text style={[TYPO.small, { textAlign: "center", marginTop: 12, marginBottom: 32 }]}>
              {Number.isFinite(Number(stakeAmount))
                ? `${formatCurrency(Number(stakeAmount) || 0)} will be locked on create.`
                : "Enter a number"}
            </Text>
          </FadeUp>

          <FadeUp delay={250}>
            <FieldLabel text="DEADLINE" />
            <View style={{ flexDirection: "row", gap: 12, marginBottom: 32 }}>
              {[1, 3, 7].map((days) => (
                <ChoiceChip
                  key={days}
                  label={`${days} DAY${days > 1 ? "S" : ""}`}
                  selected={deadlineDays === days}
                  onPress={() => setDeadlineDays(days)}
                />
              ))}
            </View>
            <RuleBox text="Photo evidence opens validation for the circle." />
          </FadeUp>

          <FadeUp delay={300}>
            {renderError()}
            <View style={{ marginTop: 32 }}>
              <CTA
                label={`CREATE PACT & STAKE ${formatCurrency(Number(stakeAmount) || 0)}`}
                onPress={handleCreatePact}
                disabled={
                  isSubmitting ||
                  !currentUser ||
                  circles.length === 0 ||
                  selectedCircle?.chainSyncStatus !== "synced"
                }
              />
            </View>
          </FadeUp>
        </>
      ) : null}
    </ScrollView>
  );
}
