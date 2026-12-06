import {
  useAccount,
  useReadContract,
  useReadContracts,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { parseEther } from "viem";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "./constants";

/* ============================================================
   DEVTRUST V3 READ HOOKS
   ============================================================ */

/**
 * Read the next DevTrust PR ID.
 *
 * The next PR registered will receive this ID.
 */
export function useNextPRId() {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "nextPRId",
  });
}

/**
 * Read all registered DevTrust PR records.
 *
 * nextPRId is the ID that will be assigned to the next PR,
 * so valid existing PR IDs are 1 through nextPRId - 1.
 *
 * For each PR we read:
 * - basic PR information
 * - staking information
 * - testing eligibility
 * - lifecycle status
 * - merge information
 *
 * Reviewer-specific information is intentionally NOT included
 * here. Use useReview(prId, reviewer) separately for that.
 */
export function useAllPRs() {
  const {
    data: nextPRId,
    isLoading: isLoadingNextPRId,
  } = useNextPRId();

  const count =
    nextPRId !== undefined && nextPRId > 0n
      ? Number(nextPRId - 1n)
      : 0;

  const contracts = Array.from(
    { length: count },
    (_, index) => {
      const prId = BigInt(index + 1);

      return [
        // 1. Basic PR information
        {
          address: CONTRACT_ADDRESS,
          abi: CONTRACT_ABI,
          functionName: "getPRBasic" as const,
          args: [prId],
        },

        // 2. Staking information
        {
          address: CONTRACT_ADDRESS,
          abi: CONTRACT_ABI,
          functionName: "getPRStaking" as const,
          args: [prId],
        },

        // 3. Testing eligibility
        {
          address: CONTRACT_ADDRESS,
          abi: CONTRACT_ABI,
          functionName: "getTestingEligibility" as const,
          args: [prId],
        },

        // 4. PR lifecycle status
        {
          address: CONTRACT_ADDRESS,
          abi: CONTRACT_ABI,
          functionName: "getPRStatus" as const,
          args: [prId],
        },

        // 5. Merge information
        {
          address: CONTRACT_ADDRESS,
          abi: CONTRACT_ABI,
          functionName: "getPRMergeInfo" as const,
          args: [prId],
        },
      ];
    }
  ).flat();

  const result = useReadContracts({
    contracts,
    query: {
      enabled: count > 0,
      refetchInterval: 5000,
    },
  });

  return {
    ...result,
    nextPRId,
    isLoadingNextPRId,
    count,
  };
}

/**
 * Read basic information about a PR.
 *
 * Returns:
 * [id, repository, prNumber, prUrl, developer, company]
 */
export function usePRBasic(prId: bigint | undefined) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getPRBasic",
    args: prId !== undefined ? [prId] : undefined,
    query: {
      enabled: prId !== undefined,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read PR staking information.
 *
 * Returns:
 * - developer stake
 * - company-funded reviewer reward pool
 * - total reviewer stake
 * - reviewer count
 */
export function usePRStaking(prId: bigint | undefined) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getPRStaking",
    args: prId !== undefined ? [prId] : undefined,
    query: {
      enabled: prId !== undefined,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read the company-defined minimum APPROVE stake
 * and whether the PR is eligible for company testing.
 *
 * Returns:
 * [minApprovalStake, testingEligible]
 */
export function usePRThreshold(prId: bigint | undefined) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getPRThreshold",
    args: prId !== undefined ? [prId] : undefined,
    query: {
      enabled: prId !== undefined,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read the complete testing eligibility state.
 *
 * Returns:
 * [totalApproveStake, minApprovalStake, testingEligible]
 */
export function useTestingEligibility(prId: bigint | undefined) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getTestingEligibility",
    args: prId !== undefined ? [prId] : undefined,
    query: {
      enabled: prId !== undefined,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read whether a PR is eligible for company testing.
 */
export function useIsEligibleForTesting(
  prId: bigint | undefined
) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "isEligibleForTesting",
    args: prId !== undefined ? [prId] : undefined,
    query: {
      enabled: prId !== undefined,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read detailed PR information.
 *
 * Returns:
 * - developer stake
 * - reviewer reward pool
 * - total reviewer stake
 * - total approve stake
 * - total reject stake
 * - reviewer count
 * - minimum approval stake
 * - testing eligibility
 */
export function usePRDetails(prId: bigint | undefined) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getPRDetails",
    args: prId !== undefined ? [prId] : undefined,
    query: {
      enabled: prId !== undefined,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read reviewer vote totals for a PR.
 *
 * Returns:
 * [totalApproveStake, totalRejectStake,
 *  totalReviewerStake, reviewerCount]
 */
export function usePRReviewerVotes(
  prId: bigint | undefined
) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getPRReviewerVotes",
    args: prId !== undefined ? [prId] : undefined,
    query: {
      enabled: prId !== undefined,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read PR status.
 *
 * Status enum:
 * 0 = NONE
 * 1 = OPEN
 * 2 = MERGED
 * 3 = APPROVED
 * 4 = REJECTED
 * 5 = SETTLED
 */
export function usePRStatus(prId: bigint | undefined) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getPRStatus",
    args: prId !== undefined ? [prId] : undefined,
    query: {
      enabled: prId !== undefined,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read merge and challenge information.
 *
 * Returns:
 * [repository, prNumber, prUrl, mergeCommit]
 */
export function usePRMergeInfo(
  prId: bigint | undefined
) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getPRMergeInfo",
    args: prId !== undefined ? [prId] : undefined,
    query: {
      enabled: prId !== undefined,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read a reviewer's review for a PR.
 *
 * reviewer must be a wallet address.
 *
 * Returns:
 * [reviewer, stake, approveVote, settled, exists]
 */
export function useReview(
  prId: bigint | undefined,
  reviewer?: `0x${string}`
) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getReview",
    args:
      prId !== undefined && reviewer
        ? [prId, reviewer]
        : undefined,
    query: {
      enabled:
        prId !== undefined &&
        !!reviewer,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read the number of reviewers who have staked on a PR.
 */
export function useReviewerCount(
  prId: bigint | undefined
) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getReviewerCount",
    args: prId !== undefined ? [prId] : undefined,
    query: {
      enabled: prId !== undefined,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read a reviewer address by index.
 */
export function useReviewerAt(
  prId: bigint | undefined,
  index: bigint | undefined
) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getReviewerAt",
    args:
      prId !== undefined && index !== undefined
        ? [prId, index]
        : undefined,
    query: {
      enabled:
        prId !== undefined &&
        index !== undefined,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read developer reputation.
 *
 * If no developer address is supplied, the connected
 * wallet address is used.
 */
export function useDeveloperReputation(
  developer?: `0x${string}`
) {
  const { address } = useAccount();

  const developerAddress =
    developer ?? address;

  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "reputation",
    args:
      developerAddress
        ? [developerAddress]
        : undefined,
    query: {
      enabled: !!developerAddress,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read SBT information by token ID.
 *
 * DevTrust V3 getSBTInfo() expects a token ID.
 */
export function useSBTInfo(
  tokenId?: bigint
) {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getSBTInfo",
    args:
      tokenId !== undefined
        ? [tokenId]
        : undefined,
    query: {
      enabled: tokenId !== undefined,
      refetchInterval: 5000,
    },
  });
}

/**
 * Read the token IDs owned by a developer.
 */
export function useDeveloperTokens(
  developer?: `0x${string}`
) {
  const { address } = useAccount();

  const developerAddress =
    developer ?? address;

  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getDeveloperTokens",
    args:
      developerAddress
        ? [developerAddress]
        : undefined,
    query: {
      enabled: !!developerAddress,
      refetchInterval: 5000,
    },
  });
}

/* ============================================================
   DEVTRUST V3 WRITE HOOKS
   ============================================================ */

/**
 * Register a GitHub pull request on DevTrust V3.
 *
 * The developer provides only:
 * - repository
 * - PR number
 * - PR URL
 * - developer stake
 *
 * msg.value:
 * - developer stake only
 *
 * Company configuration happens separately through
 * configurePR().
 */
export function useRegisterPR() {
  const {
    writeContract,
    data: hash,
    isPending,
    error,
  } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess,
  } = useWaitForTransactionReceipt({
    hash,
  });

  const registerPR = (
    repository: string,
    prNumber: bigint,
    prUrl: string,
    developerStakeEth: string
  ) => {
    const parsed =
      parseFloat(developerStakeEth);

    if (
      Number.isNaN(parsed) ||
      parsed <= 0
    ) {
      return;
    }

    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "registerPR",
      args: [
        repository,
        prNumber,
        prUrl,
      ],
      value: parseEther(
        developerStakeEth
      ),
    });
  };

  return {
    registerPR,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
    isLoading:
      isPending || isConfirming,
  };
}

/**
 * Configure a registered PR as the company/maintainer.
 *
 * The connected company wallet becomes the PR company.
 *
 * The company provides:
 * - minimum total APPROVE stake required
 *   for testing eligibility
 * - reviewer reward pool
 *
 * msg.value:
 * - reviewer reward pool only
 *
 * The developer does not provide or control
 * these values.
 */
export function useConfigurePR() {
  const {
    writeContract,
    data: hash,
    isPending,
    error,
  } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess,
  } = useWaitForTransactionReceipt({
    hash,
  });

  const configurePR = (
    prId: bigint,
    minApprovalStakeEth: string,
    reviewerRewardPoolEth: string
  ) => {
    const threshold =
      parseFloat(
        minApprovalStakeEth
      );

    const rewardPool =
      parseFloat(
        reviewerRewardPoolEth
      );

    if (
      Number.isNaN(threshold) ||
      threshold <= 0 ||
      Number.isNaN(rewardPool) ||
      rewardPool <= 0
    ) {
      return;
    }

    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "configurePR",
      args: [
        prId,
        parseEther(
          minApprovalStakeEth
        ),
      ],
      value: parseEther(
        reviewerRewardPoolEth
      ),
    });
  };

  return {
    configurePR,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
    isLoading:
      isPending || isConfirming,
  };
}

/**
 * Stake on a PR as a reviewer.
 *
 * approveVote:
 *   true  = approve contribution
 *   false = reject contribution
 *
 * The ETH amount is supplied as msg.value.
 *
 * Only APPROVE reviewer stake contributes toward
 * the company-defined testing eligibility threshold.
 *
 * Reject stake is recorded separately and does not
 * contribute toward testing eligibility.
 */
export function useStakeOnPR() {
  const {
    writeContract,
    data: hash,
    isPending,
    error,
  } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess,
  } = useWaitForTransactionReceipt({
    hash,
  });

  const stakeOnPR = (
    prId: bigint,
    approveVote: boolean,
    ethAmount: string
  ) => {
    const parsed =
      parseFloat(ethAmount);

    if (
      Number.isNaN(parsed) ||
      parsed <= 0
    ) {
      return;
    }

    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "stakeOnPR",
      args: [
        prId,
        approveVote,
      ],
      value: parseEther(
        ethAmount
      ),
    });
  };

  return {
    stakeOnPR,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
    isLoading:
      isPending || isConfirming,
  };
}

/**
 * Company approves a merged PR after the
 * challenge period has elapsed.
 */
export function useApprovePR() {
  const {
    writeContract,
    data: hash,
    isPending,
    error,
  } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess,
  } = useWaitForTransactionReceipt({
    hash,
  });

  const approvePR = (
    prId: bigint
  ) => {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "approvePR",
      args: [prId],
    });
  };

  return {
    approvePR,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
    isLoading:
      isPending || isConfirming,
  };
}

/**
 * Company rejects a merged PR after the
 * challenge period has elapsed.
 */
export function useRejectPR() {
  const {
    writeContract,
    data: hash,
    isPending,
    error,
  } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess,
  } = useWaitForTransactionReceipt({
    hash,
  });

  const rejectPR = (
    prId: bigint
  ) => {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "rejectPR",
      args: [prId],
    });
  };

  return {
    rejectPR,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
    isLoading:
      isPending || isConfirming,
  };
}

/**
 * Verify that a PR has been merged.
 *
 * This transaction is restricted by the smart contract
 * to the configured oracle wallet.
 *
 * The PR must already be testing-eligible.
 */
export function useVerifyPRMerged() {
  const {
    writeContract,
    data: hash,
    isPending,
    error,
  } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess,
  } = useWaitForTransactionReceipt({
    hash,
  });

  const verifyPRMerged = (
    prId: bigint,
    mergeCommit: string
  ) => {
    if (!mergeCommit.trim()) {
      return;
    }

    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "verifyPRMerged",
      args: [
        prId,
        mergeCommit,
      ],
    });
  };

  return {
    verifyPRMerged,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
    isLoading:
      isPending || isConfirming,
  };
}

/**
 * Settle an approved/rejected PR.
 *
 * Can be called by any account once the PR
 * has been approved or rejected.
 *
 * Settlement:
 * - returns developer stake
 * - returns correct reviewer stakes
 * - distributes reviewer reward pool
 * - slashes incorrect reviewer stakes
 * - updates developer reputation/SBT when approved
 */
export function useSettlePR() {
  const {
    writeContract,
    data: hash,
    isPending,
    error,
  } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess,
  } = useWaitForTransactionReceipt({
    hash,
  });

  const settlePR = (
    prId: bigint
  ) => {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "settlePR",
      args: [prId],
    });
  };

  return {
    settlePR,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
    isLoading:
      isPending || isConfirming,
  };
}

/* ============================================================
   DEVTRUST V3 CONTRACT INFORMATION
   ============================================================ */

/**
 * Read the contract owner.
 */
export function useContractOwner() {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "owner",
    query: {
      refetchInterval: 10000,
    },
  });
}

/**
 * Read the configured oracle wallet.
 */
export function useContractOracle() {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "oracle",
    query: {
      refetchInterval: 10000,
    },
  });
}

/**
 * Read the treasury wallet.
 */
export function useContractTreasury() {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "treasury",
    query: {
      refetchInterval: 10000,
    },
  });
}

/**
 * Read the challenge period in seconds.
 */
export function useChallengePeriod() {
  return useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "challengePeriod",
    query: {
      refetchInterval: 10000,
    },
  });
}

/* ============================================================
   LEGACY COMPATIBILITY HOOKS
   ============================================================

   These remain temporarily because older UI components,
   especially DashboardSection.tsx, still reference them.

   They do NOT represent the actual V3 reviewer workflow.

   The real V3 reviewer flow is:
       useReview()
       useStakeOnPR()
   ============================================================ */

/**
 * Legacy global-staking compatibility hook.
 *
 * V3 does not have a global reviewer registration/stake.
 * Reviewers stake separately on individual PRs.
 */
export function useIsStaked() {
  return {
    data: false,
    isLoading: false,
    isError: false,
    error: null,
  };
}

/**
 * Legacy global-stake amount compatibility hook.
 */
export function useStakeAmount() {
  return {
    data: 0n,
    formatted: "0",
    isLoading: false,
    isError: false,
    error: null,
  };
}

/**
 * Legacy record-count compatibility hook.
 */
export function useTotalRecords() {
  return {
    data: 0n,
    isLoading: false,
    isError: false,
    error: null,
  };
}

/**
 * Legacy trust-information compatibility hook.
 *
 * V3 does not expose the old getTrustInfo() getter.
 */
export function useTrustInfo() {
  return {
    data: undefined,
    isLoading: false,
    isError: false,
    error: null,
  };
}

/**
 * Legacy record getter compatibility hook.
 *
 * V3 does not use the old global record model.
 */
export function useRecord(
  _index: bigint | undefined
) {
  return {
    data: undefined,
    isLoading: false,
    isError: false,
    error: null,
  };
}

/**
 * Legacy global stake() compatibility hook.
 *
 * The actual V3 reviewer flow is stakeOnPR().
 */
export function useStake() {
  return {
    stake: () => {
      console.warn(
        "The legacy stake() function is not available in DevTrust V3. Use stakeOnPR() instead."
      );
    },
    hash: undefined,
    isPending: false,
    isConfirming: false,
    isSuccess: false,
    error: null,
    isLoading: false,
  };
}

/**
 * Legacy custom-stake compatibility hook.
 *
 * The actual V3 reviewer flow is stakeOnPR().
 */
export function useStakeCustomAmount() {
  return {
    stake: (
      _ethAmount: string
    ) => {
      console.warn(
        "The legacy stake() function is not available in DevTrust V3. Use stakeOnPR() instead."
      );
    },
    hash: undefined,
    isPending: false,
    isConfirming: false,
    isSuccess: false,
    error: null,
    isLoading: false,
  };
}