export type DataSourceMode = "mock" | "api";

const rawMode = process.env.EXPO_PUBLIC_DATA_SOURCE;

export const dataSourceMode: DataSourceMode = rawMode === "api" ? "api" : "mock";
export const apiBaseUrl =
  process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "http://127.0.0.1:5001";

export const demoBootstrapIdentity = {
  name: process.env.EXPO_PUBLIC_DEMO_NAME ?? "Demo Builder",
  email: process.env.EXPO_PUBLIC_DEMO_EMAIL ?? "demo.builder@pact.local",
  avatarUrl:
    process.env.EXPO_PUBLIC_DEMO_AVATAR_URL ??
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
};

export const mobileContractDefaults = {
  tokenSymbol: "USDC",
  tokenMintAddress: "So11111111111111111111111111111111111111112",
  environment: "localnet" as const,
  escrowMode: "mocked" as const,
};
