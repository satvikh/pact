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
import { formatCurrency, getAvailableValidators } from "../../src/data/selectors";

export default function CreateScreen() {
  const router = useRouter();
  const { createCommitment, currentUser, isLoading, mode, people } = useAppData();
  const [title, setTitle] = useState("Ship MVP by Friday");
  const [description, setDescription] = useState(
    "Connect the mobile flow to the backend-shaped data layer and get the demo stable.",
  );
  const [stakeAmount, setStakeAmount] = useState("50");
  const [deadlineDays, setDeadlineDays] = useState(3);
  const [validatorIds, setValidatorIds] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const availableValidators = getAvailableValidators(people, currentUser?.id ?? "");

  useEffect(() => {
    if (validatorIds.length === 0 && availableValidators.length >= 2) {
      setValidatorIds(availableValidators.slice(0, 2).map((person) => person.id));
    }
  }, [availableValidators, validatorIds.length]);

  const toggleValidator = (validatorId: string) => {
    setValidatorIds((current) => {
      if (current.includes(validatorId)) {
        return current.filter((entry) => entry !== validatorId);
      }
      if (current.length >= 3) {
        return current;
      }
      return [...current, validatorId];
    });
  };

  const handleCreate = async () => {
    setSubmitError(null);
    const numericStake = Number(stakeAmount);

    if (!title.trim()) {
      setSubmitError("Title is required.");
      return;
    }
    if (!Number.isFinite(numericStake) || numericStake <= 0) {
      setSubmitError("Stake amount must be a positive number.");
      return;
    }
    if (validatorIds.length < 2 || validatorIds.length > 3) {
      setSubmitError("Select between 2 and 3 validators.");
      return;
    }

    setIsSubmitting(true);
    try {
      const commitment = await createCommitment({
        title,
        description,
        stakeAmount,
        deadlineDays,
        validatorIds,
      });
      router.push(`/pact/${commitment.id}`);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not create commitment");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: OB.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }} showsVerticalScrollIndicator={false}>
      <FadeUp delay={0}>
        <Text style={[TYPO.h1, { marginBottom: 12 }]}>New Pact</Text>
        <Text style={[TYPO.body, { marginBottom: 12 }]}>Stake capital. Commit publicly. No excuses.</Text>
        <Text style={TYPO.small}>DATA SOURCE: {mode.toUpperCase()}</Text>
      </FadeUp>

      <FadeUp delay={100}>
        <FieldLabel text="COMMITMENT" />
        <InputField value={title} onChangeText={setTitle} placeholder="Ship MVP by Friday" />
        <View style={{ marginTop: 12, marginBottom: 32 }}>
          <InputField
            value={description}
            onChangeText={setDescription}
            placeholder="Describe what this commitment covers."
            multiline
          />
        </View>
      </FadeUp>

      <FadeUp delay={150}>
        <FieldLabel text="STAKE AMOUNT" />
        <InputField
          value={stakeAmount}
          onChangeText={setStakeAmount}
          placeholder="50"
          keyboardType="numeric"
        />
        <Text style={[TYPO.small, { textAlign: "center", marginTop: 12, marginBottom: 32 }]}>
          {Number.isFinite(Number(stakeAmount)) ? `${formatCurrency(Number(stakeAmount) || 0)} will be locked on create.` : "Enter a number"}
        </Text>
      </FadeUp>

      <FadeUp delay={200}>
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
        <RuleBox text={`This commitment will be due ${deadlineDays} day${deadlineDays > 1 ? "s" : ""} after creation.`} />
      </FadeUp>

      <FadeUp delay={250}>
        <FieldLabel text="PROOF TYPE" />
        <View style={{ flexDirection: "row", gap: 12, marginBottom: 32 }}>
          <ChoiceChip label="SCREENSHOT" selected />
        </View>
      </FadeUp>

      <FadeUp delay={300}>
        <SectionLabel label="VALIDATORS" />
        {isLoading ? (
          <NoticeCard title="Loading people" body="Hydrating the demo collaborator list." />
        ) : availableValidators.length === 0 ? (
          <NoticeCard
            title="No validators available"
            body="Mock mode seeds collaborators automatically. API mode will need real people data once auth lands."
          />
        ) : (
          <View
            style={{
              backgroundColor: OB.surface,
              borderWidth: 1,
              borderColor: OB.borderBright,
              borderRadius: 8,
              padding: 16,
              marginBottom: 20,
              gap: 12,
            }}
          >
            {availableValidators.map((person) => {
              const selected = validatorIds.includes(person.id);
              return (
                <View
                  key={person.id}
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 16,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={TYPO.h3}>{person.name}</Text>
                    <Text style={TYPO.small}>{person.email}</Text>
                  </View>
                  <ChoiceChip
                    label={selected ? "ADDED" : "ADD"}
                    selected={selected}
                    onPress={() => toggleValidator(person.id)}
                  />
                </View>
              );
            })}
          </View>
        )}
        <RuleBox text={`Majority vote applies. ${validatorIds.length} validator${validatorIds.length === 1 ? "" : "s"} selected.`} />
      </FadeUp>

      <FadeUp delay={350}>
        {submitError ? (
          <View style={{ marginBottom: 16 }}>
            <NoticeCard title="Could not create commitment" body={submitError} />
          </View>
        ) : null}
        <View style={{ marginTop: 40 }}>
          <CTA
            label={`CREATE PACT & STAKE ${formatCurrency(Number(stakeAmount) || 0)}`}
            onPress={handleCreate}
            disabled={isSubmitting || !currentUser}
          />
        </View>
      </FadeUp>
    </ScrollView>
  );
}
