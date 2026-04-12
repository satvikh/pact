import React, { useEffect, useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { OB, TYPO } from "../../src/theme/obsidian";
import {
  BouncyPressable,
  ChoiceChip,
  CTA,
  FadeUp,
  InputField,
  NoticeCard,
  SectionLabel,
} from "../../src/components/ui/primitives";
import { useAppData } from "../../src/data/provider";
import { formatCurrency } from "../../src/data/selectors";

export default function CreateScreen() {
  const router = useRouter();
  const { circles, createCommitment, currentUser, isLoading } = useAppData();

  const [selectedCircleId, setSelectedCircleId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stakeAmount, setStakeAmount] = useState("");
  const [deadlineDays, setDeadlineDays] = useState(3);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!selectedCircleId && circles.length > 0) {
      setSelectedCircleId(circles[0].id);
    }
  }, [circles, selectedCircleId]);

  const numericStake = Number(stakeAmount);
  const stakeValid =
    stakeAmount.length > 0 && Number.isFinite(numericStake) && numericStake > 0;

  const canCreate =
    !isSubmitting &&
    !!currentUser &&
    !!selectedCircleId &&
    title.trim().length > 0 &&
    stakeValid;

  const handleCreatePact = async () => {
    setSubmitError(null);

    if (!selectedCircleId) {
      setSubmitError("Select a circle for this pact.");
      return;
    }
    if (!title.trim()) {
      setSubmitError("Title is required.");
      return;
    }
    if (!stakeValid) {
      setSubmitError("Enter a valid stake amount.");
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
      setSubmitError(
        error instanceof Error ? error.message : "Could not create pact"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasCircles = circles.length > 0;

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
        <Text style={[TYPO.h1, { marginBottom: 32 }]}>Create</Text>
      </FadeUp>

      {/* ── Circle selector ── */}
      <FadeUp delay={60}>
        <SectionLabel label="CIRCLE" />
        {isLoading ? (
          <NoticeCard title="Loading" body="Fetching circles..." />
        ) : !hasCircles ? (
          <View style={{ gap: 14 }}>
            <NoticeCard
              title="No circles yet"
              body="Create or join a circle in Settings before making a pact."
            />
            <CTA
              label="GO TO SETTINGS"
              variant="secondary"
              onPress={() => router.navigate("/(tabs)/profile" as any)}
            />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {circles.map((circle) => {
              const isSelected = selectedCircleId === circle.id;
              const otherMembers = circle.members.filter(
                (m) => m.userId !== currentUser?.id
              ).length;
              return (
                <BouncyPressable
                  key={circle.id}
                  onPress={() => setSelectedCircleId(circle.id)}
                >
                  <View
                    style={{
                      backgroundColor: isSelected ? OB.accentDim : OB.surface,
                      borderWidth: 1,
                      borderColor: isSelected ? OB.accent : OB.borderBright,
                      borderRadius: 12,
                      padding: 18,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <Text
                      style={[
                        TYPO.h3,
                        {
                          color: isSelected ? OB.accent : OB.textPrimary,
                        },
                      ]}
                    >
                      {circle.title}
                    </Text>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      {isSelected && (
                        <View
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: 4,
                            backgroundColor: OB.accent,
                          }}
                        />
                      )}
                      <Text style={[TYPO.small, { color: OB.textMuted }]}>
                        {otherMembers} member{otherMembers !== 1 ? "s" : ""}
                      </Text>
                    </View>
                  </View>
                </BouncyPressable>
              );
            })}
          </View>
        )}
      </FadeUp>

      {/* ── Pact details (only when circles exist) ── */}
      {hasCircles && (
        <>
          <FadeUp delay={120}>
            <SectionLabel label="PACT" />
            <View style={{ gap: 12 }}>
              <InputField
                value={title}
                onChangeText={setTitle}
                placeholder="Title"
              />
              <InputField
                value={description}
                onChangeText={setDescription}
                placeholder="Description (optional)"
                multiline
              />
            </View>
          </FadeUp>

          <FadeUp delay={180}>
            <SectionLabel label="STAKE" />
            <InputField
              value={stakeAmount}
              onChangeText={setStakeAmount}
              placeholder="50"
              keyboardType="numeric"
            />
            {stakeAmount.length > 0 && (
              <Text
                style={[
                  TYPO.small,
                  {
                    textAlign: "center",
                    marginTop: 10,
                    fontSize: 12,
                    color: stakeValid ? OB.accent : OB.danger,
                  },
                ]}
              >
                {stakeValid
                  ? formatCurrency(numericStake)
                  : "Enter a valid number"}
              </Text>
            )}
          </FadeUp>

          <FadeUp delay={240}>
            <SectionLabel label="DEADLINE" />
            <View style={{ flexDirection: "row", gap: 12 }}>
              {[1, 3, 7].map((days) => (
                <ChoiceChip
                  key={days}
                  label={`${days} DAY${days > 1 ? "S" : ""}`}
                  selected={deadlineDays === days}
                  onPress={() => setDeadlineDays(days)}
                />
              ))}
            </View>
          </FadeUp>

          <FadeUp delay={300}>
            {submitError && (
              <View style={{ marginTop: 20 }}>
                <NoticeCard title="Could not create" body={submitError} />
              </View>
            )}
            <View style={{ marginTop: 28 }}>
              <CTA
                label={`CREATE PACT · STAKE ${formatCurrency(numericStake || 0)}`}
                onPress={handleCreatePact}
                disabled={!canCreate}
              />
            </View>
          </FadeUp>
        </>
      )}
    </ScrollView>
  );
}
