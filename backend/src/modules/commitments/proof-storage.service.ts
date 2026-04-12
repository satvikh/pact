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

  const extension = extensionByContentType[contentType];
  const storagePath = `${input.commitmentId}/${randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(env.PROOF_STORAGE_BUCKET)
    .upload(storagePath, bytes, {
      contentType,
      upsert: false,
    });

  if (error) {
    throw internal("Could not upload proof image", {
      cause: error.message,
      bucket: env.PROOF_STORAGE_BUCKET,
    });
  }

  const { data } = supabase.storage
    .from(env.PROOF_STORAGE_BUCKET)
    .getPublicUrl(storagePath);

  return {
    imageUrl: data.publicUrl,
    storagePath,
  };
};
