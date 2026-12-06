const { ethers } = require("hardhat");

async function main() {
  console.log("Deploying DevTrust v3 contract...");

  const [deployer] = await ethers.getSigners();

  console.log("Deploying contracts with the account:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");

  // Challenge period can be supplied as the first command-line argument.
  // Example:
  // npx hardhat run scripts/deploy.js --network sepolia -- 120
  //
  // 120 seconds = 2 minutes
  // 86400 seconds = 1 day
  const challengePeriod = Number(
  process.env.CHALLENGE_PERIOD || 120
);

if (
  !Number.isInteger(challengePeriod) ||
  challengePeriod <= 0 ||
  challengePeriod > 30 * 24 * 60 * 60
) {
  throw new Error(
    "Invalid CHALLENGE_PERIOD. Provide whole seconds between 1 and 2592000."
  );
}

  console.log(
    "Challenge period:",
    challengePeriod,
    "seconds"
  );

  console.log(
    "Challenge period:",
    challengePeriod / 60,
    "minutes"
  );

  const DevTrust = await ethers.getContractFactory("contracts/DevTrustv3.sol:DevTrust");

  const devTrust = await DevTrust.deploy(
    "DevTrust Protocol",
    challengePeriod
  );

  await devTrust.waitForDeployment();

  const contractAddress = await devTrust.getAddress();
  const deploymentTx = devTrust.deploymentTransaction();

  console.log("\n========================================");
  console.log("DevTrust v3 deployment successful");
  console.log("========================================");
  console.log("Contract address:", contractAddress);
  console.log(
    "Transaction hash:",
    deploymentTx ? deploymentTx.hash : "Unavailable"
  );

  const trustName = await devTrust.trustName();
  const creationTime = await devTrust.creationTime();
  const owner = await devTrust.owner();
  const oracle = await devTrust.oracle();
  const treasury = await devTrust.treasury();
  const storedChallengePeriod = await devTrust.challengePeriod();

  console.log("\nContract details:");
  console.log("Trust Name:", trustName);
  console.log("Creation Time:", creationTime.toString());
  console.log("Contract Owner:", owner);
  console.log("Oracle Address:", oracle);
  console.log("Treasury Address:", treasury);
  console.log(
    "Challenge Period:",
    storedChallengePeriod.toString(),
    "seconds"
  );

  console.log("\nDeployer Address:", deployer.address);
  console.log("========================================\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\nDeployment failed:");
    console.error(error);
    process.exit(1);
  });