import React, { useState } from "react";
import { Image, View, Text, ScrollView } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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

const supportedImageMimeTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/heic"]);
const MAX_UPLOAD_IMAGE_BYTES = 3 * 1024 * 1024;

const normalizeImageMimeType = (mimeType?: string | null) => {
  if (!mimeType) {
    return "image/jpeg";
  }

  const normalized = mimeType.toLowerCase();
  if (normalized === "image/jpg") {
    return "image/jpeg";
  }

  return supportedImageMimeTypes.has(normalized) ? normalized : null;
};

export default function ProofScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { currentUser, getCommitment, submitProof, uploadProofImage } = useAppData();
  const commitment = typeof id === "string" ? getCommitment(id) : undefined;
  const [imageUrl, setImageUrl] = useState("");
  const [selectedDataUrl, setSelectedDataUrl] = useState<string | null>(null);
  const [previewUri, setPreviewUri] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const goBackToPact = () => {
    if (typeof id === "string") {
      router.replace(`/pact/${id}`);
      return;
    }

    router.replace("/(tabs)" as any);
  };

  if (!commitment || !currentUser) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: OB.bg }}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 60,
          paddingBottom: insets.bottom + 32,
        }}
      >
        <BackRow label="BACK" onBack={goBackToPact} />
        <NoticeCard title="Commitment unavailable" body="This proof flow is only available for loaded commitments." />
      </ScrollView>
    );
  }

  const allowed = canSubmitProof(commitment, currentUser.id);
  const validatorCount = commitment.validators.length;
  const validatorNotice =
    validatorCount === 1
      ? "Submitting this will move the commitment into voting and notify 1 validator."
      : `Submitting this will move the commitment into voting and notify ${validatorCount} validators.`;

  const handlePickImage = async () => {
    setError(null);

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError("Photo library permission is needed to choose evidence.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      base64: true,
      quality: 0.65,
    });

    if (result.canceled || !result.assets[0]) {
      return;
    }

    const asset = result.assets[0];
    const mimeType = normalizeImageMimeType(asset.mimeType);
    if (!mimeType) {
      setError("Choose a JPEG, PNG, WebP, or HEIC image.");
      return;
    }

    if (!asset.base64) {
      setError("Could not read that image. Try choosing a smaller JPEG or PNG.");
      return;
    }

    const estimatedBytes = Math.floor((asset.base64.length * 3) / 4);
    if (estimatedBytes > MAX_UPLOAD_IMAGE_BYTES) {
      setError("Choose an image under roughly 3MB after compression for web uploads.");
      return;
    }

    setSelectedDataUrl(`data:${mimeType};base64,${asset.base64}`);
    setPreviewUri(asset.uri);
    setImageUrl("");
  };

  const handleSubmit = async () => {
    setError(null);

    if (!selectedDataUrl && !/^https?:\/\//i.test(imageUrl.trim())) {
      setError("Choose a photo or paste an uploaded image URL.");
      return;
    }

    setIsSubmitting(true);
    try {
      const storedImageUrl = selectedDataUrl
        ? await uploadProofImage(commitment.id, selectedDataUrl)
        : imageUrl.trim();
      await submitProof(commitment.id, storedImageUrl, note);
      router.replace(`/pact/${commitment.id}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not submit proof");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: OB.bg }}
      contentContainerStyle={{
        paddingHorizontal: 24,
        paddingTop: 60,
        paddingBottom: insets.bottom + 40,
        flexGrow: 1,
      }}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
    >
      <FadeUp delay={0}>
        <BackRow label="BACK" onBack={goBackToPact} />
        <Text style={[TYPO.h1, { marginBottom: 12 }]}>Submit Proof</Text>
        <Text style={[TYPO.body, { marginBottom: 32 }]}>{commitment.title} · {formatCurrency(commitment.stakeAmount)} at stake</Text>
      </FadeUp>

      <FadeUp delay={100}>
        <FieldLabel text="PHOTO EVIDENCE" />
        <CTA label="CHOOSE PHOTO" variant="secondary" onPress={handlePickImage} disabled={!allowed || isSubmitting} />
        <Text style={[TYPO.small, { textAlign: "center", marginTop: 16, marginBottom: 12 }]}>
          OR PASTE AN UPLOADED IMAGE URL
        </Text>
        <InputField
          value={imageUrl}
          onChangeText={(value) => {
            setSelectedDataUrl(null);
            setPreviewUri("");
            setImageUrl(value);
          }}
          placeholder="https://..."
          keyboardType="url"
        />
        {(previewUri || imageUrl.trim()) ? (
          <Image
            source={{ uri: previewUri || imageUrl.trim() }}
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

      <View style={{ marginTop: 36 }}>
      <FadeUp delay={200}>
        <FieldLabel text="FIELD NOTES (OPTIONAL)" />
        <InputField
          value={note}
          onChangeText={setNote}
          placeholder="What should validators know?"
          multiline
        />
      </FadeUp>
      </View>

      <View style={{ marginTop: 36 }}>
      <FadeUp delay={300}>
        <RuleBox
          text={allowed ? validatorNotice : "Proof can only be submitted while the commitment is awaiting proof."}
          icon="//"
        />
        {error ? (
          <View style={{ marginTop: 20 }}>
            <NoticeCard title="Could not submit proof" body={error} />
          </View>
        ) : null}
        <View style={{ marginTop: 28 }}>
          <CTA
            label={isSubmitting ? "SUBMITTING…" : "SUBMIT FOR REVIEW"}
            onPress={handleSubmit}
            disabled={!allowed}
            busy={isSubmitting}
          />
          <Text style={[TYPO.small, { textAlign: "center", marginTop: 16, marginBottom: 8 }]}>
            VALIDATORS WILL BE NOTIFIED IMMEDIATELY
          </Text>
        </View>
      </FadeUp>
      </View>
    </ScrollView>
  );
}
