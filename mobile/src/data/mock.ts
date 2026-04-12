import { mobileContractDefaults } from "./config";
import type {
  CastVoteInput,
  CircleDto,
  CircleMemberDto,
  CommitmentDto,
  CommitmentStatus,
  CommitmentValidatorDto,
  CreateCircleInput,
  CreateCommitmentInput,
  CurrentUserContext,
  ProofSubmissionDto,
  SubmitProofInput,
  TimelineEventDto,
  UserDto,
  UserSummaryDto,
  VoteDto,
  WalletDto,
} from "./contracts";
import type { DataSourceAdapter } from "./gateways";

type MockState = {
  currentUserId: string;
  users: UserDto[];
  wallets: Record<string, WalletDto>;
  circles: CircleDto[];
  commitments: CommitmentDto[];
};

const now = Date.now();

const daysFromNow = (days: number): string =>
  new Date(now + days * 24 * 60 * 60 * 1000).toISOString();

const hoursAgo = (hours: number): string =>
  new Date(now - hours * 60 * 60 * 1000).toISOString();

const generateId = (prefix: string): string =>
  `${prefix}-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;

const toUserSummary = (user: UserDto, wallet: WalletDto | undefined): UserSummaryDto => ({
  id: user.id,
  name: user.name,
  avatarUrl: user.avatarUrl,
  walletAddress: wallet?.publicKey ?? null,
  createdAt: user.createdAt,
});

const buildTimeline = (
  commitment: Pick<CommitmentDto, "createdAt" | "updatedAt" | "status">,
  proof: ProofSubmissionDto | null,
  votes: VoteDto[],
): TimelineEventDto[] => {
  const events: TimelineEventDto[] = [
    {
      type: "created",
      at: commitment.createdAt,
      label: "Commitment created",
    },
  ];

  if (proof) {
    events.push({
      type: "proof_submitted",
      at: proof.submittedAt,
      label: "Proof submitted",
    });
  }

  for (const vote of votes) {
    events.push({
      type: "vote_recorded",
      at: vote.votedAt,
      label: `Validator voted ${vote.decision}`,
    });
  }

  if (commitment.status === "won" || commitment.status === "lost") {
    events.push({
      type: "resolved",
      at: commitment.updatedAt,
      label: commitment.status === "won" ? "Stake returned" : "Stake forfeited",
    });
  }

  return events.sort((left, right) => left.at.localeCompare(right.at));
};

const computeResolution = (
  votes: Pick<VoteDto, "decision">[],
  validatorCount: number,
): Extract<CommitmentStatus, "won" | "lost"> | null => {
  const approvals = votes.filter((vote) => vote.decision === "approve").length;
  const rejections = votes.filter((vote) => vote.decision === "reject").length;
  const threshold = Math.floor(validatorCount / 2) + 1;

  if (approvals >= threshold) {
    return "won";
  }

  if (rejections >= threshold) {
    return "lost";
  }

  if (votes.length >= validatorCount) {
    return approvals > rejections ? "won" : "lost";
  }

  return null;
};

const cloneCommitment = (commitment: CommitmentDto): CommitmentDto => ({
  ...commitment,
  creator: commitment.creator ? { ...commitment.creator } : undefined,
  validators: commitment.validators.map((validator) => ({
    ...validator,
    user: validator.user ? { ...validator.user } : undefined,
  })),
  proof: commitment.proof ? { ...commitment.proof } : null,
  votes: commitment.votes.map((vote) => ({ ...vote })),
  timeline: commitment.timeline.map((event) => ({ ...event })),
  escrow: { ...commitment.escrow },
});

const cloneCircle = (circle: CircleDto): CircleDto => ({
  ...circle,
  members: circle.members.map((member) => ({ ...member })),
});

const buildInitialState = (): MockState => {
  const users: UserDto[] = [
    {
      id: "11111111-1111-4111-8111-111111111111",
      name: "Demo Builder",
      email: "demo.builder@pact.local",
      avatarUrl:
        "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
      createdAt: hoursAgo(120),
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      name: "Alex Chen",
      email: "alex@pact.local",
      avatarUrl:
        "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80",
      createdAt: hoursAgo(118),
    },
    {
      id: "33333333-3333-4333-8333-333333333333",
      name: "Marcus Lee",
      email: "marcus@pact.local",
      avatarUrl:
        "https://images.unsplash.com/photo-1504257432389-52343af06ae3?auto=format&fit=crop&w=400&q=80",
      createdAt: hoursAgo(117),
    },
    {
      id: "44444444-4444-4444-8444-444444444444",
      name: "Jordan Park",
      email: "jordan@pact.local",
      avatarUrl:
        "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80",
      createdAt: hoursAgo(116),
    },
  ];

  const wallets: Record<string, WalletDto> = {
    [users[0].id]: {
      publicKey: "9xH3mK2aS4qP7rW8tY1uV9nB2cD4eF6gH8jK1mN3pQ5",
      demoTokenBalance: 125,
      tokenSymbol: mobileContractDefaults.tokenSymbol,
      tokenMintAddress: mobileContractDefaults.tokenMintAddress,
      environment: mobileContractDefaults.environment,
      escrowMode: mobileContractDefaults.escrowMode,
    },
    [users[1].id]: {
      publicKey: "3sM2xK9qL5tW8rB1nD7fG4hJ6kP2mQ9vC1zX5aN7dR2",
      demoTokenBalance: 210,
      tokenSymbol: mobileContractDefaults.tokenSymbol,
      tokenMintAddress: mobileContractDefaults.tokenMintAddress,
      environment: mobileContractDefaults.environment,
      escrowMode: mobileContractDefaults.escrowMode,
    },
    [users[2].id]: {
      publicKey: "7cL2mN9pQ4rT6vW8xY1zA3bD5fG7hJ9kM2nP4qR6sT8",
      demoTokenBalance: 180,
      tokenSymbol: mobileContractDefaults.tokenSymbol,
      tokenMintAddress: mobileContractDefaults.tokenMintAddress,
      environment: mobileContractDefaults.environment,
      escrowMode: mobileContractDefaults.escrowMode,
    },
    [users[3].id]: {
      publicKey: "5qR9tY2uI4oP6aS8dF1gH3jK5lZ7xC9vB2nM4pQ6rS8",
      demoTokenBalance: 165,
      tokenSymbol: mobileContractDefaults.tokenSymbol,
      tokenMintAddress: mobileContractDefaults.tokenMintAddress,
      environment: mobileContractDefaults.environment,
      escrowMode: mobileContractDefaults.escrowMode,
    },
  };

  const circleMembers: CircleMemberDto[] = [
    {
      userId: users[0].id,
      role: "creator",
      hasDeposited: true,
      depositedAt: hoursAgo(72),
    },
    {
      userId: users[1].id,
      role: "validator",
      hasDeposited: true,
      depositedAt: hoursAgo(71),
    },
    {
      userId: users[2].id,
      role: "validator",
      hasDeposited: true,
      depositedAt: hoursAgo(70),
    },
    {
      userId: users[3].id,
      role: "member",
      hasDeposited: false,
      depositedAt: null,
    },
  ];

  const circles: CircleDto[] = [
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      creatorUserId: users[0].id,
      title: "MVP Sprint Circle",
      description: "Friends keeping each other honest while shipping fast.",
      stakeAmount: 50,
      deadline: daysFromNow(14),
      status: "funding",
      resolutionMode: "vote",
      onchainCircleAddress: null,
      onchainVaultAddress: null,
      createdAt: hoursAgo(72),
      resolvedAt: null,
      members: circleMembers,
    },
  ];

  const buildValidators = (ids: string[], createdAt: string): CommitmentValidatorDto[] =>
    ids.map((validatorId) => {
      const user = users.find((entry) => entry.id === validatorId);
      return {
        id: generateId("validator"),
        validatorId,
        createdAt,
        user: user ? toUserSummary(user, wallets[user.id]) : undefined,
      };
    });

  const creatorSummary = (userId: string): UserSummaryDto | undefined => {
    const user = users.find((entry) => entry.id === userId);
    return user ? toUserSummary(user, wallets[user.id]) : undefined;
  };

  const c1CreatedAt = hoursAgo(24);
  const c2CreatedAt = hoursAgo(30);
  const c3CreatedAt = hoursAgo(60);
  const c2Proof: ProofSubmissionDto = {
    id: generateId("proof"),
    commitmentId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    imageUrl:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80",
    note: "Shipped the auth flow, dashboard polish, and pushed staging before the deadline.",
    submittedAt: hoursAgo(4),
  };
  const c2Votes: VoteDto[] = [
    {
      id: generateId("vote"),
      commitmentId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      validatorId: users[2].id,
      decision: "approve",
      votedAt: hoursAgo(3),
    },
  ];
  const c3Proof: ProofSubmissionDto = {
    id: generateId("proof"),
    commitmentId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    imageUrl:
      "https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=800&q=80",
    note: "Closed the sprint scope and published the landing page.",
    submittedAt: hoursAgo(29),
  };
  const c3Votes: VoteDto[] = [
    {
      id: generateId("vote"),
      commitmentId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      validatorId: users[1].id,
      decision: "approve",
      votedAt: hoursAgo(28),
    },
    {
      id: generateId("vote"),
      commitmentId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      validatorId: users[2].id,
      decision: "approve",
      votedAt: hoursAgo(27),
    },
  ];

  const commitments = ([
    {
      id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
      creatorId: users[0].id,
      creator: creatorSummary(users[0].id),
      title: "Ship MVP by Friday",
      description: "Finish the mobile flow, connect data, and clean up the dashboard.",
      stakeAmount: 50,
      tokenSymbol: mobileContractDefaults.tokenSymbol,
      tokenMintAddress: mobileContractDefaults.tokenMintAddress,
      environment: mobileContractDefaults.environment,
      deadline: daysFromNow(2),
      proofType: "screenshot",
      status: "awaiting_proof",
      escrowMode: mobileContractDefaults.escrowMode,
      escrowReference: "escrow-demo-1",
      resolutionRule: "majority_approval",
      createdAt: c1CreatedAt,
      updatedAt: c1CreatedAt,
      validators: buildValidators([users[1].id, users[2].id, users[3].id], c1CreatedAt),
      proof: null,
      votes: [],
      timeline: [],
      escrow: {
        mode: mobileContractDefaults.escrowMode,
        reference: "escrow-demo-1",
        status: "locked",
      },
    },
    {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      creatorId: users[1].id,
      creator: creatorSummary(users[1].id),
      title: "Close three high-priority bugs",
      description: "Need one more validator to approve before this pays out.",
      stakeAmount: 30,
      tokenSymbol: mobileContractDefaults.tokenSymbol,
      tokenMintAddress: mobileContractDefaults.tokenMintAddress,
      environment: mobileContractDefaults.environment,
      deadline: daysFromNow(1),
      proofType: "screenshot",
      status: "awaiting_votes",
      escrowMode: mobileContractDefaults.escrowMode,
      escrowReference: "escrow-demo-2",
      resolutionRule: "majority_approval",
      createdAt: c2CreatedAt,
      updatedAt: hoursAgo(3),
      validators: buildValidators([users[0].id, users[2].id, users[3].id], c2CreatedAt),
      proof: c2Proof,
      votes: c2Votes,
      timeline: [],
      escrow: {
        mode: mobileContractDefaults.escrowMode,
        reference: "escrow-demo-2",
        status: "locked",
      },
    },
    {
      id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      creatorId: users[0].id,
      creator: creatorSummary(users[0].id),
      title: "Read 10 pages daily",
      description: "Completed last week and paid back out.",
      stakeAmount: 15,
      tokenSymbol: mobileContractDefaults.tokenSymbol,
      tokenMintAddress: mobileContractDefaults.tokenMintAddress,
      environment: mobileContractDefaults.environment,
      deadline: hoursAgo(30),
      proofType: "screenshot",
      status: "won",
      escrowMode: mobileContractDefaults.escrowMode,
      escrowReference: "escrow-demo-3",
      resolutionRule: "majority_approval",
      createdAt: c3CreatedAt,
      updatedAt: hoursAgo(27),
      validators: buildValidators([users[1].id, users[2].id, users[3].id], c3CreatedAt),
      proof: c3Proof,
      votes: c3Votes,
      timeline: [],
      escrow: {
        mode: mobileContractDefaults.escrowMode,
        reference: "escrow-demo-3",
        status: "released",
      },
    },
  ] satisfies CommitmentDto[]).map((commitment): CommitmentDto => ({
    ...commitment,
    timeline: buildTimeline(commitment, commitment.proof, commitment.votes),
  }));

  return {
    currentUserId: users[0].id,
    users,
    wallets,
    circles,
    commitments,
  };
};

let state = buildInitialState();

const getUser = (userId: string): UserDto => {
  const user = state.users.find((entry) => entry.id === userId);
  if (!user) {
    throw new Error(`Unknown user: ${userId}`);
  }
  return user;
};

const getWallet = (userId: string): WalletDto => {
  const wallet = state.wallets[userId];
  if (!wallet) {
    throw new Error(`Missing wallet for user: ${userId}`);
  }
  return wallet;
};

const hydrateCommitment = (commitment: CommitmentDto): CommitmentDto => {
  const creator = getUser(commitment.creatorId);
  const hydrated = cloneCommitment(commitment);
  hydrated.creator = toUserSummary(creator, getWallet(creator.id));
  hydrated.validators = hydrated.validators.map((validator) => {
    const user = getUser(validator.validatorId);
    return {
      ...validator,
      user: toUserSummary(user, getWallet(user.id)),
    };
  });
  hydrated.timeline = buildTimeline(hydrated, hydrated.proof, hydrated.votes);
  return hydrated;
};

const replaceCommitment = (updated: CommitmentDto): CommitmentDto => {
  state = {
    ...state,
    commitments: state.commitments
      .map((existing) => (existing.id === updated.id ? updated : existing))
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)),
  };
  return hydrateCommitment(updated);
};

const maybeAdjustWalletForResolution = (
  commitment: CommitmentDto,
  nextStatus: Extract<CommitmentStatus, "won" | "lost">,
): void => {
  const creatorWallet = getWallet(commitment.creatorId);
  if (commitment.escrow.status !== "locked") {
    return;
  }
  if (nextStatus === "won") {
    creatorWallet.demoTokenBalance += commitment.stakeAmount;
  }
};

export const createMockAdapter = (): DataSourceAdapter => ({
  session: {
    async getCurrentUserContext(): Promise<CurrentUserContext> {
      const currentUser = getUser(state.currentUserId);
      return {
        currentUser: { ...currentUser },
        people: state.users.map((user) => ({ ...user })),
      };
    },
  },
  wallet: {
    async getWallet(): Promise<WalletDto> {
      return { ...getWallet(state.currentUserId) };
    },
  },
  circles: {
    async listCircles(): Promise<CircleDto[]> {
      return state.circles
        .filter((circle) => circle.members.some((member) => member.userId === state.currentUserId))
        .map(cloneCircle);
    },
    async getCircle(circleId: string): Promise<CircleDto> {
      const circle = state.circles.find((entry) => entry.id === circleId);
      if (!circle) {
        throw new Error("Circle not found");
      }
      return cloneCircle(circle);
    },
    async createCircle(input: CreateCircleInput): Promise<CircleDto> {
      const createdAt = new Date().toISOString();
      const circle: CircleDto = {
        id: generateId("circle"),
        creatorUserId: state.currentUserId,
        title: input.title,
        description: input.description ?? null,
        stakeAmount: input.stakeAmount,
        deadline: input.deadline,
        status: "funding",
        resolutionMode: input.resolutionMode,
        onchainCircleAddress: null,
        onchainVaultAddress: null,
        createdAt,
        resolvedAt: null,
        members: [
          {
            userId: state.currentUserId,
            role: "creator",
            hasDeposited: true,
            depositedAt: createdAt,
          },
          ...input.members.map((member) => ({
            ...member,
            hasDeposited: false,
            depositedAt: null,
          })),
        ],
      };
      state = { ...state, circles: [circle, ...state.circles] };
      return cloneCircle(circle);
    },
  },
  commitments: {
    async listCommitments(filters): Promise<CommitmentDto[]> {
      return state.commitments
        .filter((commitment) => {
          if (filters.scope === "creator" && commitment.creatorId !== state.currentUserId) {
            return false;
          }
          if (
            filters.scope === "validator" &&
            !commitment.validators.some(
              (validator) => validator.validatorId === state.currentUserId,
            )
          ) {
            return false;
          }
          if (
            filters.scope !== "creator" &&
            filters.scope !== "validator" &&
            commitment.creatorId !== state.currentUserId &&
            !commitment.validators.some(
              (validator) => validator.validatorId === state.currentUserId,
            )
          ) {
            return false;
          }
          if (filters.status && commitment.status !== filters.status) {
            return false;
          }
          return true;
        })
        .map(hydrateCommitment);
    },
    async getCommitment(commitmentId: string): Promise<CommitmentDto> {
      const commitment = state.commitments.find((entry) => entry.id === commitmentId);
      if (!commitment) {
        throw new Error("Commitment not found");
      }
      return hydrateCommitment(commitment);
    },
    async createCommitment(input: CreateCommitmentInput): Promise<CommitmentDto> {
      const creatorId = state.currentUserId;
      const creator = getUser(creatorId);
      const createdAt = new Date().toISOString();
      const escrowReference = input.lockStake ? generateId("escrow") : null;
      const validators: CommitmentValidatorDto[] = input.validatorIds.map((validatorId) => {
        const validator = getUser(validatorId);
        return {
          id: generateId("validator"),
          validatorId,
          createdAt,
          user: toUserSummary(validator, getWallet(validatorId)),
        };
      });

      if (input.lockStake) {
        getWallet(creatorId).demoTokenBalance -= input.stakeAmount;
      }

      const commitment: CommitmentDto = {
        id: generateId("commitment"),
        creatorId,
        creator: toUserSummary(creator, getWallet(creatorId)),
        title: input.title,
        description: input.description ?? null,
        stakeAmount: input.stakeAmount,
        tokenSymbol: input.tokenSymbol,
        tokenMintAddress: input.tokenMintAddress,
        environment: input.environment,
        deadline: input.deadline,
        proofType: input.proofType,
        status: "awaiting_proof",
        escrowMode: mobileContractDefaults.escrowMode,
        escrowReference,
        resolutionRule: "majority_approval",
        createdAt,
        updatedAt: createdAt,
        validators,
        proof: null,
        votes: [],
        timeline: [],
        escrow: {
          mode: mobileContractDefaults.escrowMode,
          reference: escrowReference,
          status: input.lockStake ? "locked" : "not_locked",
        },
      };
      commitment.timeline = buildTimeline(commitment, commitment.proof, commitment.votes);
      state = { ...state, commitments: [commitment, ...state.commitments] };
      return hydrateCommitment(commitment);
    },
    async submitProof(commitmentId: string, input: SubmitProofInput): Promise<CommitmentDto> {
      const existing = state.commitments.find((entry) => entry.id === commitmentId);
      if (!existing) {
        throw new Error("Commitment not found");
      }
      if (existing.status !== "awaiting_proof" || existing.proof) {
        throw new Error("Proof cannot be submitted right now");
      }

      const updatedAt = new Date().toISOString();
      const updated: CommitmentDto = {
        ...existing,
        status: "awaiting_votes",
        updatedAt,
        proof: {
          id: generateId("proof"),
          commitmentId,
          imageUrl: input.imageUrl,
          note: input.note ?? null,
          submittedAt: updatedAt,
        },
      };
      updated.timeline = buildTimeline(updated, updated.proof, updated.votes);
      return replaceCommitment(updated);
    },
    async castVote(commitmentId: string, input: CastVoteInput): Promise<CommitmentDto> {
      const existing = state.commitments.find((entry) => entry.id === commitmentId);
      const validatorId = state.currentUserId;
      if (!existing) {
        throw new Error("Commitment not found");
      }
      if (existing.status !== "awaiting_votes") {
        throw new Error("Votes are not open for this commitment");
      }
      if (!existing.validators.some((validator) => validator.validatorId === validatorId)) {
        throw new Error("Validator is not assigned to this commitment");
      }
      if (existing.votes.some((vote) => vote.validatorId === validatorId)) {
        throw new Error("Validator has already voted");
      }

      const votedAt = new Date().toISOString();
      const updatedVotes: VoteDto[] = [
        ...existing.votes,
        {
          id: generateId("vote"),
          commitmentId,
          validatorId,
          decision: input.decision,
          votedAt,
        },
      ];
      const resolvedStatus = computeResolution(updatedVotes, existing.validators.length);
      const updatedStatus = resolvedStatus ?? existing.status;
      const updated: CommitmentDto = {
        ...existing,
        status: updatedStatus,
        updatedAt: votedAt,
        votes: updatedVotes,
        escrow: {
          ...existing.escrow,
          status:
            updatedStatus === "won"
              ? "released"
              : updatedStatus === "lost"
                ? "forfeited"
                : existing.escrow.status,
        },
      };
      if (resolvedStatus) {
        maybeAdjustWalletForResolution(existing, resolvedStatus);
      }
      updated.timeline = buildTimeline(updated, updated.proof, updated.votes);
      return replaceCommitment(updated);
    },
    async resolveCommitment(commitmentId: string): Promise<CommitmentDto> {
      const existing = state.commitments.find((entry) => entry.id === commitmentId);
      if (!existing) {
        throw new Error("Commitment not found");
      }
      if (existing.status === "awaiting_proof") {
        throw new Error("Cannot resolve before proof submission");
      }

      const resolvedStatus = computeResolution(existing.votes, existing.validators.length);
      if (!resolvedStatus) {
        return hydrateCommitment(existing);
      }

      const updatedAt = new Date().toISOString();
      const updated: CommitmentDto = {
        ...existing,
        status: resolvedStatus,
        updatedAt,
        escrow: {
          ...existing.escrow,
          status: resolvedStatus === "won" ? "released" : "forfeited",
        },
      };
      maybeAdjustWalletForResolution(existing, resolvedStatus);
      updated.timeline = buildTimeline(updated, updated.proof, updated.votes);
      return replaceCommitment(updated);
    },
  },
});
