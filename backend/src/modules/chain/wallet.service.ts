import { Keypair } from "@solana/web3.js";

export type GeneratedWallet = {
  publicKey: string;
  encryptedPrivateKey: string;
};

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { env } from "../../lib/env.js";

const key = Buffer.from(env.WALLET_KEY_HEX, "hex");
export const encryptSecretKey = (secret: string): string => {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  const data = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return "v1:" + Buffer.concat([nonce, cipher.getAuthTag(), data]).toString("base64");
};

export const decryptSecretKey = (encoded: string): string => {
  if (!encoded.startsWith("v1:")) throw new Error("Unsupported wallet version");
  const bytes = Buffer.from(encoded.slice(3), "base64");
  const cipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12));
  cipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString("utf8");
};

export const keypairFromEncryptedPrivateKey = (encryptedPrivateKey: string): Keypair => {
  const secretKey = decryptSecretKey(encryptedPrivateKey);
  return Keypair.fromSecretKey(Uint8Array.from(Buffer.from(secretKey, "base64")));
};

export const generateSolanaWallet = (): GeneratedWallet => {
  const keypair = Keypair.generate();
  const secretKey = Buffer.from(keypair.secretKey).toString("base64");

  return {
    publicKey: keypair.publicKey.toBase58(),
    encryptedPrivateKey: encryptSecretKey(secretKey),
  };
};
