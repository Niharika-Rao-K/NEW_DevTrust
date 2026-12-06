// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * DevTrust v3
 *
 * Decentralized Peer-Staking / Proof-of-Skill MVP
 *
 * V3 workflow:
 *
 * 1. Developer registers a GitHub pull request and pays ONLY
 *    the developer stake.
 *
 * 2. Company / maintainer configures the PR by:
 *      - becoming the company wallet for that PR
 *      - funding the reviewer reward pool
 *      - defining the minimum TOTAL APPROVE STAKE required
 *        before the PR becomes eligible for company testing.
 *
 * 3. Reviewers independently stake ETH and vote:
 *      true  = Approve
 *      false = Reject
 *
 * 4. ONLY APPROVE stakes count toward the company-defined
 *    approval threshold.
 *
 * 5. Once total approve stake reaches the threshold:
 *      testingEligible = true
 *
 *    This does NOT automatically approve the PR.
 *    It only means the contribution has enough reviewer-backed
 *    approval stake to be considered by the company.
 *
 * 6. The GitHub oracle verifies that the PR was merged.
 *
 * 7. The challenge period begins after the GitHub merge
 *    is verified.
 *
 * 8. After the challenge period, the company / maintainer
 *    makes the final approval or rejection decision.
 *
 * 9. Settlement:
 *
 *    Company APPROVES:
 *      - Approve reviewers: stake returned + reward
 *      - Reject reviewers: stake slashed
 *      - Developer: stake returned
 *      - Developer reputation increased
 *      - Proof-of-Skill SBT minted
 *
 *    Company REJECTS:
 *      - Reject reviewers: stake returned + reward
 *      - Approve reviewers: stake slashed
 *      - Developer: stake returned
 *      - No reputation increase
 *      - No SBT
 *
 * Existing legacy record, generic stake, reward, slash and
 * SBT functionality is preserved.
 */
contract DevTrust {

    // ============================================================
    //                         ADMIN
    // ============================================================

    string public trustName;
    uint256 public creationTime;

    address public owner;
    address public oracle;
    address public treasury;

    modifier onlyOwner() {
        require(
            msg.sender == owner,
            "Not owner"
        );
        _;
    }

    modifier onlyOracle() {
        require(
            msg.sender == oracle,
            "Not oracle"
        );
        _;
    }

    modifier onlyOwnerOrOracle() {
        require(
            msg.sender == owner ||
            msg.sender == oracle,
            "Not authorized"
        );
        _;
    }


    // ============================================================
    //                         EVENTS
    // ============================================================

    event OracleUpdated(
        address indexed newOracle
    );

    event TreasuryUpdated(
        address indexed newTreasury
    );

    event RecordAdded(
        address indexed user,
        string data,
        uint256 timestamp
    );

    event Staked(
        address indexed user,
        uint256 amount
    );

    event DeveloperStakeDeposited(
        uint256 indexed prId,
        address indexed developer,
        uint256 amount
    );

    event ReviewerStaked(
        uint256 indexed prId,
        address indexed reviewer,
        uint256 amount,
        bool approveVote
    );

    event PRRegistered(
        uint256 indexed prId,
        string repository,
        uint256 prNumber,
        address indexed developer,
        uint256 developerStake
    );

    /**
     * Emitted when the company configures a PR.
     */
    event PRConfigured(
        uint256 indexed prId,
        address indexed company,
        uint256 reviewerRewardPool,
        uint256 minApprovalStake
    );

    /**
     * Emitted once when total APPROVE stake first reaches
     * the company-defined approval threshold.
     */
    event ApprovalStakeThresholdReached(
        uint256 indexed prId,
        uint256 totalApproveStake,
        uint256 minApprovalStake
    );

    event PRMergeVerified(
        uint256 indexed prId,
        string mergeCommit,
        uint256 timestamp,
        uint256 challengeDeadline
    );

    event PRApproved(
        uint256 indexed prId,
        address indexed company
    );

    event PRRejected(
        uint256 indexed prId,
        address indexed company
    );

    event ReviewerRewarded(
        uint256 indexed prId,
        address indexed reviewer,
        uint256 stakeReturned,
        uint256 reward
    );

    event ReviewerSlashed(
        uint256 indexed prId,
        address indexed reviewer,
        uint256 amount
    );

    event DeveloperStakeReturned(
        uint256 indexed prId,
        address indexed developer,
        uint256 amount
    );

    event DeveloperReputationUpdated(
        address indexed developer,
        uint256 newReputation
    );

    event SkillSBTMinted(
        uint256 indexed tokenId,
        address indexed developer,
        uint256 indexed prId
    );

    event PRSettled(
        uint256 indexed prId,
        bool approved,
        uint256 reviewerCount,
        uint256 totalReviewerStake
    );

    event Slashed(
        address indexed developer,
        uint256 amount
    );

    event Rewarded(
        address indexed developer,
        uint256 amount
    );

    event Transfer(
        address indexed from,
        address indexed to,
        uint256 indexed tokenId
    );


    // ============================================================
    //                    CONSTRUCTOR
    // ============================================================

    /**
     * The challenge period is supplied during deployment.
     *
     * Examples:
     *
     *   86400 = 24 hours
     *   120   = 2 minutes
     */
    constructor(
        string memory _trustName,
        uint256 _challengePeriod
    ) {
        require(
            _challengePeriod > 0,
            "Challenge period required"
        );

        require(
            _challengePeriod <= 30 days,
            "Period too long"
        );

        trustName = _trustName;
        creationTime = block.timestamp;

        owner = msg.sender;
        oracle = msg.sender;
        treasury = msg.sender;

        challengePeriod = _challengePeriod;
    }


    // ============================================================
    //                    LEGACY RECORD SYSTEM
    // ============================================================

    struct TrustRecord {
        address user;
        string data;
        uint256 timestamp;
    }

    TrustRecord[] public records;

    function addRecord(
        address _user,
        string calldata _data
    )
        external
        onlyOwnerOrOracle
    {
        require(
            _user != address(0),
            "Invalid user"
        );

        records.push(
            TrustRecord({
                user: _user,
                data: _data,
                timestamp: block.timestamp
            })
        );

        emit RecordAdded(
            _user,
            _data,
            block.timestamp
        );
    }

    function getRecord(
        uint256 index
    )
        external
        view
        returns (
            address user,
            string memory data,
            uint256 timestamp
        )
    {
        require(
            index < records.length,
            "Invalid index"
        );

        TrustRecord storage record =
            records[index];

        return (
            record.user,
            record.data,
            record.timestamp
        );
    }

    function getTotalRecords()
        external
        view
        returns (uint256)
    {
        return records.length;
    }

    function getTrustInfo()
        external
        view
        returns (
            string memory,
            uint256
        )
    {
        return (
            trustName,
            creationTime
        );
    }


    // ============================================================
    //                  GENERIC PLATFORM STAKE
    // ============================================================

    mapping(address => uint256)
        public stakes;

    uint256 public constant MIN_PLATFORM_STAKE =
        0.001 ether;

    function stake()
        external
        payable
    {
        require(
            msg.value >= MIN_PLATFORM_STAKE,
            "Minimum stake is 0.001 ETH"
        );

        stakes[msg.sender] += msg.value;

        emit Staked(
            msg.sender,
            msg.value
        );
    }

    function isStaked(
        address user
    )
        external
        view
        returns (bool)
    {
        return stakes[user] > 0;
    }


    // ============================================================
    //                       PR SYSTEM
    // ============================================================

    enum PRStatus {
        NONE,
        OPEN,
        MERGED,
        APPROVED,
        REJECTED,
        SETTLED
    }

    struct PullRequest {

        uint256 id;

        string repository;

        uint256 prNumber;

        string prUrl;

        address developer;

        /**
         * ETH deposited by the developer.
         *
         * This is now ONLY the developer stake.
         */
        uint256 developerStake;

        /**
         * ETH deposited by the company / maintainer
         * specifically for rewarding correct reviewers.
         */
        uint256 reviewerRewardPool;

        /**
         * Total stake deposited by all reviewers.
         */
        uint256 totalReviewerStake;

        /**
         * Total stake from reviewers who voted APPROVE.
         *
         * This is the amount used for the company's
         * approval threshold.
         */
        uint256 totalApproveStake;

        /**
         * Total stake from reviewers who voted REJECT.
         *
         * This is informational and does NOT contribute
         * to testing eligibility.
         */
        uint256 totalRejectStake;

        uint256 reviewerCount;

        /**
         * Minimum TOTAL APPROVE stake required before
         * the PR becomes eligible for company testing.
         */
        uint256 minApprovalStake;

        /**
         * True once totalApproveStake >= minApprovalStake.
         */
        bool testingEligible;

        PRStatus status;

        /**
         * Company / maintainer wallet configured by
         * the company itself.
         */
        address company;

        uint256 createdAt;

        uint256 mergedAt;

        uint256 challengeDeadline;

        string mergeCommit;

        bool settled;
    }

    uint256 public nextPRId = 1;

    mapping(uint256 => PullRequest)
        public pullRequests;


    // ============================================================
    //                       REVIEW SYSTEM
    // ============================================================

    struct Review {

        address reviewer;

        uint256 stake;

        /**
         * true  = Approve
         * false = Reject
         */
        bool approveVote;

        bool settled;

        bool exists;
    }

    mapping(
        uint256 => mapping(address => Review)
    )
        public reviews;

    mapping(uint256 => address[])
        private reviewerList;


    // ============================================================
    //                     CONFIGURATION
    // ============================================================

    /**
     * Minimum amount any ONE reviewer must stake.
     *
     * This is different from minApprovalStake.
     */
    uint256 public constant MIN_REVIEWER_STAKE =
        0.001 ether;

    /**
     * Minimum amount the developer must stake.
     */
    uint256 public constant MIN_DEVELOPER_STAKE =
        0.001 ether;

    /**
     * Configured during deployment.
     *
     * Examples:
     *   86400 = 24 hours
     *   120   = 2 minutes
     */
    uint256 public challengePeriod;

    uint256 public constant MAX_REVIEWERS =
        50;


    // ============================================================
    //                     REPUTATION
    // ============================================================

    mapping(address => uint256)
        public reputation;

    uint256 public constant REPUTATION_PER_SUCCESS =
        100;


    // ============================================================
    //                  SOULBOUND TOKEN SYSTEM
    // ============================================================

    string public constant SBT_NAME =
        "DevTrust Proof of Skill";

    string public constant SBT_SYMBOL =
        "DTS";

    uint256 public nextTokenId = 1;

    mapping(uint256 => address)
        private sbtOwner;

    mapping(address => uint256)
        private sbtBalance;

    mapping(uint256 => uint256)
        public tokenPR;

    mapping(uint256 => address)
        public tokenDeveloper;

    mapping(address => uint256[])
        private developerTokens;


    // ============================================================
    //                REGISTER A PULL REQUEST
    // ============================================================

    /**
     * Developer registers a GitHub PR.
     *
     * IMPORTANT:
     *
     * The developer pays ONLY the developer stake.
     *
     * The developer does NOT:
     *   - choose the company wallet
     *   - fund the reviewer reward pool
     *   - choose the approval threshold
     *
     * Those values are configured later by the company /
     * maintainer through configurePR().
     */
    function registerPR(
        string calldata repository,
        uint256 prNumber,
        string calldata prUrl
    )
        external
        payable
        returns (uint256)
    {
        require(
            bytes(repository).length > 0,
            "Repository required"
        );

        require(
            bytes(prUrl).length > 0,
            "PR URL required"
        );

        require(
            prNumber > 0,
            "Invalid PR number"
        );

        require(
            msg.value >= MIN_DEVELOPER_STAKE,
            "Developer stake too small"
        );

        uint256 prId =
            nextPRId++;

        pullRequests[prId] = PullRequest({
            id: prId,
            repository: repository,
            prNumber: prNumber,
            prUrl: prUrl,
            developer: msg.sender,
            developerStake: msg.value,
            reviewerRewardPool: 0,
            totalReviewerStake: 0,
            totalApproveStake: 0,
            totalRejectStake: 0,
            reviewerCount: 0,
            minApprovalStake: 0,
            testingEligible: false,
            status: PRStatus.OPEN,
            company: address(0),
            createdAt: block.timestamp,
            mergedAt: 0,
            challengeDeadline: 0,
            mergeCommit: "",
            settled: false
        });

        emit PRRegistered(
            prId,
            repository,
            prNumber,
            msg.sender,
            msg.value
        );

        emit DeveloperStakeDeposited(
            prId,
            msg.sender,
            msg.value
        );

        return prId;
    }


    // ============================================================
    //                 COMPANY PR CONFIGURATION
    // ============================================================

    /**
     * Company / maintainer configures an open PR.
     *
     * msg.sender becomes the company wallet for that PR.
     *
     * The company supplies:
     *
     * 1. reviewerRewardPool
     *      ETH reserved for rewarding reviewers whose vote
     *      matches the company's final decision.
     *
     * 2. minApprovalStake
     *      Total APPROVE stake required before the PR becomes
     *      eligible for company testing.
     *
     * The ETH sent with this transaction must equal the
     * reviewer reward pool exactly.
     */
    function configurePR(
        uint256 prId,
        uint256 minApprovalStake
    )
        external
        payable
    {
        PullRequest storage pr =
            pullRequests[prId];

        require(
            pr.id != 0,
            "PR does not exist"
        );

        require(
            pr.status == PRStatus.OPEN,
            "PR not open"
        );

        require(
            pr.company == address(0),
            "PR already configured"
        );

        require(
            msg.sender != pr.developer,
            "Developer cannot be company"
        );

        require(
            minApprovalStake >= MIN_REVIEWER_STAKE,
            "Approval threshold too small"
        );

        require(
            msg.value > 0,
            "Reward pool required"
        );

        pr.company = msg.sender;

        pr.reviewerRewardPool = msg.value;

        pr.minApprovalStake =
            minApprovalStake;

        emit PRConfigured(
            prId,
            msg.sender,
            msg.value,
            minApprovalStake
        );
    }


    // ============================================================
    //                  REVIEWER STAKING
    // ============================================================

    /**
     * Reviewer stakes ETH and votes on the PR.
     *
     * true  = APPROVE
     * false = REJECT
     *
     * ONLY APPROVE STAKES contribute toward the company's
     * minimum approval stake threshold.
     *
     * REJECT stakes are still recorded and displayed as a
     * negative reviewer signal.
     */
    function stakeOnPR(
        uint256 prId,
        bool approveVote
    )
        external
        payable
    {
        PullRequest storage pr =
            pullRequests[prId];

        require(
            pr.id != 0,
            "PR does not exist"
        );

        require(
            pr.status == PRStatus.OPEN,
            "PR not open for review"
        );

        require(
            pr.company != address(0),
            "PR not configured"
        );

        require(
            msg.sender != pr.developer,
            "Developer cannot review own PR"
        );

        require(
            msg.sender != pr.company,
            "Company cannot review own PR"
        );

        require(
            msg.value >= MIN_REVIEWER_STAKE,
            "Reviewer stake too small"
        );

        require(
            pr.reviewerCount < MAX_REVIEWERS,
            "Reviewer limit reached"
        );

        require(
            !reviews[prId][msg.sender].exists,
            "Already reviewed"
        );

        reviews[prId][msg.sender] = Review({
            reviewer: msg.sender,
            stake: msg.value,
            approveVote: approveVote,
            settled: false,
            exists: true
        });

        reviewerList[prId].push(
            msg.sender
        );

        pr.reviewerCount += 1;

        pr.totalReviewerStake +=
            msg.value;

        if (approveVote) {

            pr.totalApproveStake +=
                msg.value;

        } else {

            pr.totalRejectStake +=
                msg.value;
        }

        emit ReviewerStaked(
            prId,
            msg.sender,
            msg.value,
            approveVote
        );

        /**
         * IMPORTANT:
         *
         * Only total APPROVE stake is compared with
         * minApprovalStake.
         */
        if (
            !pr.testingEligible &&
            pr.totalApproveStake >=
                pr.minApprovalStake
        ) {
            pr.testingEligible = true;

            emit ApprovalStakeThresholdReached(
                prId,
                pr.totalApproveStake,
                pr.minApprovalStake
            );
        }
    }


    // ============================================================
    //                  REVIEWER INFORMATION
    // ============================================================

    function getReview(
        uint256 prId,
        address reviewer
    )
        external
        view
        returns (
            address,
            uint256,
            bool,
            bool,
            bool
        )
    {
        Review storage review =
            reviews[prId][reviewer];

        return (
            review.reviewer,
            review.stake,
            review.approveVote,
            review.settled,
            review.exists
        );
    }

    function getReviewerCount(
        uint256 prId
    )
        external
        view
        returns (uint256)
    {
        return reviewerList[prId].length;
    }

    function getReviewerAt(
        uint256 prId,
        uint256 index
    )
        external
        view
        returns (address)
    {
        require(
            index < reviewerList[prId].length,
            "Invalid reviewer index"
        );

        return reviewerList[prId][index];
    }


    // ============================================================
    //              GITHUB ORACLE: MERGE VERIFICATION
    // ============================================================

    /**
     * Backend/oracle confirms that GitHub merged the PR.
     *
     * The PR must already have reached the company's
     * APPROVE STAKE threshold.
     *
     * The oracle only verifies the GitHub merge fact.
     * It does NOT approve or reject the contribution.
     */
    function verifyPRMerged(
        uint256 prId,
        string calldata mergeCommit
    )
        external
        onlyOracle
    {
        PullRequest storage pr =
            pullRequests[prId];

        require(
            pr.id != 0,
            "PR does not exist"
        );

        require(
            pr.status == PRStatus.OPEN,
            "Invalid PR status"
        );

        require(
            pr.company != address(0),
            "PR not configured"
        );

        require(
            pr.testingEligible,
            "Approval threshold not reached"
        );

        require(
            pr.totalApproveStake >=
                pr.minApprovalStake,
            "Approval stake below threshold"
        );

        require(
            bytes(mergeCommit).length > 0,
            "Merge commit required"
        );

        pr.status =
            PRStatus.MERGED;

        pr.mergedAt =
            block.timestamp;

        /**
         * Challenge period starts only after the GitHub
         * merge has been verified.
         */
        pr.challengeDeadline =
            block.timestamp +
            challengePeriod;

        pr.mergeCommit =
            mergeCommit;

        emit PRMergeVerified(
            prId,
            mergeCommit,
            block.timestamp,
            pr.challengeDeadline
        );
    }


    // ============================================================
    //                 COMPANY FINAL DECISION
    // ============================================================

    /**
     * Company approves a merged PR.
     *
     * The company has independently evaluated/tested the
     * contribution after it became eligible.
     */
    function approvePR(
        uint256 prId
    )
        external
    {
        PullRequest storage pr =
            pullRequests[prId];

        require(
            pr.id != 0,
            "PR does not exist"
        );

        require(
            msg.sender == pr.company,
            "Only company can approve"
        );

        require(
            pr.status == PRStatus.MERGED,
            "PR not ready"
        );

        require(
            pr.testingEligible,
            "PR not testing eligible"
        );

        require(
            pr.totalApproveStake >=
                pr.minApprovalStake,
            "Approval threshold not reached"
        );

        require(
            block.timestamp >=
                pr.challengeDeadline,
            "Challenge period active"
        );

        pr.status =
            PRStatus.APPROVED;

        emit PRApproved(
            prId,
            msg.sender
        );
    }


    /**
     * Company rejects a merged PR.
     */
    function rejectPR(
        uint256 prId
    )
        external
    {
        PullRequest storage pr =
            pullRequests[prId];

        require(
            pr.id != 0,
            "PR does not exist"
        );

        require(
            msg.sender == pr.company,
            "Only company can reject"
        );

        require(
            pr.status == PRStatus.MERGED,
            "PR not ready"
        );

        require(
            pr.testingEligible,
            "PR not testing eligible"
        );

        require(
            pr.totalApproveStake >=
                pr.minApprovalStake,
            "Approval threshold not reached"
        );

        require(
            block.timestamp >=
                pr.challengeDeadline,
            "Challenge period active"
        );

        pr.status =
            PRStatus.REJECTED;

        emit PRRejected(
            prId,
            msg.sender
        );
    }


    // ============================================================
    //                         SETTLEMENT
    // ============================================================

    /**
     * Settles a finalized PR.
     *
     * Correct reviewers:
     *      stake returned + equal share of reward pool
     *
     * Incorrect reviewers:
     *      stake transferred to treasury
     *
     * Developer:
     *      stake returned in both outcomes.
     *
     * Approved:
     *      reputation + SBT
     *
     * Rejected:
     *      no reputation + no SBT
     */
    function settlePR(
        uint256 prId
    )
        external
    {
        PullRequest storage pr =
            pullRequests[prId];

        require(
            pr.id != 0,
            "PR does not exist"
        );

        require(
            pr.status == PRStatus.APPROVED ||
            pr.status == PRStatus.REJECTED,
            "PR not finalized"
        );

        require(
            !pr.settled,
            "Already settled"
        );

        bool approved =
            pr.status == PRStatus.APPROVED;

        uint256 reviewerCount =
            reviewerList[prId].length;

        uint256 totalReviewerStake =
            pr.totalReviewerStake;

        /**
         * Mark settled BEFORE making external calls.
         */
        pr.settled = true;

        _returnDeveloperStake(
            prId
        );

        /**
         * Reviewers whose vote matches the company's
         * final decision are considered correct.
         */
        uint256 correctReviewerCount =
            _countCorrectReviewers(
                prId,
                approved
            );

        uint256 rewardPerReviewer = 0;

        if (
            correctReviewerCount > 0 &&
            pr.reviewerRewardPool > 0
        ) {
            rewardPerReviewer =
                pr.reviewerRewardPool /
                correctReviewerCount;
        }

        uint256 distributedReward =
            _settleReviewers(
                prId,
                approved,
                rewardPerReviewer
            );

        /**
         * Any integer-division remainder that could not be
         * distributed is returned to the company.
         */
        uint256 remainingRewardPool =
            pr.reviewerRewardPool -
            distributedReward;

        pr.reviewerRewardPool = 0;

        if (remainingRewardPool > 0) {

            _returnRewardPoolToCompany(
                pr.company,
                remainingRewardPool
            );
        }

        /**
         * Developer success only happens when the COMPANY
         * approves the contribution.
         */
        if (approved) {

            address developer =
                pr.developer;

            reputation[developer] +=
                REPUTATION_PER_SUCCESS;

            emit DeveloperReputationUpdated(
                developer,
                reputation[developer]
            );

            _mintSkillSBT(
                developer,
                prId
            );
        }

        pr.status =
            PRStatus.SETTLED;

        emit PRSettled(
            prId,
            approved,
            reviewerCount,
            totalReviewerStake
        );
    }


    // ============================================================
    //                COUNT CORRECT REVIEWERS
    // ============================================================

    /**
     * Counts reviewers whose vote matches the company's
     * final decision.
     */
    function _countCorrectReviewers(
        uint256 prId,
        bool companyApproved
    )
        internal
        view
        returns (uint256 count)
    {
        address[] storage reviewers =
            reviewerList[prId];

        for (
            uint256 i = 0;
            i < reviewers.length;
            i++
        ) {
            Review storage review =
                reviews[prId][reviewers[i]];

            if (
                review.approveVote ==
                companyApproved
            ) {
                count++;
            }
        }
    }


    // ============================================================
    //                 SETTLE ALL REVIEWERS
    // ============================================================

    /**
     * Returns the amount of reviewer reward actually
     * distributed.
     */
    function _settleReviewers(
        uint256 prId,
        bool companyApproved,
        uint256 rewardPerReviewer
    )
        internal
        returns (uint256 distributedReward)
    {
        address[] storage reviewers =
            reviewerList[prId];

        for (
            uint256 i = 0;
            i < reviewers.length;
            i++
        ) {
            address reviewer =
                reviewers[i];

            Review storage review =
                reviews[prId][reviewer];

            if (review.settled) {
                continue;
            }

            review.settled = true;

            /**
             * Reviewer is correct when their vote matches
             * the company's final decision.
             */
            if (
                review.approveVote ==
                companyApproved
            ) {

                uint256 reward =
                    rewardPerReviewer;

                _returnReviewerStakeAndReward(
                    prId,
                    reviewer,
                    review,
                    reward
                );

                distributedReward +=
                    reward;

            } else {

                _slashReviewer(
                    prId,
                    reviewer,
                    review
                );
            }
        }
    }


    // ============================================================
    //              RETURN DEVELOPER STAKE
    // ============================================================

    function _returnDeveloperStake(
        uint256 prId
    )
        internal
    {
        PullRequest storage pr =
            pullRequests[prId];

        uint256 amount =
            pr.developerStake;

        if (amount == 0) {
            return;
        }

        address developer =
            pr.developer;

        /**
         * Clear state before external transfer.
         */
        pr.developerStake = 0;

        (bool paid,) =
            payable(developer).call{
                value: amount
            }("");

        require(
            paid,
            "Developer payment failed"
        );

        emit DeveloperStakeReturned(
            prId,
            developer,
            amount
        );
    }


    // ============================================================
    //            RETURN REVIEWER STAKE + REWARD
    // ============================================================

    function _returnReviewerStakeAndReward(
        uint256 prId,
        address reviewer,
        Review storage review,
        uint256 rewardAmount
    )
        internal
    {
        uint256 stakeAmount =
            review.stake;

        /**
         * Clear state before external transfer.
         */
        review.stake = 0;

        uint256 total =
            stakeAmount +
            rewardAmount;

        (bool paid,) =
            payable(reviewer).call{
                value: total
            }("");

        require(
            paid,
            "Reviewer payment failed"
        );

        emit ReviewerRewarded(
            prId,
            reviewer,
            stakeAmount,
            rewardAmount
        );
    }


    // ============================================================
    //                    SLASH REVIEWER
    // ============================================================

    function _slashReviewer(
        uint256 prId,
        address reviewer,
        Review storage review
    )
        internal
    {
        uint256 amount =
            review.stake;

        /**
         * Clear state before external transfer.
         */
        review.stake = 0;

        if (amount == 0) {
            return;
        }

        (bool paid,) =
            payable(treasury).call{
                value: amount
            }("");

        require(
            paid,
            "Slash transfer failed"
        );

        emit ReviewerSlashed(
            prId,
            reviewer,
            amount
        );
    }


    // ============================================================
    //              RETURN UNUSED REWARD POOL
    // ============================================================

    /**
     * If there are no correct reviewers, or integer division
     * leaves a small remainder, that unused company-funded
     * reward pool is returned to the company.
     */
    function _returnRewardPoolToCompany(
        address company,
        uint256 amount
    )
        internal
    {
        require(
            company != address(0),
            "Invalid company"
        );

        (bool paid,) =
            payable(company).call{
                value: amount
            }("");

        require(
            paid,
            "Reward pool refund failed"
        );
    }


    // ============================================================
    //                    SBT IMPLEMENTATION
    // ============================================================

    function _mintSkillSBT(
        address developer,
        uint256 prId
    )
        internal
    {
        uint256 tokenId =
            nextTokenId++;

        sbtOwner[tokenId] =
            developer;

        sbtBalance[developer] +=
            1;

        tokenPR[tokenId] =
            prId;

        tokenDeveloper[tokenId] =
            developer;

        developerTokens[developer].push(
            tokenId
        );

        emit Transfer(
            address(0),
            developer,
            tokenId
        );

        emit SkillSBTMinted(
            tokenId,
            developer,
            prId
        );
    }


    // ============================================================
    //                       SBT GETTERS
    // ============================================================

    function ownerOf(
        uint256 tokenId
    )
        external
        view
        returns (address)
    {
        address tokenOwner =
            sbtOwner[tokenId];

        require(
            tokenOwner != address(0),
            "SBT does not exist"
        );

        return tokenOwner;
    }

    function balanceOf(
        address account
    )
        external
        view
        returns (uint256)
    {
        require(
            account != address(0),
            "Invalid address"
        );

        return sbtBalance[account];
    }

    function getDeveloperTokens(
        address developer
    )
        external
        view
        returns (uint256[] memory)
    {
        return developerTokens[developer];
    }

    function getSBTInfo(
        uint256 tokenId
    )
        external
        view
        returns (
            address developer,
            uint256 prId,
            string memory repository,
            uint256 prNumber
        )
    {
        developer =
            tokenDeveloper[tokenId];

        require(
            developer != address(0),
            "SBT does not exist"
        );

        prId =
            tokenPR[tokenId];

        PullRequest storage pr =
            pullRequests[prId];

        repository =
            pr.repository;

        prNumber =
            pr.prNumber;
    }


    // ============================================================
    //                  PR VIEW FUNCTIONS
    // ============================================================

    function getPRBasic(
        uint256 prId
    )
        external
        view
        returns (
            uint256 id,
            string memory repository,
            uint256 prNumber,
            string memory prUrl,
            address developer,
            address company
        )
    {
        PullRequest storage pr =
            pullRequests[prId];

        return (
            pr.id,
            pr.repository,
            pr.prNumber,
            pr.prUrl,
            pr.developer,
            pr.company
        );
    }


    /**
     * Existing staking getter.
     *
     * Returns:
     *   developer stake
     *   reviewer reward pool
     *   total reviewer stake
     *   reviewer count
     */
    function getPRStaking(
        uint256 prId
    )
        external
        view
        returns (
            uint256 developerStake,
            uint256 reviewerRewardPool,
            uint256 totalReviewerStake,
            uint256 reviewerCount
        )
    {
        PullRequest storage pr =
            pullRequests[prId];

        return (
            pr.developerStake,
            pr.reviewerRewardPool,
            pr.totalReviewerStake,
            pr.reviewerCount
        );
    }


    /**
     * Returns the approval/rejection stake split.
     *
     * totalApproveStake:
     *      counts toward testing eligibility.
     *
     * totalRejectStake:
     *      informational negative signal.
     */
    function getPRReviewerVotes(
        uint256 prId
    )
        external
        view
        returns (
            uint256 totalApproveStake,
            uint256 totalRejectStake,
            uint256 totalReviewerStake,
            uint256 reviewerCount
        )
    {
        PullRequest storage pr =
            pullRequests[prId];

        return (
            pr.totalApproveStake,
            pr.totalRejectStake,
            pr.totalReviewerStake,
            pr.reviewerCount
        );
    }


    /**
     * V3 approval threshold information.
     *
     * IMPORTANT:
     *
     * minApprovalStake means:
     * total APPROVE stake required.
     *
     * It does NOT mean total reviewer stake.
     */
    function getPRThreshold(
        uint256 prId
    )
        external
        view
        returns (
            uint256 minApprovalStake,
            bool testingEligible
        )
    {
        PullRequest storage pr =
            pullRequests[prId];

        return (
            pr.minApprovalStake,
            pr.testingEligible
        );
    }


    /**
     * Returns whether enough APPROVE stake has been
     * accumulated for company consideration.
     */
    function isEligibleForTesting(
        uint256 prId
    )
        external
        view
        returns (bool)
    {
        PullRequest storage pr =
            pullRequests[prId];

        return pr.testingEligible;
    }


    /**
     * Returns:
     *
     * totalApproveStake
     * minApprovalStake
     * testingEligible
     */
    function getTestingEligibility(
        uint256 prId
    )
        external
        view
        returns (
            uint256 totalApproveStake,
            uint256 minApprovalStake,
            bool testingEligible
        )
    {
        PullRequest storage pr =
            pullRequests[prId];

        return (
            pr.totalApproveStake,
            pr.minApprovalStake,
            pr.testingEligible
        );
    }


    function getPRStatus(
        uint256 prId
    )
        external
        view
        returns (
            PRStatus status,
            uint256 createdAt,
            uint256 mergedAt,
            uint256 challengeDeadline,
            bool settled
        )
    {
        PullRequest storage pr =
            pullRequests[prId];

        return (
            pr.status,
            pr.createdAt,
            pr.mergedAt,
            pr.challengeDeadline,
            pr.settled
        );
    }


    function getPRMergeInfo(
        uint256 prId
    )
        external
        view
        returns (
            string memory repository,
            uint256 prNumber,
            string memory prUrl,
            string memory mergeCommit
        )
    {
        PullRequest storage pr =
            pullRequests[prId];

        return (
            pr.repository,
            pr.prNumber,
            pr.prUrl,
            pr.mergeCommit
        );
    }


    function getPRParticipants(
        uint256 prId
    )
        external
        view
        returns (
            address developer,
            address company
        )
    {
        PullRequest storage pr =
            pullRequests[prId];

        return (
            pr.developer,
            pr.company
        );
    }


    /**
     * Detailed PR staking information for dashboards.
     */
    function getPRDetails(
        uint256 prId
    )
        external
        view
        returns (
            uint256 developerStake,
            uint256 reviewerRewardPool,
            uint256 totalReviewerStake,
            uint256 totalApproveStake,
            uint256 totalRejectStake,
            uint256 reviewerCount,
            uint256 minApprovalStake,
            bool testingEligible
        )
    {
        PullRequest storage pr =
            pullRequests[prId];

        return (
            pr.developerStake,
            pr.reviewerRewardPool,
            pr.totalReviewerStake,
            pr.totalApproveStake,
            pr.totalRejectStake,
            pr.reviewerCount,
            pr.minApprovalStake,
            pr.testingEligible
        );
    }


    // ============================================================
    //                     ADMIN FUNCTIONS
    // ============================================================

    function setOracle(
        address newOracle
    )
        external
        onlyOwner
    {
        require(
            newOracle != address(0),
            "Invalid oracle"
        );

        oracle =
            newOracle;

        emit OracleUpdated(
            newOracle
        );
    }


    function setTreasury(
        address newTreasury
    )
        external
        onlyOwner
    {
        require(
            newTreasury != address(0),
            "Invalid treasury"
        );

        treasury =
            newTreasury;

        emit TreasuryUpdated(
            newTreasury
        );
    }


    /**
     * Change challenge period for future PRs.
     *
     * Existing merged PRs retain their already calculated
     * challenge deadline.
     */
    function setChallengePeriod(
        uint256 newPeriod
    )
        external
        onlyOwner
    {
        require(
            newPeriod > 0,
            "Period required"
        );

        require(
            newPeriod <= 30 days,
            "Period too long"
        );

        challengePeriod =
            newPeriod;
    }


    // ============================================================
    //                  EMERGENCY WITHDRAW
    // ============================================================

    /**
     * Emergency owner withdrawal.
     *
     * This should be treated as an administrative/emergency
     * function. Normal PR settlement should occur through
     * settlePR().
     */
    function emergencyWithdraw(
        uint256 amount
    )
        external
        onlyOwner
    {
        require(
            amount <= address(this).balance,
            "Insufficient balance"
        );

        (bool ok,) =
            payable(owner).call{
                value: amount
            }("");

        require(
            ok,
            "Withdrawal failed"
        );
    }


    // ============================================================
    //              LEGACY REWARD / SLASH FUNCTIONS
    // ============================================================

    function slash(
        address developer
    )
        external
        onlyOwnerOrOracle
    {
        uint256 amount =
            stakes[developer];

        require(
            amount > 0,
            "No stake"
        );

        stakes[developer] = 0;

        (bool ok,) =
            payable(treasury).call{
                value: amount
            }("");

        require(
            ok,
            "Transfer failed"
        );

        emit Slashed(
            developer,
            amount
        );
    }


    /**
     * Legacy generic reward function.
     *
     * New PR workflow should use settlePR().
     */
    function reward(
        address developer
    )
        external
        payable
        onlyOwnerOrOracle
    {
        require(
            developer != address(0),
            "Invalid developer"
        );

        require(
            msg.value > 0,
            "Reward must be greater than 0"
        );

        (bool ok,) =
            payable(developer).call{
                value: msg.value
            }("");

        require(
            ok,
            "Reward transfer failed"
        );

        emit Rewarded(
            developer,
            msg.value
        );
    }


    // ============================================================
    //                     RECEIVE ETH
    // ============================================================

    /**
     * Allows the contract to receive ETH directly.
     *
     * Normal PR funding should use:
     *
     *   registerPR()
     *   configurePR()
     *   stakeOnPR()
     */
    receive()
        external
        payable
    {}
}