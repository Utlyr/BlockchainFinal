import hre from "hardhat";

async function main() {
  const signers = await hre.ethers.getSigners();

  console.log("=== 所有账户余额 ===\n");
  console.log("  #  地址                                      余额 (ETH)");
  console.log("  --  ---------------------------------------  ----------");

  let total = 0n;
  for (let i = 0; i < signers.length; i++) {
    const balance = await hre.ethers.provider.getBalance(signers[i].address);
    const eth = hre.ethers.formatEther(balance);
    const addr = signers[i].address;
    console.log(
      `  ${String(i).padStart(2, " ")}  ${addr}  ${Number(eth).toFixed(4).padStart(10, " ")}`
    );
    total += balance;
  }

  console.log(`\n总余额: ${hre.ethers.formatEther(total)} ETH`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
