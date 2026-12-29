import { randomUUID } from "node:crypto";

import { env } from "../../lib/env.js";
import { badRequest, internal } from "../../lib/errors.js";
import { supabase } from "../../lib/supabase.js";

const MAX_PROOF_IMAGE_BYTES = 3 * 1024 * 1024;
export const PROOF_IMAGE_UPLOAD_BODY_LIMIT_BYTES =
  Math.ceil((MAX_PROOF_IMAGE_BYTES * 4) / 3) + 1024 * 16;
const dataImagePattern = /^data:(image\/(?:jpeg|png|webp|heic));base64,([a-z0-9+/=\s]+)$/i;

const extensionByContentType: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
};

export const uploadProofDataImage = async (input: {
  commitmentId: string;
  dataUrl: string;
}): Promise<{ imageUrl: string; storagePath: string }> => {
  const match = input.dataUrl.trim().match(dataImagePattern);
  if (!match) {
    throw badRequest("Proof image must be a base64 data URL for a supported image type");
  }

  const contentType = match[1].toLowerCase();
  const bytes = Buffer.from(match[2].replace(/\s/g, ""), "base64");

  if (bytes.length === 0 || bytes.length > MAX_PROOF_IMAGE_BYTES) {
    throw badRequest("Proof image must be between 1 byte and 3MB", {
      maxBytes: MAX_PROOF_IMAGE_BYTES,
    });
  }

  const matches = {
    "image/png": bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a",
    "image/jpeg": bytes.subarray(0, 3).toString("hex") === "ffd8ff",
    "image/webp": bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP",
    "image/heic": bytes.toString("ascii", 4, 8) === "ftyp",
  };
  if (!matches[contentType as keyof typeof matches]) throw badRequest("Invalid image format");
  const extension = extensionByContentType[contentType];
  const storagePath = `${input.commitmentId}/${randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(env.PROOF_STORAGE_BUCKET).upload(storagePath, bytes, {
    contentType,
    upsert: false,
  });

  if (error) {
    throw internal("Could not upload proof image", {
      cause: error.message,
      bucket: env.PROOF_STORAGE_BUCKET,
    });
  }

  return { imageUrl: storagePath, storagePath };
};

export const signProof = async (id: string, path: string) => {
  if (
    !path.startsWith(id + "/") ||
    !/^[a-f0-9-]{36}\.(png|webp|jpg|heic)$/.test(path.slice(id.length + 1))
  ) {
    throw badRequest("Use a photo uploaded to this pact");
  }
  const { data, error } = await supabase.storage
    .from(env.PROOF_STORAGE_BUCKET)
    .createSignedUrl(path, 300);
  if (error) throw badRequest("Uploaded proof is unavailable");
  return data.signedUrl;
};
