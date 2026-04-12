import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import {
  BouncyPressable,
  CTA,
  FadeUp,
  InputField,
  MetricBox,
  NoticeCard,
  SectionLabel,
} from "../../src/components/ui/primitives";
import { usePactAuth } from "../../src/auth/PactAuthProvider";
import { useAppData } from "../../src/data/provider";
import {
  formatCurrency,
  formatSolBalance,
  formatWalletAddress,
  formatNotificationTime,
  getNotifications,
  getProfileStats,
} from "../../src/data/selectors";
import { OB, TYPO, FONT_MONO } from "../../src/theme/obsidian";

export default function SettingsScreen() {
  const router = useRouter();
  const {
    circles,
    commitments,
    createCircle,
    acceptInvite,
    currentUser,
    people,
    wallet,
  } = useAppData();
  const { logout } = usePactAuth();

  const [activeForm, setActiveForm] = useState<null | "create" | "join">(null);
  const [circleTitle, setCircleTitle] = useState("");
  const [circleDescription, setCircleDescription] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const toggleForm = (form: "create" | "join") => {
    setActiveForm((cur) => (cur === form ? null : form));
    setFormError(null);
  };

  const handleCreateCircle = async () => {
    setFormError(null);
    if (!circleTitle.trim()) {
      setFormError("Circle name is required.");
      return;
    }
    setFormSubmitting(true);
    try {
      const circle = await createCircle({
        title: circleTitle,
        description: circleDescription,
      });
      setActiveForm(null);
      setCircleTitle("");
      setCircleDescription("");
      router.push(`/circle/${circle.id}` as any);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Could not create circle.");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleJoinCircle = async () => {
    setFormError(null);
    if (!joinCode.trim()) {
      setFormError("Enter an invite code.");
      return;
    }
    setFormSubmitting(true);
    try {
      const accepted = await acceptInvite(joinCode);
      setActiveForm(null);
      setJoinCode("");
      router.push(`/circle/${accepted.circleId}` as any);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Could not join circle.");
    } finally {
      setFormSubmitting(false);
    }
  };

  if (!currentUser) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: OB.bg }}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingBottom: 140,
          paddingTop: 68,
        }}
      >
        <NoticeCard
          title="Not signed in"
          body="Sign in to view your account."
        />
      </ScrollView>
    );
  }

  const stats = getProfileStats(commitments, currentUser.id);
  const notifications = getNotifications(commitments, circles, people, currentUser.id);
  const walletUsdValue =
    wallet?.solUsdValue !== null && wallet?.solUsdValue !== undefined
      ? formatCurrency(wallet.solUsdValue)
      : "—";
  const initial = currentUser.name.trim().charAt(0).toUpperCase();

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
      {/* ── Header with avatar ── */}
      <FadeUp delay={0}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 18,
            marginBottom: 28,
          }}
        >
          {/* Avatar circle */}
          <View
            style={{
              width: 58,
              height: 58,
              borderRadius: 29,
              backgroundColor: OB.accentDim,
              borderWidth: 1,
              borderColor: "rgba(0,255,136,0.3)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                fontFamily: FONT_MONO,
                fontSize: 24,
                fontWeight: "700",
                color: OB.accent,
              }}
            >
              {initial}
            </Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[TYPO.h1, { fontSize: 30, marginBottom: 2 }]}>
              {currentUser.name}
            </Text>
            <Text style={[TYPO.small, { color: OB.textMuted }]}>
              {currentUser.email}
            </Text>
          </View>
        </View>

        {/* ── Wallet Card ── */}
        <View
          style={{
            backgroundColor: OB.surfaceHover,
            borderWidth: 1,
            borderColor: OB.accentDim,
            borderTopWidth: 2,
            borderTopColor: "rgba(0,255,136,0.4)",
            borderRadius: 14,
            padding: 26,
          }}
        >
          <Text style={[TYPO.label, { color: OB.textMuted, marginBottom: 12 }]}>
            WALLET
          </Text>
          <Text style={TYPO.dataLg}>{walletUsdValue}</Text>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              marginTop: 16,
            }}
          >
            <Text style={TYPO.body}>
              {wallet ? formatSolBalance(wallet.solBalance) : "Loading..."}
            </Text>
            {wallet && (
              <>
                <View
                  style={{
                    width: 1,
                    height: 12,
                    backgroundColor: OB.borderBright,
                  }}
                />
                <Text style={[TYPO.small, { color: OB.textMuted }]}>
                  {formatWalletAddress(wallet.publicKey)}
                </Text>
              </>
            )}
          </View>

          {wallet?.environment && (
            <View
              style={{
                alignSelf: "flex-start",
                marginTop: 16,
                backgroundColor: OB.accentDim,
                borderWidth: 1,
                borderColor: "rgba(0,255,136,0.15)",
                borderRadius: 4,
                paddingHorizontal: 9,
                paddingVertical: 4,
              }}
            >
              <Text
                style={[
                  TYPO.small,
                  {
                    color: OB.accent,
                    letterSpacing: 1.5,
                    textTransform: "uppercase",
                  },
                ]}
              >
                {wallet.environment}
              </Text>
            </View>
          )}
        </View>
      </FadeUp>

      {/* ── Stats ── */}
      <FadeUp delay={80}>
        <SectionLabel label="STATS" />
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <MetricBox
              value={String(stats.active)}
              label="ACTIVE"
              valueColor={OB.accent}
            />
            <MetricBox value={`${stats.winRate}%`} label="WIN RATE" />
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <MetricBox value={String(stats.validating)} label="VALIDATING" />
            <MetricBox
              value={formatCurrency(stats.totalStaked)}
              label="STAKED"
            />
          </View>
        </View>
      </FadeUp>

      <FadeUp delay={110}>
        <SectionLabel label="NOTIFICATIONS" />
        <View style={{ gap: 10 }}>
          {notifications.length > 0 ? (
            notifications.slice(0, 10).map((notification) => {
              const accentColor =
                notification.emphasis === "danger"
                  ? OB.danger
                  : notification.emphasis === "warning"
                    ? OB.warning
                    : notification.emphasis === "accent"
                      ? OB.accent
                      : OB.textMuted;

              return (
                <View
                  key={notification.id}
                  style={{
                    backgroundColor: OB.surfaceLift,
                    borderWidth: 1,
                    borderColor: OB.borderBright,
                    borderRadius: 12,
                    padding: 18,
                    borderLeftWidth: 3,
                    borderLeftColor: accentColor,
                    gap: 8,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 16,
                    }}
                  >
                    <Text style={[TYPO.h3, { flex: 1 }]}>{notification.title}</Text>
                    <Text style={[TYPO.small, { color: OB.textMuted }]}>
                      {formatNotificationTime(notification.at)}
                    </Text>
                  </View>
                  <Text style={TYPO.body}>{notification.body}</Text>
                </View>
              );
            })
          ) : (
            <NoticeCard
              title="No updates yet"
              body="New pact events, proof requests, vote prompts, and circle activity will land here."
            />
          )}
        </View>
      </FadeUp>

      {/* ── Circles ── */}
      <FadeUp delay={140}>
        <SectionLabel label="CIRCLES" />

        {circles.length > 0 && (
          <View style={{ gap: 10, marginBottom: 14 }}>
            {circles.map((circle) => {
              const pactCount = 0;
              return (
                <BouncyPressable
                  key={circle.id}
                  onPress={() => router.push(`/circle/${circle.id}` as any)}
                >
                  <View
                    style={{
                      backgroundColor: OB.surfaceLift,
                      borderWidth: 1,
                      borderColor: OB.borderBright,
                      borderRadius: 12,
                      padding: 18,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <View style={{ gap: 4 }}>
                      <Text style={TYPO.h3}>{circle.title}</Text>
                      <Text style={[TYPO.small, { color: OB.textMuted }]}>
                        {circle.members.length} member
                        {circle.members.length !== 1 ? "s" : ""}
                      </Text>
                    </View>
                    <Text style={{ color: OB.textMuted, fontSize: 22 }}>›</Text>
                  </View>
                </BouncyPressable>
              );
            })}
          </View>
        )}

        {/* Action buttons — full-width stacked rows */}
        <View style={{ gap: 10 }}>
          <BouncyPressable onPress={() => toggleForm("create")}>
            <View
              style={{
                backgroundColor:
                  activeForm === "create" ? OB.accentDim : OB.surfaceLift,
                borderWidth: 1,
                borderColor:
                  activeForm === "create" ? OB.accent : OB.borderBright,
                borderRadius: 12,
                paddingHorizontal: 20,
                paddingVertical: 18,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 14,
                  fontWeight: "600",
                  color:
                    activeForm === "create" ? OB.accent : OB.textPrimary,
                  letterSpacing: -0.2,
                }}
              >
                New Circle
              </Text>
              <Text
                style={{
                  color:
                    activeForm === "create" ? OB.accent : OB.textMuted,
                  fontSize: 22,
                  lineHeight: 24,
                  fontWeight: "300",
                }}
              >
                {activeForm === "create" ? "−" : "+"}
              </Text>
            </View>
          </BouncyPressable>

          <BouncyPressable onPress={() => toggleForm("join")}>
            <View
              style={{
                backgroundColor:
                  activeForm === "join" ? OB.accentDim : OB.surfaceLift,
                borderWidth: 1,
                borderColor:
                  activeForm === "join" ? OB.accent : OB.borderBright,
                borderRadius: 12,
                paddingHorizontal: 20,
                paddingVertical: 18,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 14,
                  fontWeight: "600",
                  color:
                    activeForm === "join" ? OB.accent : OB.textPrimary,
                  letterSpacing: -0.2,
                }}
              >
                Join with Code
              </Text>
              <Text
                style={{
                  color: activeForm === "join" ? OB.accent : OB.textMuted,
                  fontSize: 18,
                  lineHeight: 22,
                }}
              >
                {activeForm === "join" ? "−" : "→"}
              </Text>
            </View>
          </BouncyPressable>
        </View>

        {/* Inline forms */}
        {activeForm === "create" && (
          <View style={{ marginTop: 14, gap: 12 }}>
            <InputField
              value={circleTitle}
              onChangeText={setCircleTitle}
              placeholder="Circle name"
            />
            <InputField
              value={circleDescription}
              onChangeText={setCircleDescription}
              placeholder="Purpose (optional)"
              multiline
            />
            {formError && <NoticeCard title="Error" body={formError} />}
            <CTA
              label="CREATE CIRCLE"
              onPress={handleCreateCircle}
              disabled={formSubmitting}
            />
          </View>
        )}

        {activeForm === "join" && (
          <View style={{ marginTop: 14, gap: 12 }}>
            <InputField
              value={joinCode}
              onChangeText={setJoinCode}
              placeholder="PACT-AB12"
            />
            {formError && <NoticeCard title="Error" body={formError} />}
            <CTA
              label="JOIN CIRCLE"
              onPress={handleJoinCircle}
              disabled={formSubmitting}
            />
          </View>
        )}
      </FadeUp>

      {/* ── Sign Out ── */}
      <FadeUp delay={200}>
        <View style={{ marginTop: 44 }}>
          <CTA
            label="SIGN OUT"
            variant="secondary"
            onPress={() => void logout()}
          />
        </View>
      </FadeUp>
    </ScrollView>
  );
}
