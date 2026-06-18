import hre from "hardhat";

async function main() {
  const Crowdfunding = await hre.ethers.getContractFactory("Crowdfunding");
  const crowdfunding = await Crowdfunding.deploy();

  await crowdfunding.waitForDeployment();

  const address = await crowdfunding.getAddress();
  console.log("Crowdfunding deployed to:", address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
