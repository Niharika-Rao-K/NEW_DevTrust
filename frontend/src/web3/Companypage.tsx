import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { formatEther } from "viem";
import {
  Building2,
  CheckCircle,
  AlertCircle,
  Loader2,
  Wallet,
  GitBranch,
  ExternalLink,
  Coins,
  Clock,
  Shield,
  X,
  Settings,
  Users,
  Target,
  Activity,
  Info,
} from "lucide-react";

import { useGitHubAuth } from "./GitHubAuth";
import { ConnectWalletButton } from "./ConnectWalletButton";

import {
  usePRBasic,
  usePRStaking,
  useTestingEligibility,
  usePRReviewerVotes,
  usePRStatus,
  useConfigurePR,
  useApprovePR,
  useRejectPR,
  useSettlePR,
} from "./hooks";

function formatAddress(address?: string) {
  if (!address) return "—";
  return `${address.slice(0, 8)}...${address.slice(-6)}`;
}

function formatEth(value?: bigint) {
  if (value === undefined) return "0";
  return formatEther(value);
}

function CompanyGate() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-6">
      <div className="glass-strong rounded-2xl border border-white/10 p-12 text-center max-w-md">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
          style={{
            background:
              "linear-gradient(135deg, rgba(0,240,255,0.2), rgba(139,92,246,0.2))",
          }}
        >
          <Building2 className="w-8 h-8 text-[#00f0ff]" />
        </div>

        <h3
          className="text-2xl font-bold mb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Company Portal
        </h3>

        <p className="text-gray-400 mb-8 leading-relaxed">
          Connect your company or maintainer wallet to configure reviewer
          incentives and review contributions that become eligible for
          company testing.
        </p>

        <ConnectWalletButton variant="inline" className="mx-auto" />

        <p className="text-xs text-gray-500 mt-4">
          DevTrust v3 · Sepolia testnet
        </p>
      </div>
    </div>
  );
}

function ConfigureContribution({
  prIdInput,
  setPrIdInput,
}: {
  prIdInput: string;
  setPrIdInput: (value: string) => void;
}) {  const { address } = useAccount();

  const [rewardPoolEth, setRewardPoolEth] = useState("0.002");
  const [minApprovalStakeEth, setMinApprovalStakeEth] = useState("0.003");

  const [localError, setLocalError] = useState("");

  const prId =
    prIdInput.trim() && /^\d+$/.test(prIdInput.trim())
      ? BigInt(prIdInput.trim())
      : 0n;

  const {
    data: prBasic,
    isLoading: isBasicLoading,
    error: basicError,
  } = usePRBasic(prId);

  const {
    configurePR,
    isLoading: isConfiguring,
    isSuccess,
    error: configureError,
  } = useConfigurePR(
    prId,
    minApprovalStakeEth,
    rewardPoolEth
  );

  const developer = prBasic?.[4] as string | undefined;
  const company = prBasic?.[5] as string | undefined;
  const repository = prBasic?.[1] as string | undefined;
  const prNumber = prBasic?.[2] as bigint | undefined;
  const prUrl = prBasic?.[3] as string | undefined;

  const isAlreadyConfigured =
    !!company && company !== "0x0000000000000000000000000000000000000000";

  const isDeveloper =
    !!address &&
    !!developer &&
    address.toLowerCase() === developer.toLowerCase();

  const rewardPoolValid =
    Number(rewardPoolEth) > 0;

  const thresholdValid =
    Number(minApprovalStakeEth) >= 0.001;

  const canConfigure =
    !!address &&
    prId > 0n &&
    !isBasicLoading &&
    !!prBasic &&
    !isAlreadyConfigured &&
    !isDeveloper &&
    rewardPoolValid &&
    thresholdValid &&
    !isConfiguring;

  useEffect(() => {
    if (isSuccess) {
      setLocalError("");
    }
  }, [isSuccess]);

  const handleConfigure = () => {
    setLocalError("");

    if (!address) {
      setLocalError("Connect the company wallet first.");
      return;
    }

    if (prId <= 0n) {
      setLocalError("Enter a valid PR ID.");
      return;
    }

    if (!prBasic) {
      setLocalError("This PR could not be found on-chain.");
      return;
    }

    if (isAlreadyConfigured) {
      setLocalError(
        "This PR has already been configured with a company."
      );
      return;
    }

    if (isDeveloper) {
      setLocalError(
        "The developer who registered the PR cannot configure it as the company."
      );
      return;
    }

    if (!rewardPoolValid) {
      setLocalError(
        "Reviewer reward pool must be greater than 0 ETH."
      );
      return;
    }

    if (!thresholdValid) {
      setLocalError(
        "Approval threshold must be at least 0.001 ETH."
      );
      return;
    }

    configurePR(prId, minApprovalStakeEth, rewardPoolEth);
  };

  return (
    <div
      className="glass-strong rounded-2xl border p-8"
      style={{ borderColor: "rgba(0,240,255,0.18)" }}
    >
      <div className="flex items-start gap-3 mb-6">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{
            background: "rgba(0,240,255,0.1)",
            border: "1px solid rgba(0,240,255,0.25)",
          }}
        >
          <Settings className="w-5 h-5 text-[#00f0ff]" />
        </div>

        <div>
          <h3
            className="font-bold text-white"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Configure Contribution
          </h3>

          <p className="text-xs text-gray-500 mt-1">
            Set the reviewer reward pool and the total approved-stake
            threshold for a registered contribution.
          </p>
        </div>
      </div>

      <div
        className="rounded-xl p-4 mb-5"
        style={{
          background: "rgba(139,92,246,0.06)",
          border: "1px solid rgba(139,92,246,0.18)",
        }}
      >
        <div className="flex items-center gap-3">
          <Wallet className="w-4 h-4 text-[#8b5cf6]" />

          <div className="min-w-0">
            <div className="text-[10px] text-gray-500 uppercase tracking-wider">
              Company / Maintainer Wallet
            </div>

            <div className="text-sm text-white font-mono mt-1">
              {formatAddress(address)}
            </div>
          </div>
        </div>

        <p className="text-[10px] text-gray-600 mt-2">
          This connected wallet becomes the company recorded on-chain.
          No wallet address needs to be entered manually.
        </p>
      </div>

      <div className="mb-4">
        <label className="text-xs text-gray-400 mb-2 block">
          Registered PR ID
        </label>

        <input
          type="number"
          min="1"
	  step="1"
          value={prIdInput}
          onChange={(e) => setPrIdInput(e.target.value)}
          placeholder="Example: 2"
          className="w-full px-4 py-3 rounded-xl text-sm text-white placeholder-white/30 focus:outline-none"
          style={{
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
          }}
        />

        <p className="text-[10px] text-gray-600 mt-1">
          Enter the on-chain DevTrust PR ID registered by the developer.
        </p>
      </div>

      {isBasicLoading && prId > 0n && (
        <div className="flex items-center gap-2 text-xs text-gray-500 py-4">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Reading contribution from Sepolia...
        </div>
      )}

      {prBasic && !isBasicLoading && (
        <div
          className="rounded-xl p-4 mb-5"
          style={{
            background: "rgba(255,255,255,0.025)",
            border: "1px solid rgba(255,255,255,0.07)",
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[10px] text-gray-500 uppercase tracking-wider">
                Contribution
              </div>

              <div className="text-sm font-bold text-white mt-1">
                {repository || "Unknown repository"}
              </div>

              {prNumber !== undefined && (
                <div className="text-xs text-[#00f0ff] mt-1">
                  PR #{prNumber.toString()}
                </div>
              )}

              {prUrl && (
                <a
                  href={prUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] text-gray-500 hover:text-[#00f0ff] mt-2"
                >
                  <ExternalLink className="w-3 h-3" />
                  View GitHub PR
                </a>
              )}
            </div>

            <span
              className="text-[9px] px-2 py-1 rounded-full font-bold flex-shrink-0"
              style={{
                color: isAlreadyConfigured
                  ? "#f59e0b"
                  : "#10b981",
                background: isAlreadyConfigured
                  ? "rgba(245,158,11,0.1)"
                  : "rgba(16,185,129,0.1)",
                border: isAlreadyConfigured
                  ? "1px solid rgba(245,158,11,0.25)"
                  : "1px solid rgba(16,185,129,0.25)",
              }}
            >
              {isAlreadyConfigured
                ? "ALREADY CONFIGURED"
                : "READY TO CONFIGURE"}
            </span>
          </div>

          <div className="mt-3 pt-3 border-t border-white/10 text-[10px] text-gray-600">
            Developer:{" "}
            <span className="text-gray-400 font-mono">
              {formatAddress(developer)}
            </span>
          </div>

          {isAlreadyConfigured && (
            <div className="mt-2 text-[10px] text-yellow-500">
              Company already recorded:
              {" "}
              <span className="font-mono">
                {formatAddress(company)}
              </span>
            </div>
          )}

          {isDeveloper && (
            <div className="mt-2 text-[10px] text-red-400">
              The connected wallet is the developer of this PR and cannot
              configure it as the company.
            </div>
          )}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-gray-400 mb-2 block">
            Reviewer Reward Pool (ETH)
          </label>

          <input
            type="number"
            min="0.0001"
            step="0.001"
            value={rewardPoolEth}
            onChange={(e) => setRewardPoolEth(e.target.value)}
            className="w-full px-4 py-3 rounded-xl text-sm text-white focus:outline-none"
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(139,92,246,0.3)",
            }}
          />

          <p className="text-[10px] text-gray-600 mt-1">
            ETH deposited by the company and distributed to correct
            reviewers during settlement.
          </p>
        </div>

        <div>
          <label className="text-xs text-gray-400 mb-2 block">
            Approval Stake Threshold (ETH)
          </label>

          <input
            type="number"
            min="0.001"
            step="0.001"
            value={minApprovalStakeEth}
            onChange={(e) =>
              setMinApprovalStakeEth(e.target.value)
            }
            className="w-full px-4 py-3 rounded-xl text-sm text-white focus:outline-none"
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(0,240,255,0.3)",
            }}
          />

          <p className="text-[10px] text-gray-600 mt-1">
            Total Approve-side reviewer stake required before testing
            eligibility is reached.
          </p>
        </div>
      </div>

      <div
        className="rounded-xl p-4 mt-5"
        style={{
          background: "rgba(255,255,255,0.025)",
          border: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />

          <div className="text-[10px] text-gray-500 leading-relaxed">
            <span className="text-gray-300 font-semibold">
              How the threshold works:
            </span>{" "}
            only reviewer stakes attached to an{" "}
            <span className="text-green-400">Approve</span> vote count
            toward this threshold. Reject-side stake remains visible as
            a negative signal but does not make the contribution eligible
            for testing.
          </div>
        </div>
      </div>

      {(localError || basicError || configureError) && (
        <div
          className="flex items-start gap-2 px-4 py-3 rounded-xl text-xs mt-5"
          style={{
            background: "rgba(239,68,68,0.08)",
            border: "1px solid rgba(239,68,68,0.25)",
          }}
        >
          <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />

          <span className="text-red-300 break-words">
            {localError ||
              (configureError as Error)?.message ||
              (basicError as Error)?.message ||
              "Unable to read the contribution."}
          </span>
        </div>
      )}

      {isSuccess && (
        <div
          className="flex items-start gap-2 px-4 py-3 rounded-xl text-xs mt-5"
          style={{
            background: "rgba(16,185,129,0.08)",
            border: "1px solid rgba(16,185,129,0.25)",
          }}
        >
          <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />

          <div className="text-green-300">
            Contribution configured successfully. The connected wallet
            is now recorded as the company, and the reviewer reward pool
            and approval threshold are locked into the PR configuration.
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={!canConfigure}
        onClick={handleConfigure}
        className="w-full mt-5 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        style={{
          background:
            "linear-gradient(135deg, #00f0ff, #8b5cf6)",
          color: "#0a0a0f",
        }}
      >
        {isConfiguring ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Configuring on-chain...
          </>
        ) : (
          <>
            <Settings className="w-4 h-4" />
            Configure Contribution
          </>
        )}
      </button>
    </div>
  );
}

function V3CompanyTestingInbox({
  prId,
}: {
  prId: bigint;
}) {

  const { address } = useAccount();

  const {
    approvePR,
    isLoading: isApproving,
    isSuccess: isApproveSuccess,
    error: approveError,
  } = useApprovePR();

  const {
    rejectPR,
    isLoading: isRejecting,
    isSuccess: isRejectSuccess,
    error: rejectError,
  } = useRejectPR();

  const {
    settlePR,
    hash: settleTxHash,
    isLoading: isSettling,
    isSuccess: isSettleSuccess,
    error: settleError,
  } = useSettlePR();

  const {
    data: prBasic,
    isLoading: isBasicLoading,
  } = usePRBasic(prId);

  const {
    data: prStaking,
    isLoading: isStakingLoading,
  } = usePRStaking(prId);

  const {
    data: eligibility,
    isLoading: isEligibilityLoading,
  } = useTestingEligibility(prId);

  const {
    data: reviewerVotes,
    isLoading: isVotesLoading,
  } = usePRReviewerVotes(prId);

  const {
    data: prStatus,
    isLoading: isStatusLoading,
  } = usePRStatus(prId);

  const repository = prBasic?.[1] as string | undefined;
  const prNumber = prBasic?.[2] as bigint | undefined;
  const prUrl = prBasic?.[3] as string | undefined;
  const developer = prBasic?.[4] as string | undefined;
  const company = prBasic?.[5] as string | undefined;

  const developerStake = prStaking?.[0] as bigint | undefined;
  const reviewerRewardPool = prStaking?.[1] as bigint | undefined;

  const totalReviewerStake =
    reviewerVotes?.[2] as bigint | undefined;

  const reviewerCount =
    reviewerVotes?.[3] as bigint | undefined;

  const totalApproveStake =
    reviewerVotes?.[0] as bigint | undefined;

  const totalRejectStake =
    reviewerVotes?.[1] as bigint | undefined;

  const reviewerThreshold =
    eligibility?.[1] as bigint | undefined;

  const testingEligible =
    eligibility?.[2] as boolean | undefined;

  const status =
  prStatus?.[0] as bigint | undefined;

const challengeDeadline =
  prStatus?.[3] as bigint | undefined;

const settled =
  prStatus?.[4] as boolean | undefined;

  const isLoading =
    isBasicLoading ||
    isStakingLoading ||
    isEligibilityLoading ||
    isVotesLoading ||
    isStatusLoading;

  const statusNumber =
    status !== undefined ? Number(status) : undefined;

  const statusLabel =
    statusNumber === 1
      ? "Open"
      : statusNumber === 2
        ? "Merged"
        : statusNumber === 3
          ? "Approved"
          : statusNumber === 4
            ? "Rejected"
            : statusNumber === 5
              ? "Settled"
              : "Loading";

  const isCompany =
    !!address &&
    !!company &&
    company !== "0x0000000000000000000000000000000000000000" &&
    address.toLowerCase() === company.toLowerCase();

  const now = Math.floor(Date.now() / 1000);

  const challengeExpired =
    challengeDeadline !== undefined &&
    challengeDeadline > 0n &&
    BigInt(now) >= challengeDeadline;

  const canDecide =
    isCompany &&
    statusNumber === 2 &&
    testingEligible === true &&
    challengeExpired;

  const canSettle =
    (statusNumber === 3 || statusNumber === 4) &&
    settled !== true &&
    !isSettling;

  const isDecisionPending =
    isApproving || isRejecting || isSettling;

  return (
    <div
      className="glass-strong rounded-2xl border p-8"
      style={{ borderColor: "rgba(139,92,246,0.25)" }}
    >
      <div className="flex items-start gap-3 mb-6">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{
            background: "rgba(139,92,246,0.1)",
            border: "1px solid rgba(139,92,246,0.3)",
          }}
        >
          <Activity className="w-5 h-5 text-[#8b5cf6]" />
        </div>

        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3
              className="font-bold text-white"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Company Testing Inbox
            </h3>

            <span
              className="text-[9px] px-2 py-1 rounded-full font-bold tracking-wider"
              style={{
                background: "rgba(0,240,255,0.1)",
                border: "1px solid rgba(0,240,255,0.25)",
                color: "#00f0ff",
              }}
            >
              V3 · LIVE
            </span>
          </div>

          <p className="text-xs text-gray-500 mt-1">
            Review contributions that have reached the company-defined
            approved-stake threshold.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-10 text-sm text-gray-500 gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          Reading DevTrust v3 from Sepolia...
        </div>
      ) : !prBasic ? (
        <div
          className="rounded-xl p-5 text-sm text-gray-500"
          style={{
            background: "rgba(255,255,255,0.025)",
            border: "1px solid rgba(255,255,255,0.07)",
          }}
        >
          PR #{prId.toString()} could not be read from the deployed
          DevTrust v3 contract.
        </div>
      ) : (
        <div>
          <div
            className="rounded-xl p-5 mb-4"
            style={{
              background: "rgba(255,255,255,0.025)",
              border: "1px solid rgba(255,255,255,0.07)",
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">
                  GitHub Pull Request
                </div>

                <div className="text-base font-bold text-white truncate">
                  {repository || "Unknown repository"}
                </div>

                {prNumber !== undefined && (
                  <div className="text-sm text-[#00f0ff] mt-1">
                    PR #{prNumber.toString()}
                  </div>
                )}

                {prUrl && (
                  <a
                    href={prUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-[#00f0ff] mt-2"
                  >
                    <ExternalLink className="w-3 h-3" />
                    View GitHub PR
                  </a>
                )}
              </div>

              <span
                className="flex-shrink-0 text-xs px-3 py-1.5 rounded-full font-semibold"
                style={{
                  color: testingEligible
                    ? "#10b981"
                    : "#9ca3af",
                  background: testingEligible
                    ? "rgba(16,185,129,0.1)"
                    : "rgba(255,255,255,0.04)",
                  border: testingEligible
                    ? "1px solid rgba(16,185,129,0.25)"
                    : "1px solid rgba(255,255,255,0.08)",
                }}
              >
                {testingEligible
                  ? "✓ Testing Eligible"
                  : "Waiting for Threshold"}
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            <div
              className="rounded-xl p-4"
              style={{
                background: "rgba(16,185,129,0.045)",
                border: "1px solid rgba(16,185,129,0.15)",
              }}
            >
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-green-400" />
                <div className="text-[10px] text-gray-500 uppercase tracking-wider">
                  Approve Stake
                </div>
              </div>

              <div className="text-lg font-bold text-white font-mono mt-1">
                {formatEth(totalApproveStake)} ETH
              </div>

              <div className="text-[10px] text-gray-600 mt-1">
                Counts toward eligibility
              </div>
            </div>

            <div
              className="rounded-xl p-4"
              style={{
                background: "rgba(239,68,68,0.04)",
                border: "1px solid rgba(239,68,68,0.14)",
              }}
            >
              <div className="flex items-center gap-2">
                <X className="w-3.5 h-3.5 text-red-400" />
                <div className="text-[10px] text-gray-500 uppercase tracking-wider">
                  Reject Stake
                </div>
              </div>

              <div className="text-lg font-bold text-white font-mono mt-1">
                {formatEth(totalRejectStake)} ETH
              </div>

              <div className="text-[10px] text-gray-600 mt-1">
                Negative reviewer signal
              </div>
            </div>

            <div
              className="rounded-xl p-4"
              style={{
                background: "rgba(255,255,255,0.025)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <div className="flex items-center gap-2">
                <Coins className="w-3.5 h-3.5 text-[#00f0ff]" />
                <div className="text-[10px] text-gray-500 uppercase tracking-wider">
                  Total Reviewer Stake
                </div>
              </div>

              <div className="text-lg font-bold text-white font-mono mt-1">
                {formatEth(totalReviewerStake)} ETH
              </div>

              <div className="text-[10px] text-gray-600 mt-1">
                Approve + Reject stake
              </div>
            </div>

            <div
              className="rounded-xl p-4"
              style={{
                background: "rgba(255,255,255,0.025)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              <div className="flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-[#8b5cf6]" />
                <div className="text-[10px] text-gray-500 uppercase tracking-wider">
                  Reviewers
                </div>
              </div>

              <div className="text-lg font-bold text-white font-mono mt-1">
                {reviewerCount?.toString() ?? "0"}
              </div>

              <div className="text-[10px] text-gray-600 mt-1">
                Participating reviewers
              </div>
            </div>
          </div>

          <div
            className="rounded-xl p-5 mb-5"
            style={{
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.07)",
            }}
          >
            <div className="flex items-center gap-2 mb-4">
              <Target className="w-4 h-4 text-[#00f0ff]" />

              <div className="text-sm font-semibold text-white">
                Company Testing Threshold
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <div className="text-[10px] text-gray-500">
                  Required Approve Stake
                </div>

                <div className="text-sm font-bold text-white font-mono mt-1">
                  {formatEth(reviewerThreshold)} ETH
                </div>
              </div>

              <div>
                <div className="text-[10px] text-gray-500">
                  Current Approve Stake
                </div>

                <div className="text-sm font-bold text-white font-mono mt-1">
                  {formatEth(totalApproveStake)} ETH
                </div>
              </div>

              <div>
                <div className="text-[10px] text-gray-500">
                  Eligibility
                </div>

                <div
                  className={`text-sm font-bold mt-1 ${
                    testingEligible
                      ? "text-green-400"
                      : "text-yellow-400"
                  }`}
                >
                  {testingEligible
                    ? "Eligible for Testing"
                    : "Below Threshold"}
                </div>
              </div>
            </div>
          </div>

          <div
            className="rounded-xl p-5 mb-5"
            style={{
              background: testingEligible
                ? "rgba(16,185,129,0.06)"
                : "rgba(251,191,36,0.05)",
              border: testingEligible
                ? "1px solid rgba(16,185,129,0.22)"
                : "1px solid rgba(251,191,36,0.18)",
            }}
          >
            <div className="flex items-start gap-3">
              {testingEligible ? (
                <CheckCircle className="w-5 h-5 text-green-400 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-yellow-400 mt-0.5" />
              )}

              <div>
                <div className="text-sm font-semibold text-white">
                  {testingEligible
                    ? "Contribution is eligible for company testing"
                    : "Contribution is not yet eligible for company testing"}
                </div>

                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  {testingEligible
                    ? "The total reviewer stake supporting an Approve vote has reached the company-defined threshold. The company can now prioritize and test the contribution off-chain."
                    : "Only Approve-side reviewer stake contributes to this threshold. Reject-side stake remains visible as a negative signal."}
                </p>
              </div>
            </div>
          </div>

          <div
            className="rounded-xl p-5"
            style={{
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.07)",
            }}
          >
            <div className="text-xs font-semibold text-white mb-4">
              DevTrust v3 Lifecycle
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-green-400">✓</span>
                <span className="text-gray-300">
                  Developer registers contribution
                </span>
              </div>

              <div className="flex items-center gap-3">
  <span
    className={
      testingEligible
        ? "text-green-400"
        : "text-gray-600"
    }
  >
    {testingEligible ? "→" : "○"}
  </span>

  <span className="text-gray-300">
    Company testing (off-chain)
  </span>
</div>
              
              <div className="flex items-center gap-3">
                <span
                  className={
                    statusNumber !== undefined &&
                    statusNumber >= 2
                      ? "text-green-400"
                      : "text-gray-600"
                  }
                >
                  {statusNumber !== undefined &&
                  statusNumber >= 2
                    ? "✓"
                    : "○"}
                </span>

                <span className="text-gray-300">
                  GitHub merge verified by oracle
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={
                    statusNumber !== undefined &&
                    statusNumber >= 2
                      ? "text-green-400"
                      : "text-gray-600"
                  }
                >
                  {statusNumber !== undefined &&
                  statusNumber >= 2
                    ? "✓"
                    : "○"}
                </span>

                <span className="text-gray-300">
                  Challenge period
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={
                    statusNumber !== undefined &&
                    statusNumber >= 3
                      ? "text-green-400"
                      : "text-gray-600"
                  }
                >
                  {statusNumber !== undefined &&
                  statusNumber >= 3
                    ? "✓"
                    : "○"}
                </span>

                <span className="text-gray-300">
                  Company approval / rejection
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={
                    statusNumber === 5
                      ? "text-green-400"
                      : "text-gray-600"
                  }
                >
                  {statusNumber === 5 ? "✓" : "○"}
                </span>

                <span className="text-gray-300">
                  Reviewer settlement
                </span>
              </div>
            </div>

{statusNumber === 2 && testingEligible !== true && (
  <div className="mt-5 pt-5 border-t border-white/10">
    <div className="flex items-start gap-3">
      <AlertCircle className="w-4 h-4 text-yellow-400 mt-0.5" />

      <div>
        <div className="text-sm font-semibold text-white">
          Company testing is not yet eligible
        </div>

        <div className="text-[10px] text-gray-500 mt-1 leading-relaxed">
          The contribution has been merged, but the total reviewer
          stake supporting Approve has not yet reached the
          company-defined threshold.
        </div>
      </div>
    </div>
  </div>
)}

            {statusNumber === 2 && testingEligible === true && (
              <div className="mt-5 pt-5 border-t border-white/10">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Company Decision
                    </div>

                    <div className="text-[10px] text-gray-500 mt-1">
                      {canDecide
                        ? "The challenge period has expired. The registered company can now make the final decision."
                        : challengeDeadline !== undefined &&
                            challengeDeadline > 0n
                          ? "Approval or rejection becomes available after the challenge period expires."
                          : "Waiting for the merge verification and challenge period."}
                    </div>
                  </div>

                  {challengeExpired && (
                    <span
                      className="text-[9px] px-2 py-1 rounded-full font-bold"
                      style={{
                        color: "#10b981",
                        background: "rgba(16,185,129,0.1)",
                        border:
                          "1px solid rgba(16,185,129,0.25)",
                      }}
                    >
                      CHALLENGE EXPIRED
                    </span>
                  )}
                </div>

                {!isCompany && (
                  <div className="text-xs text-yellow-400 mb-3">
                    Connect the registered company wallet to make the
                    final decision.
                  </div>
                )}

                {isCompany && !challengeExpired && (
                  <div className="text-xs text-gray-500 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5" />
                    The challenge period is still active.
                  </div>
                )}

                {canDecide && (
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={isDecisionPending}
                      onClick={() => approvePR(prId)}
                      className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{
                        background: "rgba(16,185,129,0.12)",
                        border:
                          "1px solid rgba(16,185,129,0.35)",
                        color: "#34d399",
                      }}
                    >
                      {isApproving ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Approving...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4" />
                          Approve Contribution
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isDecisionPending}
                      onClick={() => rejectPR(prId)}
                      className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{
                        background: "rgba(239,68,68,0.10)",
                        border:
                          "1px solid rgba(239,68,68,0.30)",
                        color: "#f87171",
                      }}
                    >
                      {isRejecting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Rejecting...
                        </>
                      ) : (
                        <>
                          <X className="w-4 h-4" />
                          Reject Contribution
                        </>
                      )}
                    </button>
                  </div>
                )}

                {(approveError || rejectError) && (
                  <div className="mt-3 text-xs text-red-400 break-words">
                    Transaction failed:{" "}
                    {(approveError || rejectError)?.message ||
                      "Unknown error"}
                  </div>
                )}

                {(isApproveSuccess || isRejectSuccess) && (
                  <div className="mt-3 text-xs text-green-400">
                    Company decision confirmed on-chain.
                  </div>
                )}
              </div>
            )}

{(statusNumber === 3 || statusNumber === 4) && settled !== true && (
  <div className="mt-5 pt-5 border-t border-white/10">
    <div className="flex items-center justify-between gap-3 mb-3">
      <div>
        <div className="text-sm font-semibold text-white">
          Settlement
        </div>

        <div className="text-[10px] text-gray-500 mt-1">
          Return the developer stake and settle reviewer
          rewards or penalties according to the final company
          decision.
        </div>
      </div>

      <span
        className="text-[9px] px-2 py-1 rounded-full font-bold"
        style={{
          color:
            statusNumber === 3
              ? "#a78bfa"
              : "#f87171",
          background:
            statusNumber === 3
              ? "rgba(139,92,246,0.1)"
              : "rgba(239,68,68,0.1)",
          border:
            statusNumber === 3
              ? "1px solid rgba(139,92,246,0.25)"
              : "1px solid rgba(239,68,68,0.25)",
        }}
      >
        {statusNumber === 3
          ? "APPROVED"
          : "REJECTED"}
      </span>
    </div>

    <button
      type="button"
      disabled={!canSettle}
      onClick={() => settlePR(prId)}
      className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      style={{
        background: "rgba(139,92,246,0.12)",
        border: "1px solid rgba(139,92,246,0.35)",
        color: "#c4b5fd",
      }}
    >
      {isSettling ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          Settling...
        </>
      ) : (
        <>
          <Coins className="w-4 h-4" />
          Settle Contribution
        </>
      )}
    </button>

            {settleError && (
              <div className="mt-3 text-xs text-red-400 break-words">
                Settlement failed:{" "}
                {settleError.message || "Unknown error"}
              </div>
            )}

            {isSettleSuccess && settleTxHash && (
              <div className="mt-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
                <div className="text-xs font-semibold text-emerald-400">
                  Settlement confirmed on Sepolia
                </div>

                <a
                  href={`https://sepolia.etherscan.io/tx/${settleTxHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-300 hover:text-emerald-200 underline"
                >
                  View settlement transaction
                </a>

                <div className="mt-1 text-[10px] text-gray-500 break-all">
                  {settleTxHash}
                </div>
              </div>
            )}

            {isSettleSuccess && (
              <div className="mt-3 text-xs text-green-400">
                Settlement confirmed on-chain. The developer stake
                was returned and reviewer outcomes were settled
                according to the company's final decision.
              </div>
            )}
          </div>
        )}

            {/* Contract state — always visible once the PR is loaded,
                not just while a settlement is pending */}
            <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap gap-x-6 gap-y-2 text-[10px] text-gray-500">
              <span>
                Contract status:{" "}
                <span className="text-gray-300">
                  {statusLabel}
                </span>
              </span>

              <span>
                Developer stake:{" "}
                <span className="text-gray-300">
                  {formatEth(developerStake)} ETH
                </span>
              </span>

              <span>
                Reviewer reward pool:{" "}
                <span className="text-gray-300">
                  {formatEth(reviewerRewardPool)} ETH
                </span>
              </span>
            </div>

            {challengeDeadline !== undefined &&
              challengeDeadline > 0n && (
                <div className="mt-3 text-[10px] text-gray-500">
                  Challenge deadline:{" "}
                  <span className="text-gray-300">
                    {new Date(
                      Number(challengeDeadline) * 1000
                    ).toLocaleString()}
                  </span>
                </div>
              )}

            {/* Wallet information */}
            <div className="mt-3 text-[10px] text-gray-600">
              Connected wallet:{" "}
              <span className="font-mono">
                {formatAddress(address)}
              </span>

              {" · "}

              Company wallet:{" "}
              <span className="font-mono">
                {formatAddress(company)}
              </span>

              {isCompany && (
                <span className="text-green-500 ml-2">
                  ✓ Registered company wallet
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CompanyPage() {
  const { address, isConnected } = useAccount();
  const { user: githubUser } = useGitHubAuth();

  const [prIdInput, setPrIdInput] = useState("2");

  const prId =
    prIdInput.trim() && /^\d+$/.test(prIdInput.trim())
      ? BigInt(prIdInput.trim())
      : 0n;

  if (!isConnected || !address) {    return <CompanyGate />;
  }

  return (
    <div className="relative z-10 py-12 px-6 max-w-6xl mx-auto space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 glass px-4 py-2 rounded-full mb-4">
          <Building2 className="w-4 h-4 text-[#00f0ff]" />

          <span
            className="text-sm"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Company Portal
          </span>
        </div>

        <h1
          className="text-4xl font-bold mb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {githubUser ? (
            <>
              Welcome,{" "}
              <span className="gradient-text">
                @{githubUser.login}
              </span>
            </>
          ) : (
            <span className="gradient-text">
              Company Testing Portal
            </span>
          )}
        </h1>

        <p className="text-gray-400 max-w-3xl leading-relaxed">
          Configure reviewer incentives for registered GitHub
          contributions, monitor reviewer-backed signals, and make the
          final company decision after merge verification and the
          challenge period.
        </p>
      </div>

      <div
        className="rounded-2xl p-6 border"
        style={{
          background: "rgba(0,240,255,0.03)",
          borderColor: "rgba(0,240,255,0.15)",
        }}
      >
        <div className="flex items-center gap-2 mb-5">
          <Shield className="w-4 h-4 text-[#00f0ff]" />

          <h3
            className="text-sm font-bold text-white"
            style={{ fontFamily: "var(--font-display)" }}
          >
            How DevTrust v3 Works
          </h3>

          <span
            className="text-[9px] px-2 py-1 rounded-full font-bold tracking-wider"
            style={{
              background: "rgba(0,240,255,0.1)",
              border: "1px solid rgba(0,240,255,0.25)",
              color: "#00f0ff",
            }}
          >
            LIVE ON SEPOLIA
          </span>
        </div>

        <div className="grid md:grid-cols-5 gap-5">
          {[
            {
              step: "1",
              icon: GitBranch,
              label: "Developer Registers",
              desc: "A developer registers a GitHub pull request and deposits the required developer stake.",
            },
            {
              step: "2",
              icon: Settings,
              label: "Company Configures",
              desc: "The connected company wallet sets the reviewer reward pool and approved-stake threshold.",
            },
            {
              step: "3",
              icon: Shield,
              label: "Reviewers Stake",
              desc: "Independent reviewers stake ETH behind Approve or Reject votes.",
            },
            {
              step: "4",
              icon: CheckCircle,
              label: "Testing Eligibility",
              desc: "Only Approve-side reviewer stake counts toward the company-defined testing threshold.",
            },
            {
              step: "5",
              icon: Activity,
              label: "Final Decision",
              desc: "After merge verification and the challenge period, the company approves or rejects and settlement distributes outcomes.",
            },
          ].map((s) => {
            const Icon = s.icon;

            return (
              <div
                key={s.step}
                className="flex gap-3 items-start"
              >
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
                  style={{
                    background: "rgba(0,240,255,0.12)",
                    border: "1px solid rgba(0,240,255,0.3)",
                    color: "#00f0ff",
                  }}
                >
                  {s.step}
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white mb-1">
                    <Icon className="w-3.5 h-3.5 text-[#00f0ff]" />
                    {s.label}
                  </div>

                  <div className="text-[11px] text-gray-500 leading-relaxed">
                    {s.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ConfigureContribution
  prIdInput={prIdInput}
  setPrIdInput={setPrIdInput}
/>

      <V3CompanyTestingInbox  prId={prId} />

      <div
        className="glass rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3"
        style={{
          border: "1px solid rgba(139,92,246,0.2)",
        }}
      >
        <div className="flex items-center gap-3">
          <Wallet className="w-4 h-4 text-[#8b5cf6]" />

          <div>
            <div className="text-xs text-gray-500">
              Connected Company / Maintainer Wallet
            </div>

            <div className="text-sm text-white font-mono">
              {formatAddress(address)}
            </div>
          </div>
        </div>

        <div className="text-[10px] text-gray-600">
          Sepolia testnet · DevTrust v3
        </div>
      </div>
    </div>
  );
}

export default CompanyPage;
