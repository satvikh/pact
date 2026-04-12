import { Keypair } from "@solana/web3.js";

export type GeneratedWallet = {
  publicKey: string;
  encryptedPrivateKey: string;
};

export const encryptSecretKey = (secretKey: string): string => {
  return `mvp_stub:${Buffer.from(secretKey, "utf8").toString("base64")}`;
};

export const decryptSecretKey = (encryptedPrivateKey: string): string => {
  const prefix = "mvp_stub:";

  if (!encryptedPrivateKey.startsWith(prefix)) {
    throw new Error("Unsupported MVP wallet key format");
  }

  return Buffer.from(encryptedPrivateKey.slice(prefix.length), "base64").toString("utf8");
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
