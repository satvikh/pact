import React, { useState } from "react";
import { Image, Platform, View, Text, ScrollView } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";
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

const assetToDataUrl = async (asset: ImagePicker.ImagePickerAsset): Promise<string> => {
  const mimeType = asset.mimeType ?? "image/jpeg";

  if (asset.base64) {
    return `data:${mimeType};base64,${asset.base64}`;
  }

  if (Platform.OS === "web") {
    const response = await fetch(asset.uri);
    const blob = await response.blob();

    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
          return;
        }

        reject(new Error("Could not read the selected image"));
      };
      reader.onerror = () => {
        reject(reader.error ?? new Error("Could not read the selected image"));
      };
      reader.readAsDataURL(blob);
    });
  }

  const base64 = await FileSystem.readAsStringAsync(asset.uri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return `data:${mimeType};base64,${base64}`;
};

export default function ProofScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { currentUser, getCommitment, submitProof, uploadProofImage } = useAppData();
  const commitment = typeof id === "string" ? getCommitment(id) : undefined;
  const [imageUrl, setImageUrl] = useState("");
  const [selectedDataUrl, setSelectedDataUrl] = useState<string | null>(null);
  const [previewUri, setPreviewUri] = useState("");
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

  const handlePickImage = async () => {
    setError(null);

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError("Photo library permission is needed to choose evidence.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.82,
      base64: true,
    });

    if (result.canceled || !result.assets[0]) {
      return;
    }

    const asset = result.assets[0];
    const dataUrl = await assetToDataUrl(asset);

    setSelectedDataUrl(dataUrl);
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
    <ScrollView style={{ flex: 1, backgroundColor: OB.bg }} contentContainerStyle={{ padding: 24, paddingBottom: 140, paddingTop: 60 }} showsVerticalScrollIndicator={false}>
      <FadeUp delay={0}>
        <BackRow label="BACK" onBack={() => router.back()} />
        <Text style={[TYPO.h1, { marginBottom: 12 }]}>Submit Proof</Text>
        <Text style={[TYPO.body, { marginBottom: 40 }]}>{commitment.title} · {formatCurrency(commitment.stakeAmount)} at stake</Text>
      </FadeUp>

      <FadeUp delay={100}>
        <FieldLabel text="PHOTO EVIDENCE" />
        <CTA label="CHOOSE PHOTO" variant="secondary" onPress={handlePickImage} disabled={!allowed || isSubmitting} />
        <Text style={[TYPO.small, { textAlign: "center", marginTop: 14, marginBottom: 14 }]}>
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
