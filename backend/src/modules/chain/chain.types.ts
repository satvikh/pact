export type ChainEnvironment = "devnet" | "localnet";
export type EscrowMode = "mocked" | "spl_token";
export type DemoTokenSymbol = "DEMO_USDC";

export type ChainConfig = {
  environment: ChainEnvironment;
  escrowMode: EscrowMode;
  tokenSymbol: DemoTokenSymbol;
  tokenMintAddress: string;
  rpcUrl: string;
};

export type TokenBalance = {
  walletAddress: string;
  amount: number;
  tokenSymbol: DemoTokenSymbol;
  tokenMintAddress: string;
  environment: ChainEnvironment;
  escrowMode: EscrowMode;
};

export type SolBalance = {
  walletAddress: string;
  amount: number | null;
  usdPrice: number;
  usdValue: number | null;
  environment: ChainEnvironment;
};

export type CreateCircleOnChainParams = {
  circleId: string;
  creatorWalletAddress: string;
};

export type CircleChainRecord = {
  circleId: string;
  circleAddress: string;
  vaultAddress: string;
  environment: ChainEnvironment;
  mode: EscrowMode;
};

export type ChainHealth = {
  ok: boolean;
  mode: EscrowMode;
  environment: ChainEnvironment;
  rpcOk: boolean;
  details?: unknown;
};

export interface ChainService {
  getConfig(): ChainConfig;
  getHealth(): Promise<ChainHealth>;
  getUserTokenBalance(walletAddress: string): Promise<TokenBalance>;
  getUserSolBalance(walletAddress: string): Promise<SolBalance>;
  ensureUserTokenAccount(walletAddress: string): Promise<TokenBalance>;
  createCircleRecord(params: CreateCircleOnChainParams): Promise<CircleChainRecord>;
}
