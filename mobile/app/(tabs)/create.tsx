import React, { useEffect, useState } from "react";
import { View, Text, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { OB, TYPO, FONT_MONO } from "../../src/theme/obsidian";
import {
  BouncyPressable,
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
        paddingHorizontal: 24,
        paddingBottom: 140,
        paddingTop: 68,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Header ── */}
      <FadeUp delay={0}>
        <Text
          style={[
            TYPO.h1,
            { fontSize: 46, letterSpacing: -2.5, marginBottom: 2 },
          ]}
        >
          New
        </Text>
        <Text
          style={[
            TYPO.h1,
            { fontSize: 46, letterSpacing: -2.5, color: OB.accent, marginBottom: 32 },
          ]}
        >
          Pact.
        </Text>
      </FadeUp>

      {/* ── Circle selector ── */}
      <FadeUp delay={60}>
        <SectionLabel label="CIRCLE" />
        {isLoading ? (
          <NoticeCard title="Loading" body="Fetching circles..." />
        ) : !hasCircles ? (
          <View style={{ gap: 14 }}>
            <NoticeCard
              title="No circles"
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
                      backgroundColor: isSelected ? OB.accentDim : OB.surfaceLift,
                      borderWidth: 1,
                      borderColor: isSelected ? OB.accent : OB.borderBright,
                      borderLeftWidth: isSelected ? 3 : 1,
                      borderLeftColor: isSelected ? OB.accent : OB.borderBright,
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
                            width: 8,
                            height: 8,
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

      {/* ── Pact details ── */}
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

          {/* ── Stake ── */}
          <FadeUp delay={180}>
            <SectionLabel label="STAKE" />
            <InputField
              value={stakeAmount}
              onChangeText={setStakeAmount}
              placeholder="Amount"
              keyboardType="numeric"
            />

            {/* Dramatic stake preview */}
            <View
              style={{
                alignItems: "center",
                paddingVertical: 20,
                borderBottomWidth: 1,
                borderBottomColor: OB.border,
                marginBottom: 4,
              }}
            >
              <Text
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: stakeValid ? 48 : 36,
                  fontWeight: "700",
                  color: stakeValid ? OB.accent : OB.borderBright,
                  letterSpacing: -2,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {stakeValid ? formatCurrency(numericStake) : "$  —"}
              </Text>
              {stakeAmount.length > 0 && !stakeValid && (
                <Text
                  style={[
                    TYPO.small,
                    { color: OB.danger, marginTop: 6 },
                  ]}
                >
                  Enter a valid number
                </Text>
              )}
            </View>
          </FadeUp>

          {/* ── Deadline ── */}
          <FadeUp delay={240}>
            <SectionLabel label="DEADLINE" />
            <View style={{ flexDirection: "row", gap: 10 }}>
              {([1, 3, 7] as const).map((days) => {
                const isSelected = deadlineDays === days;
                return (
                  <BouncyPressable
                    key={days}
                    onPress={() => setDeadlineDays(days)}
                    style={{ flex: 1 }}
                  >
                    <View
                      style={{
                        backgroundColor: isSelected
                          ? OB.accent
                          : OB.surfaceLift,
                        borderWidth: 1,
                        borderColor: isSelected ? OB.accent : OB.borderBright,
                        borderRadius: 10,
                        paddingVertical: 20,
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 32,
                          fontWeight: "700",
                          color: isSelected ? "#000000" : OB.textSecondary,
                          letterSpacing: -1.5,
                          lineHeight: 34,
                          fontVariant: ["tabular-nums"],
                        }}
                      >
                        {days}
                      </Text>
                      <Text
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 9,
                          fontWeight: "600",
                          color: isSelected ? "#02140B" : OB.textMuted,
                          letterSpacing: 1.8,
                          textTransform: "uppercase",
                        }}
                      >
                        {days === 1 ? "DAY" : "DAYS"}
                      </Text>
                    </View>
                  </BouncyPressable>
                );
              })}
            </View>
          </FadeUp>

          {/* ── Submit ── */}
          <FadeUp delay={300}>
            {submitError && (
              <View style={{ marginTop: 20 }}>
                <NoticeCard title="Could not create" body={submitError} />
              </View>
            )}
            <View style={{ marginTop: 28 }}>
              <CTA
                label={
                  isSubmitting
                    ? "CREATING..."
                    : `STAKE ${formatCurrency(numericStake || 0)} · CREATE PACT`
                }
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
