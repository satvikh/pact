export type DataSourceMode = "mock" | "api";

const rawMode = process.env.EXPO_PUBLIC_DATA_SOURCE;

export const dataSourceMode: DataSourceMode = rawMode === "api" ? "api" : "mock";
export const apiBaseUrl =
  process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "http://127.0.0.1:5001";

export const mobileContractDefaults = {
  tokenSymbol: "USDC",
  tokenMintAddress: "So11111111111111111111111111111111111111112",
  environment: "localnet" as const,
  escrowMode: "mocked" as const,
};
