import React, { useState } from "react";
import { Image, View, Text, ScrollView } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { OB, TYPO } from "../../../src/theme/obsidian";
import {
  BackRow,
  CTA,
  FadeUp,
  FieldLabel,
  InputField,
  NoticeCard,
  RuleBox,
} from "../../../src/components/ui/primitives";
import { useAppData } from "../../../src/data/provider";
import { canSubmitProof, formatCurrency } from "../../../src/data/selectors";

export default function ProofScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { currentUser, getCommitment, submitProof } = useAppData();
  const commitment = typeof id === "string" ? getCommitment(id) : undefined;
  const [imageUrl, setImageUrl] = useState(
    "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80",
  );
  const [note, setNote] = useState(
    "Shipped the core screens, wired the provider, and verified the state transitions.",
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!commitment || !currentUser) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: OB.bg }}
        contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }}
      >
        <BackRow label="BACK" onBack={() => router.back()} />
        <NoticeCard title="Commitment unavailable" body="This proof flow is only available for loaded commitments." />
      </ScrollView>
    );
  }

  const allowed = canSubmitProof(commitment, currentUser.id);

  const handleSubmit = async () => {
    setError(null);
    if (!/^(https?:\/\/|data:image\/|file:\/\/)/i.test(imageUrl.trim())) {
      setError("Proof needs an image URL, data image, or local file image URI.");
      return;
    }

    setIsSubmitting(true);
    try {
      await submitProof(commitment.id, imageUrl.trim(), note);
      router.replace(`/pact/${commitment.id}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not submit proof");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: OB.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }} showsVerticalScrollIndicator={false}>
      <FadeUp delay={0}>
        <BackRow label="BACK" onBack={() => router.back()} />
        <Text style={[TYPO.h1, { marginBottom: 12 }]}>Submit Proof</Text>
        <Text style={[TYPO.body, { marginBottom: 40 }]}>{commitment.title} · {formatCurrency(commitment.stakeAmount)} at stake</Text>
      </FadeUp>

      <FadeUp delay={100}>
        <FieldLabel text="PHOTO EVIDENCE" />
        <InputField
          value={imageUrl}
          onChangeText={setImageUrl}
          placeholder="https://... or file://..."
          keyboardType="url"
        />
        {imageUrl.trim() ? (
          <Image
            source={{ uri: imageUrl.trim() }}
            style={{
              width: "100%",
              height: 220,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: OB.borderBright,
              marginTop: 16,
              backgroundColor: OB.surface,
            }}
            resizeMode="cover"
          />
        ) : null}
      </FadeUp>

      <FadeUp delay={200}>
        <FieldLabel text="FIELD NOTES (OPTIONAL)" />
        <InputField
          value={note}
          onChangeText={setNote}
          placeholder="What should validators know?"
          multiline
        />
      </FadeUp>

      <FadeUp delay={300}>
        <RuleBox
          text={
            allowed
              ? `Submitting this will move the commitment into voting and notify ${commitment.validators.length} validators.`
              : "Proof can only be submitted while the commitment is awaiting proof."
          }
          icon="//"
        />
        {error ? (
          <View style={{ marginTop: 16 }}>
            <NoticeCard title="Could not submit proof" body={error} />
          </View>
        ) : null}
        <View style={{ marginTop: 40 }}>
          <CTA label="SUBMIT FOR REVIEW" onPress={handleSubmit} disabled={!allowed || isSubmitting} />
          <Text style={[TYPO.small, { textAlign: "center", marginTop: 20 }]}>VALIDATORS WILL BE NOTIFIED IMMEDIATELY</Text>
        </View>
      </FadeUp>
    </ScrollView>
  );
}
