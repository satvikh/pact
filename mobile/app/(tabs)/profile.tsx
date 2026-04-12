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
  getProfileStats,
} from "../../src/data/selectors";
import { OB, TYPO } from "../../src/theme/obsidian";

export default function SettingsScreen() {
  const router = useRouter();
  const {
    circles,
    commitments,
    createCircle,
    acceptInvite,
    currentUser,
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
          paddingHorizontal: 20,
          paddingBottom: 140,
          paddingTop: 64,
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
  const walletUsdValue =
    wallet?.solUsdValue !== null && wallet?.solUsdValue !== undefined
      ? formatCurrency(wallet.solUsdValue)
      : "—";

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
        <Text style={[TYPO.label, { color: OB.accent, marginBottom: 10 }]}>
          SETTINGS
        </Text>
        <Text style={[TYPO.h1, { marginBottom: 6 }]}>{currentUser.name}</Text>
        <Text style={[TYPO.body, { color: OB.textMuted, marginBottom: 28 }]}>
          {currentUser.email}
        </Text>

        {/* ── Wallet Card ── */}
        <View
          style={{
            backgroundColor: OB.surfaceHover,
            borderWidth: 1,
            borderColor: OB.accentDim,
            borderRadius: 16,
            padding: 26,
          }}
        >
          <Text style={[TYPO.label, { color: OB.accent, marginBottom: 14 }]}>
            WALLET
          </Text>
          <Text style={TYPO.dataLg}>{walletUsdValue}</Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              marginTop: 14,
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
                    letterSpacing: 1.2,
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

      {/* ── Circles ── */}
      <FadeUp delay={100}>
        <SectionLabel label="CIRCLES" />

        {circles.length > 0 && (
          <View style={{ gap: 10, marginBottom: 16 }}>
            {circles.map((circle) => (
              <BouncyPressable
                key={circle.id}
                onPress={() => router.push(`/circle/${circle.id}` as any)}
              >
                <View
                  style={{
                    backgroundColor: OB.surface,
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
                  <Text style={{ color: OB.textMuted, fontSize: 20 }}>›</Text>
                </View>
              </BouncyPressable>
            ))}
          </View>
        )}

        {/* Action row */}
        <View style={{ flexDirection: "row", gap: 10 }}>
          <BouncyPressable
            onPress={() => toggleForm("create")}
            style={{ flex: 1 }}
          >
            <View
              style={{
                backgroundColor:
                  activeForm === "create" ? OB.accentDim : OB.surface,
                borderWidth: 1,
                borderColor:
                  activeForm === "create" ? OB.accent : OB.borderBright,
                borderRadius: 10,
                paddingVertical: 15,
                alignItems: "center",
              }}
            >
              <Text
                style={[
                  TYPO.label,
                  {
                    color:
                      activeForm === "create" ? OB.accent : OB.textSecondary,
                  },
                ]}
              >
                NEW CIRCLE
              </Text>
            </View>
          </BouncyPressable>
          <BouncyPressable
            onPress={() => toggleForm("join")}
            style={{ flex: 1 }}
          >
            <View
              style={{
                backgroundColor:
                  activeForm === "join" ? OB.accentDim : OB.surface,
                borderWidth: 1,
                borderColor:
                  activeForm === "join" ? OB.accent : OB.borderBright,
                borderRadius: 10,
                paddingVertical: 15,
                alignItems: "center",
              }}
            >
              <Text
                style={[
                  TYPO.label,
                  {
                    color:
                      activeForm === "join" ? OB.accent : OB.textSecondary,
                  },
                ]}
              >
                JOIN CODE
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

      {/* ── Stats ── */}
      <FadeUp delay={160}>
        <SectionLabel label="STATS" />
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <MetricBox
              value={String(stats.active)}
              label="ACTIVE"
              valueColor={OB.accent}
            />
            <MetricBox value={`${stats.winRate}%`} label="WIN RATE" />
          </View>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <MetricBox value={String(stats.validating)} label="VALIDATING" />
            <MetricBox value={formatCurrency(stats.totalStaked)} label="STAKED" />
          </View>
        </View>
      </FadeUp>

      {/* ── Sign Out ── */}
      <FadeUp delay={220}>
        <View style={{ marginTop: 48 }}>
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
