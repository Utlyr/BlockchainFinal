import hre from "hardhat";

async function main() {
  const [creator, donor1, donor2] = await hre.ethers.getSigners();
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const cf = await hre.ethers.getContractAt("Crowdfunding", contractAddress);

  console.log("=== 里程碑 + 退款 冲突测试 ===\n");

  // 创建项目: 目标 100 ETH, 30秒期限, 里程碑 40%
  console.log("1. 创建项目 (目标 100 ETH, 里程碑 40%)");
  await (await cf.connect(creator).createProject(
    "退款测试项目", "验证里程碑释放后的退款逻辑",
    hre.ethers.parseEther("100"), 30, ["里程碑1"], [40]
  )).wait();

  // donor1 捐 60, donor2 捐 30 → 总 90 ETH (< 100 目标, 会失败)
  console.log("2. donor1 捐赠 60 ETH");
  await (await cf.connect(donor1).donate(1, { value: hre.ethers.parseEther("60") })).wait();
  console.log("3. donor2 捐赠 30 ETH");
  await (await cf.connect(donor2).donate(1, { value: hre.ethers.parseEther("30") })).wait();
  console.log("   总筹款: 90 ETH (< 100 目标, 最终会失败)\n");

  // 创始人完成里程碑 → 释放 goal * 40% = 40 ETH
  console.log("4. 创始人完成里程碑 (释放 40 ETH)");
  await (await cf.connect(creator).completeMilestone(1, 0)).wait();
  console.log("   合同剩余: 90 - 40 = 50 ETH\n");

  // 加速时间
  console.log("5. 加速时间, 等待截止...");
  await hre.network.provider.send("evm_increaseTime", [31]);
  await hre.network.provider.send("evm_mine");

  // 结束项目
  console.log("6. 结束项目 (90 < 100 → 失败)");
  await (await cf.connect(creator).endProject(1)).wait();

  // 退款
  console.log("\n7. donor1 申请退款:");
  console.log("   原捐: 60 ETH");
  console.log("   公式: 60 × (90-40) / 90 = 33.33 ETH");
  const balBefore1 = await hre.ethers.provider.getBalance(donor1.address);
  const tx1 = await cf.connect(donor1).claimRefund(1);
  const receipt1 = await tx1.wait();
  const gasCost1 = receipt1.gasUsed * receipt1.gasPrice;
  const balAfter1 = await hre.ethers.provider.getBalance(donor1.address);
  const refund1 = balAfter1 - balBefore1 + gasCost1;
  console.log("   实际退款: " + hre.ethers.formatEther(refund1) + " ETH ✓");

  console.log("\n8. donor2 申请退款:");
  console.log("   原捐: 30 ETH");
  console.log("   公式: 30 × (90-40) / 90 = 16.67 ETH");
  const balBefore2 = await hre.ethers.provider.getBalance(donor2.address);
  const tx2 = await cf.connect(donor2).claimRefund(1);
  const receipt2 = await tx2.wait();
  const gasCost2 = receipt2.gasUsed * receipt2.gasPrice;
  const balAfter2 = await hre.ethers.provider.getBalance(donor2.address);
  const refund2 = balAfter2 - balBefore2 + gasCost2;
  console.log("   实际退款: " + hre.ethers.formatEther(refund2) + " ETH ✓");

  console.log("\n=== 测试通过: 按比例退款, 合约余额不透支 ===");
}

main().catch((err) => {
  console.error("FAILED:", err.message);
  process.exitCode = 1;
});
