import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { usePactAuth } from "../auth/PactAuthProvider";
import { createApiAdapter } from "./api";
import { mobileContractDefaults } from "./config";
import type {
  CircleDto,
  CircleInviteDto,
  CommitmentDto,
  AcceptInviteDto,
  CreateCommitmentForm,
  CreateCircleInput,
  CurrentUserContext,
  UpdateCommitmentDetailsInput,
  UserDto,
  WalletDto,
} from "./contracts";
import type { DataSourceAdapter } from "./gateways";

type AppDataContextValue = {
  isLoading: boolean;
  error: string | null;
  currentUser: UserDto | null;
  people: UserDto[];
  wallet: WalletDto | null;
  circles: CircleDto[];
  commitments: CommitmentDto[];
  refresh: () => Promise<void>;
  getCommitment: (commitmentId: string) => CommitmentDto | undefined;
  createCommitment: (form: CreateCommitmentForm) => Promise<CommitmentDto>;
  submitProof: (commitmentId: string, imageUrl: string, note: string) => Promise<CommitmentDto>;
  uploadProofImage: (commitmentId: string, dataUrl: string) => Promise<string>;
  castVote: (commitmentId: string, decision: "approve" | "reject") => Promise<CommitmentDto>;
  resolveCommitment: (commitmentId: string) => Promise<CommitmentDto>;
  createCircle: (input: CreateCircleInput) => Promise<CircleDto>;
  createCircleInvite: (circleId: string) => Promise<CircleInviteDto>;
  acceptInvite: (code: string) => Promise<AcceptInviteDto>;
  updateCommitmentDetails: (
    commitmentId: string,
    input: UpdateCommitmentDetailsInput,
  ) => Promise<CommitmentDto>;
};

const AppDataContext = createContext<AppDataContextValue | null>(null);

const sortCommitments = (commitments: CommitmentDto[]): CommitmentDto[] =>
  [...commitments].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));

const WALLET_REFRESH_INTERVAL_MS = 15_000;

const mergePeople = (
  session: CurrentUserContext,
  commitments: CommitmentDto[],
): UserDto[] => {
  const people = new Map<string, UserDto>();

  for (const person of session.people) {
    people.set(person.id, person);
  }

  for (const commitment of commitments) {
    if (commitment.creator) {
      const existing = people.get(commitment.creator.id);
      people.set(commitment.creator.id, {
        id: commitment.creator.id,
        name: commitment.creator.name,
        email: existing?.email ?? `${commitment.creator.id}@placeholder.local`,
        avatarUrl: commitment.creator.avatarUrl,
        createdAt: commitment.creator.createdAt,
      });
    }

    for (const validator of commitment.validators) {
      if (!validator.user) {
        continue;
      }

      const existing = people.get(validator.user.id);
      people.set(validator.user.id, {
        id: validator.user.id,
        name: validator.user.name,
        email: existing?.email ?? `${validator.user.id}@placeholder.local`,
        avatarUrl: validator.user.avatarUrl,
        createdAt: validator.user.createdAt,
      });
    }
  }

  return [...people.values()];
};

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { getAccessToken, isLoading: isAuthLoading, isSignedIn } = usePactAuth();
  const adapter: DataSourceAdapter = useMemo(() => createApiAdapter(getAccessToken), [getAccessToken]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserDto | null>(null);
  const [people, setPeople] = useState<UserDto[]>([]);
  const [wallet, setWallet] = useState<WalletDto | null>(null);
  const [circles, setCircles] = useState<CircleDto[]>([]);
  const [commitments, setCommitments] = useState<CommitmentDto[]>([]);
  const [commitmentDrafts, setCommitmentDrafts] = useState<Record<string, UpdateCommitmentDetailsInput>>({});

  const applyDrafts = useCallback(
    (items: CommitmentDto[]): CommitmentDto[] =>
      items.map((commitment) => {
        const draft = commitmentDrafts[commitment.id];
        if (!draft) {
          return commitment;
        }

        return {
          ...commitment,
          title: draft.title,
          description: draft.description || null,
          deadline: draft.deadline,
          updatedAt: new Date().toISOString(),
        };
      }),
    [commitmentDrafts],
  );

  const refreshWallet = useCallback(async (): Promise<void> => {
    const walletResponse = await adapter.wallet.getWallet();
    setWallet(walletResponse);
  }, [adapter]);

  const loadState = useCallback(async (): Promise<void> => {
    setError(null);
    setIsLoading(true);

    try {
      const session = await adapter.session.getCurrentUserContext();
      const [walletResponse, circlesResponse, commitmentsResponse] = await Promise.all([
        adapter.wallet.getWallet(),
        adapter.circles.listCircles(),
        adapter.commitments.listCommitments({ scope: "all" }),
      ]);

      const commitmentList = sortCommitments(applyDrafts(commitmentsResponse));
      setCurrentUser(session.currentUser);
      setPeople(mergePeople(session, commitmentList));
      setWallet(walletResponse);
      setCircles(circlesResponse);
      setCommitments(commitmentList);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load app data");
    } finally {
      setIsLoading(false);
    }
  }, [adapter]);

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }

    if (!isSignedIn) {
      setIsLoading(false);
      setError(null);
      setCurrentUser(null);
      setPeople([]);
      setWallet(null);
      setCircles([]);
      setCommitments([]);
      setCommitmentDrafts({});
      return;
    }

    void loadState();
  }, [isAuthLoading, isSignedIn, loadState]);

  useEffect(() => {
    if (isAuthLoading || !isSignedIn) {
      return undefined;
    }

    const interval = setInterval(() => {
      void refreshWallet().catch((walletError) => {
        if (!wallet) {
          setError(walletError instanceof Error ? walletError.message : "Could not load wallet balance");
        }
      });
    }, WALLET_REFRESH_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [isAuthLoading, isSignedIn, refreshWallet, wallet]);

  const ensureCurrentUser = (): UserDto => {
    if (!currentUser) {
      throw new Error("Current user not loaded");
    }
    return currentUser;
  };

  const createCommitment = async (form: CreateCommitmentForm): Promise<CommitmentDto> => {
    ensureCurrentUser();
    const created = await adapter.commitments.createCommitment({
      title: form.title.trim(),
      circleId: form.circleId,
      description: form.description.trim() || null,
      stakeAmount: Number(form.stakeAmount),
      tokenSymbol: mobileContractDefaults.tokenSymbol,
      tokenMintAddress: mobileContractDefaults.tokenMintAddress,
      environment: mobileContractDefaults.environment,
      deadline: new Date(
        Date.now() + form.deadlineDays * 24 * 60 * 60 * 1000,
      ).toISOString(),
      proofType: "screenshot",
      validatorIds: form.validatorIds.length > 0 ? form.validatorIds : undefined,
      lockStake: true,
    });
    await loadState();
    return created;
  };

  const createCircle = async (input: CreateCircleInput): Promise<CircleDto> => {
    const created = await adapter.circles.createCircle({
      title: input.title.trim(),
      description: input.description?.trim() || null,
    });
    await loadState();
    return created;
  };

  const createCircleInvite = async (circleId: string): Promise<CircleInviteDto> => {
    const invite = await adapter.circles.createInvite(circleId);
    await loadState();
    return invite;
  };

  const acceptInvite = async (code: string): Promise<AcceptInviteDto> => {
    const accepted = await adapter.circles.acceptInvite(code.trim().toUpperCase());
    await loadState();
    return accepted;
  };

  const submitProof = async (
    commitmentId: string,
    imageUrl: string,
    note: string,
  ): Promise<CommitmentDto> => {
    const updated = await adapter.commitments.submitProof(commitmentId, {
      imageUrl,
      note: note.trim() || null,
    });
    await loadState();
    return updated;
  };

  const uploadProofImage = async (
    commitmentId: string,
    dataUrl: string,
  ): Promise<string> => {
    const uploaded = await adapter.commitments.uploadProofImage(commitmentId, {
      dataUrl,
    });
    return uploaded.imageUrl;
  };

  const castVote = async (
    commitmentId: string,
    decision: "approve" | "reject",
  ): Promise<CommitmentDto> => {
    const updated = await adapter.commitments.castVote(commitmentId, {
      decision,
    });
    await loadState();
    return updated;
  };

  const resolveCommitment = async (commitmentId: string): Promise<CommitmentDto> => {
    const updated = await adapter.commitments.resolveCommitment(commitmentId);
    await loadState();
    return updated;
  };

  const updateCommitmentDetails = async (
    commitmentId: string,
    input: UpdateCommitmentDetailsInput,
  ): Promise<CommitmentDto> => {
    const normalized: UpdateCommitmentDetailsInput = {
      title: input.title.trim(),
      description: input.description.trim(),
      deadline: input.deadline,
    };

    let updatedCommitment: CommitmentDto | null = null;
    setCommitmentDrafts((current) => ({
      ...current,
      [commitmentId]: normalized,
    }));
    setCommitments((current) =>
      sortCommitments(
        current.map((commitment) => {
          if (commitment.id !== commitmentId) {
            return commitment;
          }

          updatedCommitment = {
            ...commitment,
            title: normalized.title,
            description: normalized.description || null,
            deadline: normalized.deadline,
            updatedAt: new Date().toISOString(),
          };
          return updatedCommitment;
        }),
      ),
    );

    if (!updatedCommitment) {
      throw new Error("Commitment not found");
    }

    return updatedCommitment;
  };

  return (
    <AppDataContext.Provider
      value={{
        isLoading,
        error,
        currentUser,
        people,
        wallet,
        circles,
        commitments,
        refresh: loadState,
        getCommitment: (commitmentId) =>
          commitments.find((commitment) => commitment.id === commitmentId),
        createCommitment,
        createCircle,
        createCircleInvite,
        acceptInvite,
        submitProof,
        uploadProofImage,
        castVote,
        resolveCommitment,
        updateCommitmentDetails,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export const useAppData = (): AppDataContextValue => {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error("useAppData must be used within AppDataProvider");
  }
  return context;
};
