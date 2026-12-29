import { apiBaseUrl } from "./config";
import type {
  CastVoteInput,
  AcceptInviteDto,
  CircleDto,
  CircleInviteDto,
  CommitmentDto,
  CreateCircleInput,
  CreateCommitmentInput,
  CurrentUserContext,
  InvitePreviewDto,
  SubmitProofInput,
  UploadProofImageInput,
  UploadProofImageResponse,
  UserDto,
  WalletDto,
} from "./contracts";
import type { DataSourceAdapter } from "./gateways";

type BootstrapResponse = {
  user: UserDto;
  wallet: WalletDto;
};

type ListUsersResponse = {
  users: UserDto[];
};

const fetchJson = async <T>(
  getAccessToken: () => Promise<string>,
  path: string,
  init?: RequestInit,
): Promise<T> => {
  const accessToken = await getAccessToken();
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(()=>null);
    throw new Error(body?.error?.message || `Request failed (${response.status})`);
  }

  return (await response.json()) as T;
};

export const fetchInvitePreviewPublic = async (code: string): Promise<InvitePreviewDto> => {
  const response = await fetch(`${apiBaseUrl}/invites/${encodeURIComponent(code)}`);
  const body = (await response.json().catch(() => null)) as
    | InvitePreviewDto
    | { error?: { message?: string } }
    | null;

  if (!response.ok) {
    throw new Error(
      body && "error" in body ? body.error?.message ?? "Invite not found" : "Invite not found",
    );
  }

  return body as InvitePreviewDto;
};

export const createApiAdapter = (
  getAccessToken: () => Promise<string>,
): DataSourceAdapter => {
  return {
    session: {
      async getCurrentUserContext(): Promise<CurrentUserContext> {
        const [bootstrap, usersResponse] = await Promise.all([
          fetchJson<BootstrapResponse>(getAccessToken, "/auth/me"),
          fetchJson<ListUsersResponse>(getAccessToken, "/users"),
        ]);
        return {
          currentUser: bootstrap.user,
          people: usersResponse.users,
        };
      },
    },
    wallet: {
      async getWallet(): Promise<WalletDto> {
        const response = await fetchJson<{ wallet: WalletDto }>(getAccessToken, "/wallets/me");
        return response.wallet;
      },
    },
    circles: {
      async listCircles(): Promise<CircleDto[]> {
        const response = await fetchJson<{ circles: CircleDto[] }>(getAccessToken, "/circles");
        return response.circles;
      },
      async getCircle(circleId: string): Promise<CircleDto> {
        const response = await fetchJson<{ circle: CircleDto }>(
          getAccessToken,
          `/circles/${circleId}`,
        );
        return response.circle;
      },
      async createCircle(input: CreateCircleInput): Promise<CircleDto> {
        const response = await fetchJson<{ circle: CircleDto }>(getAccessToken, "/circles", {
          method: "POST",
          body: JSON.stringify(input),
        });
        return response.circle;
      },
      async createInvite(circleId: string): Promise<CircleInviteDto> {
        const response = await fetchJson<{
          inviteCode: string;
          shareLink: string;
        }>(getAccessToken, `/circles/${circleId}/invites`, {
          method: "POST",
          body: JSON.stringify({ role: "member" }),
        });
        return response;
      },
      async getInvitePreview(code: string): Promise<InvitePreviewDto> {
        return fetchJson<InvitePreviewDto>(getAccessToken, `/invites/${encodeURIComponent(code)}`);
      },
      async acceptInvite(code: string): Promise<AcceptInviteDto> {
        return fetchJson<AcceptInviteDto>(
          getAccessToken,
          `/invites/${encodeURIComponent(code)}/accept`,
          {
            method: "POST",
            body: JSON.stringify({}),
          },
        );
      },
    },
    commitments: {
      async listCommitments(filters): Promise<CommitmentDto[]> {
        const params = new URLSearchParams();
        if (filters.scope) {
          params.set("scope", filters.scope);
        }
        if (filters.status) {
          params.set("status", filters.status);
        }
        if (filters.circleId) {
          params.set("circleId", filters.circleId);
        }

        const query = params.toString();
        const response = await fetchJson<{ commitments: CommitmentDto[] }>(
          getAccessToken,
          `/commitments${query ? `?${query}` : ""}`,
        );
        return response.commitments;
      },
      async getCommitment(commitmentId: string): Promise<CommitmentDto> {
        const response = await fetchJson<{ commitment: CommitmentDto }>(
          getAccessToken,
          `/commitments/${commitmentId}`,
        );
        return response.commitment;
      },
      async createCommitment(input: CreateCommitmentInput): Promise<CommitmentDto> {
        const response = await fetchJson<{ commitment: CommitmentDto }>(
          getAccessToken,
          "/commitments",
          {
            method: "POST",
            body: JSON.stringify(input),
          },
        );
        return response.commitment;
      },
      async uploadProofImage(
        commitmentId: string,
        input: UploadProofImageInput,
      ): Promise<UploadProofImageResponse> {
        return fetchJson<UploadProofImageResponse>(
          getAccessToken,
          `/commitments/${commitmentId}/proof-image`,
          {
            method: "POST",
            body: JSON.stringify(input),
          },
        );
      },
      async submitProof(
        commitmentId: string,
        input: SubmitProofInput,
      ): Promise<CommitmentDto> {
        const response = await fetchJson<{ commitment: CommitmentDto }>(
          getAccessToken,
          `/commitments/${commitmentId}/submit-proof`,
          {
            method: "POST",
            body: JSON.stringify(input),
          },
        );
        return response.commitment;
      },
      async castVote(commitmentId: string, input: CastVoteInput): Promise<CommitmentDto> {
        const response = await fetchJson<{ commitment: CommitmentDto }>(
          getAccessToken,
          `/commitments/${commitmentId}/votes`,
          {
            method: "POST",
            body: JSON.stringify(input),
          },
        );
        return response.commitment;
      },
      async changeCommitment(id, action, input) {
        const result = await fetchJson<{commitment:CommitmentDto}>(getAccessToken,
          `/commitments/${id}/${action}`,{method:"POST",body:JSON.stringify(input ?? {})});
        return result.commitment;
      },
      async resolveCommitment(commitmentId: string): Promise<CommitmentDto> {
        const response = await fetchJson<{ commitment: CommitmentDto }>(
          getAccessToken,
          `/commitments/${commitmentId}/resolve`,
          {
            method: "POST", body: "{}",
          },
        );
        return response.commitment;
      },
    },
  };
};
