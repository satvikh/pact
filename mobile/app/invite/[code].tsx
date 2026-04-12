import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { usePactAuth } from "../../src/auth/PactAuthProvider";
import { CTA, FadeUp, NoticeCard, RuleBox, SectionLabel } from "../../src/components/ui/primitives";
import { fetchInvitePreviewPublic } from "../../src/data/api";
import type { InvitePreviewDto } from "../../src/data/contracts";
import { useAppData } from "../../src/data/provider";
import { OB, TYPO } from "../../src/theme/obsidian";

export default function InviteScreen() {
  const router = useRouter();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const normalizedCode = typeof code === "string" ? code.trim().toUpperCase() : "";
  const { isLoading: isAuthLoading, isSignedIn } = usePactAuth();
  const { acceptInvite } = useAppData();
  const [invite, setInvite] = useState<InvitePreviewDto | null>(null);
  const [isLoadingInvite, setIsLoadingInvite] = useState(true);
  const [isAccepting, setIsAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!normalizedCode) {
      setError("Invite code is missing.");
      setIsLoadingInvite(false);
      return;
    }

    let cancelled = false;

    const loadInvite = async () => {
      setIsLoadingInvite(true);
      setError(null);

      try {
        const response = await fetchInvitePreviewPublic(normalizedCode);
        if (!cancelled) {
          setInvite(response);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Could not load invite.");
        }
      } finally {
        if (!cancelled) {
          setIsLoadingInvite(false);
        }
      }
    };

    void loadInvite();

    return () => {
      cancelled = true;
    };
  }, [normalizedCode]);

  useEffect(() => {
    if (isAuthLoading || !isSignedIn || !invite || invite.status !== "pending" || isAccepting) {
      return;
    }

    let cancelled = false;

    const joinCircle = async () => {
      setIsAccepting(true);
      setError(null);

      try {
        const accepted = await acceptInvite(normalizedCode);
        if (!cancelled) {
          router.replace(`/circle/${accepted.circleId}` as never);
        }
      } catch (acceptError) {
        if (!cancelled) {
          setError(acceptError instanceof Error ? acceptError.message : "Could not accept invite.");
          setIsAccepting(false);
        }
      }
    };

    void joinCircle();

    return () => {
      cancelled = true;
    };
  }, [acceptInvite, invite, isAccepting, isAuthLoading, isSignedIn, normalizedCode, router]);

  if (!normalizedCode) {
    return <Redirect href="/login" />;
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: OB.bg }}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        paddingHorizontal: 24,
        paddingVertical: 40,
      }}
      showsVerticalScrollIndicator={false}
    >
      <FadeUp delay={0}>
        <Text style={[TYPO.h1, { marginBottom: 12 }]}>Circle Invite</Text>
        <Text style={[TYPO.body, { marginBottom: 28 }]}>{normalizedCode}</Text>
      </FadeUp>

      <FadeUp delay={60}>
        {isLoadingInvite ? (
          <RuleBox text="Loading invite details..." />
        ) : error ? (
          <NoticeCard title="Invite unavailable" body={error} />
        ) : invite ? (
          <View style={{ gap: 18 }}>
            <SectionLabel label="DETAILS" compact />
            <NoticeCard
              title={invite.circle.title}
              body={
                invite.circle.description ??
                `${invite.inviter.name} invited you to join this circle as a ${invite.role}.`
              }
            />
            <RuleBox
              text={
                isSignedIn
                  ? isAccepting
                    ? "Joining circle..."
                    : "You are signed in. The invite is being accepted now."
                  : `Sign in to join as a ${invite.role}.`
              }
            />
            {!isSignedIn ? (
              <CTA
                label="SIGN IN TO JOIN"
                onPress={() =>
                  router.push({
                    pathname: "/login",
                    params: { redirectTo: `/invite/${normalizedCode}` },
                  })
                }
              />
            ) : null}
          </View>
        ) : null}
      </FadeUp>
    </ScrollView>
  );
}
