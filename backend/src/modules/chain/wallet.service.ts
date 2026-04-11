import { Keypair } from "@solana/web3.js";

export type GeneratedWallet = {
  publicKey: string;
  encryptedPrivateKey: string;
};

export const encryptSecretKey = (secretKey: string): string => {
  return `mvp_stub:${Buffer.from(secretKey, "utf8").toString("base64")}`;
};

export const generateSolanaWallet = (): GeneratedWallet => {
  const keypair = Keypair.generate();
  const secretKey = Buffer.from(keypair.secretKey).toString("base64");

  return {
    publicKey: keypair.publicKey.toBase58(),
    encryptedPrivateKey: encryptSecretKey(secretKey),
  };
};
