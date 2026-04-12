export const apiBaseUrl =
  process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "http://127.0.0.1:5001";

export const mobileContractDefaults = {
  tokenSymbol: process.env.EXPO_PUBLIC_TOKEN_SYMBOL ?? "DEMO_USDC",
  tokenMintAddress: process.env.EXPO_PUBLIC_TOKEN_MINT_ADDRESS ?? "DEMO_USDC_MOCK_MINT",
  environment: (process.env.EXPO_PUBLIC_SOLANA_ENVIRONMENT ?? "devnet") as "devnet" | "localnet",
  escrowMode: "mocked" as const,
};
