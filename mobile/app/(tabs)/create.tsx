import React, { useEffect, useMemo, useState } from "react";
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

const pad = (value: number) => String(value).padStart(2, "0");
const hourOptions = Array.from({ length: 24 }, (_, index) => pad(index));
const minuteOptions = ["00", "15", "30", "45"];

const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const parseLocalDeadline = (dateKey: string, time: string): Date | null => {
  if (!dateKey || !/^\d{2}:\d{2}$/.test(time)) {
    return null;
  }

  const parsed = new Date(`${dateKey}T${time}:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export default function CreateScreen() {
  const router = useRouter();
  const { circles, createCommitment, currentUser, isLoading } = useAppData();

  const [selectedCircleId, setSelectedCircleId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stakeAmount, setStakeAmount] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedHour, setSelectedHour] = useState<string | null>(null);
  const [selectedMinute, setSelectedMinute] = useState<string | null>(null);
  const [openTimeDropdown, setOpenTimeDropdown] = useState<null | "hour" | "minute">(null);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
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
  const deadlineTime =
    selectedHour !== null && selectedMinute !== null
      ? `${selectedHour}:${selectedMinute}`
      : "";
  const deadline = parseLocalDeadline(selectedDate, deadlineTime);
  const deadlineValid = Boolean(deadline && deadline.getTime() > Date.now());
  const calendarDays = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const entries: Array<{ key: string; dateKey: string | null; day: number | null }> = [];

    for (let index = 0; index < firstDay; index += 1) {
      entries.push({ key: `blank-${index}`, dateKey: null, day: null });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateKey = `${year}-${pad(month + 1)}-${pad(day)}`;
      entries.push({ key: dateKey, dateKey, day });
    }

    return entries;
  }, [visibleMonth]);
  const monthLabel = visibleMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  const canCreate =
    !isSubmitting &&
    !!currentUser &&
    !!selectedCircleId &&
    title.trim().length > 0 &&
    stakeValid &&
    deadlineValid;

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
    if (!deadlineValid || !deadline) {
      setSubmitError("Choose a future deadline.");
      return;
    }

    setIsSubmitting(true);
    try {
      const commitment = await createCommitment({
        circleId: selectedCircleId,
        title,
        description,
        stakeAmount,
        deadline: deadline.toISOString(),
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
        <SectionLabel label="CIRCLE" compact />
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
            <SectionLabel label="PACT" compact />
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
            <SectionLabel label="STAKE" compact />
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
            <SectionLabel label="DEADLINE" compact />
            <View
              style={{
                backgroundColor: OB.surfaceLift,
                borderWidth: 1,
                borderColor: OB.borderBright,
                borderRadius: 14,
                padding: 14,
                gap: 12,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <BouncyPressable
                  onPress={() =>
                    setVisibleMonth(
                      new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1)
                    )
                  }
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: OB.borderBright,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text style={[TYPO.h3, { color: OB.textSecondary }]}>{"<"}</Text>
                  </View>
                </BouncyPressable>
                <Text style={[TYPO.h3, { color: OB.textPrimary }]}>{monthLabel}</Text>
                <BouncyPressable
                  onPress={() =>
                    setVisibleMonth(
                      new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1)
                    )
                  }
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: OB.borderBright,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text style={[TYPO.h3, { color: OB.textSecondary }]}>{">"}</Text>
                  </View>
                </BouncyPressable>
              </View>

              <View style={{ flexDirection: "row" }}>
                {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
                  <Text
                    key={`${day}-${index}`}
                    style={[
                      TYPO.small,
                      {
                        flex: 1,
                        textAlign: "center",
                        color: OB.textMuted,
                      },
                    ]}
                  >
                    {day}
                  </Text>
                ))}
              </View>

              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {calendarDays.map((entry) => {
                  const isSelected = entry.dateKey === selectedDate;
                  const isPast =
                    entry.dateKey !== null &&
                    new Date(`${entry.dateKey}T23:59:59`).getTime() < Date.now();

                  return (
                    <View key={entry.key} style={{ width: `${100 / 7}%` as any, padding: 3 }}>
                      {entry.dateKey ? (
                        <BouncyPressable
                          onPress={() => {
                            if (!isPast) {
                              setSelectedDate(entry.dateKey!);
                            }
                          }}
                          disabled={isPast}
                        >
                          <View
                            style={{
                              height: 38,
                              borderRadius: 8,
                              alignItems: "center",
                              justifyContent: "center",
                              backgroundColor: isSelected ? OB.accent : OB.surface,
                              borderWidth: 1,
                              borderColor: isSelected ? OB.accent : OB.border,
                              opacity: isPast ? 0.35 : 1,
                            }}
                          >
                            <Text
                              style={{
                                fontFamily: FONT_MONO,
                                fontSize: 13,
                                fontWeight: "700",
                                color: isSelected ? "#000000" : OB.textSecondary,
                                fontVariant: ["tabular-nums"],
                              }}
                            >
                              {entry.day}
                            </Text>
                          </View>
                        </BouncyPressable>
                      ) : (
                        <View style={{ height: 38 }} />
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
            <View style={{ marginTop: 12 }}>
              <View
                style={{
                  backgroundColor: OB.surfaceLift,
                  borderWidth: 1,
                  borderColor: OB.borderBright,
                  borderRadius: 14,
                  padding: 14,
                  gap: 14,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text style={[TYPO.h3, { color: OB.textPrimary }]}>Time</Text>
                  <Text
                    style={[
                      TYPO.small,
                      {
                        color:
                          selectedHour !== null && selectedMinute !== null
                            ? OB.accent
                            : OB.textMuted,
                        letterSpacing: 1.5,
                      },
                    ]}
                  >
                    {deadlineTime || "HH:MM"}
                  </Text>
                </View>

                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={{ flex: 1, gap: 10 }}>
                    <Text style={[TYPO.small, { color: OB.textMuted, letterSpacing: 1.5 }]}>
                      HOUR
                    </Text>
                    <BouncyPressable
                      onPress={() =>
                        setOpenTimeDropdown((current) =>
                          current === "hour" ? null : "hour"
                        )
                      }
                    >
                      <View
                        style={{
                          minHeight: 54,
                          borderRadius: 10,
                          backgroundColor:
                            openTimeDropdown === "hour" ? OB.surfaceHover : OB.surface,
                          borderWidth: 1,
                          borderColor:
                            openTimeDropdown === "hour" ? OB.borderBright : OB.border,
                          paddingHorizontal: 16,
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: FONT_MONO,
                            fontSize: 16,
                            fontWeight: "700",
                            color: selectedHour ? OB.textPrimary : OB.textMuted,
                            fontVariant: ["tabular-nums"],
                          }}
                        >
                          {selectedHour ?? "HH"}
                        </Text>
                        <Text style={[TYPO.small, { color: OB.textMuted }]}>
                          {openTimeDropdown === "hour" ? "−" : "▾"}
                        </Text>
                      </View>
                    </BouncyPressable>
                    {openTimeDropdown === "hour" ? (
                      <View
                        style={{
                          backgroundColor: OB.surface,
                          borderWidth: 1,
                          borderColor: OB.borderBright,
                          borderRadius: 10,
                          padding: 6,
                          flexDirection: "row",
                          flexWrap: "wrap",
                        }}
                      >
                        {hourOptions.map((hour) => {
                          const isSelected = selectedHour === hour;
                          return (
                            <View key={hour} style={{ width: `${100 / 4}%` as any, padding: 4 }}>
                              <BouncyPressable
                                onPress={() => {
                                  setSelectedHour(hour);
                                  setOpenTimeDropdown(null);
                                }}
                              >
                                <View
                                  style={{
                                    height: 40,
                                    borderRadius: 8,
                                    alignItems: "center",
                                    justifyContent: "center",
                                    backgroundColor: isSelected ? OB.accent : OB.surfaceLift,
                                    borderWidth: 1,
                                    borderColor: isSelected ? OB.accent : OB.border,
                                  }}
                                >
                                  <Text
                                    style={{
                                      fontFamily: FONT_MONO,
                                      fontSize: 13,
                                      fontWeight: "700",
                                      color: isSelected ? "#000000" : OB.textSecondary,
                                      fontVariant: ["tabular-nums"],
                                    }}
                                  >
                                    {hour}
                                  </Text>
                                </View>
                              </BouncyPressable>
                            </View>
                          );
                        })}
                      </View>
                    ) : null}
                  </View>

                  <View style={{ flex: 1, gap: 10 }}>
                    <Text style={[TYPO.small, { color: OB.textMuted, letterSpacing: 1.5 }]}>
                      MINUTES
                    </Text>
                    <BouncyPressable
                      onPress={() =>
                        setOpenTimeDropdown((current) =>
                          current === "minute" ? null : "minute"
                        )
                      }
                    >
                      <View
                        style={{
                          minHeight: 54,
                          borderRadius: 10,
                          backgroundColor:
                            openTimeDropdown === "minute" ? OB.surfaceHover : OB.surface,
                          borderWidth: 1,
                          borderColor:
                            openTimeDropdown === "minute" ? OB.borderBright : OB.border,
                          paddingHorizontal: 16,
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: FONT_MONO,
                            fontSize: 16,
                            fontWeight: "700",
                            color: selectedMinute ? OB.textPrimary : OB.textMuted,
                            fontVariant: ["tabular-nums"],
                          }}
                        >
                          {selectedMinute ?? "MM"}
                        </Text>
                        <Text style={[TYPO.small, { color: OB.textMuted }]}>
                          {openTimeDropdown === "minute" ? "−" : "▾"}
                        </Text>
                      </View>
                    </BouncyPressable>
                    {openTimeDropdown === "minute" ? (
                      <View
                        style={{
                          backgroundColor: OB.surface,
                          borderWidth: 1,
                          borderColor: OB.borderBright,
                          borderRadius: 10,
                          padding: 6,
                          flexDirection: "row",
                          gap: 0,
                        }}
                      >
                        {minuteOptions.map((minute) => {
                          const isSelected = selectedMinute === minute;
                          return (
                            <View key={minute} style={{ flex: 1, padding: 4 }}>
                              <BouncyPressable
                                onPress={() => {
                                  setSelectedMinute(minute);
                                  setOpenTimeDropdown(null);
                                }}
                              >
                                <View
                                  style={{
                                    height: 40,
                                    borderRadius: 8,
                                    alignItems: "center",
                                    justifyContent: "center",
                                    backgroundColor: isSelected ? OB.accent : OB.surfaceLift,
                                    borderWidth: 1,
                                    borderColor: isSelected ? OB.accent : OB.border,
                                  }}
                                >
                                  <Text
                                    style={{
                                      fontFamily: FONT_MONO,
                                      fontSize: 13,
                                      fontWeight: "700",
                                      color: isSelected ? "#000000" : OB.textSecondary,
                                      fontVariant: ["tabular-nums"],
                                    }}
                                  >
                                    {minute}
                                  </Text>
                                </View>
                              </BouncyPressable>
                            </View>
                          );
                        })}
                      </View>
                    ) : null}
                  </View>
                </View>
              </View>
              {deadlineTime.length > 0 && !deadlineValid ? (
                <Text style={[TYPO.small, { color: OB.danger, marginTop: 8 }]}>
                  Choose a future date and time
                </Text>
              ) : null}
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
