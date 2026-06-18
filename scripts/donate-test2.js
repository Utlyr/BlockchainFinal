import hre from "hardhat";

async function main() {
  const [creator, ...donors] = await hre.ethers.getSigners();
  const contractAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
  const cf = await hre.ethers.getContractAt("Crowdfunding", contractAddress);

  const projectCount = await cf.projectCount();
  const nextId = Number(projectCount) + 1;

  console.log(`=== 创建项目 #${nextId} ===`);
  const tx = await cf.connect(creator).createProject(
    "Web3 开发者教育基金",
    "为全球开发者提供免费的 Web3 和智能合约开发课程，降低区块链开发的学习门槛。",
    hre.ethers.parseEther("80"),
    7200, // 2小时
    ["课程大纲设计", "首批课程录制", "平台上线运营"],
    [25, 50, 25]
  );
  const receipt = await tx.wait();
  console.log(`项目已创建，ID: ${nextId}，Gas: ${receipt.gasUsed}`);

  console.log("\n=== 多账户批量捐赠 ===");
  const amounts = [
    3, 7, 2, 10, 5, 8, 4, 6, 9, 1,
    12, 4, 7, 5, 3, 8, 2, 6, 5, 9,
  ];

  for (let i = 0; i < Math.min(donors.length, amounts.length); i++) {
    const donor = donors[i];
    const amount = hre.ethers.parseEther(String(amounts[i]));
    const txDonate = await cf.connect(donor).donate(nextId, { value: amount });
    await txDonate.wait();
    console.log(
      `  [${String(i + 1).padStart(2, " ")}] ${donor.address.slice(0, 10)}... ` +
      `${amounts[i]} ETH 已捐赠`
    );
  }

  const pm = await cf.getProjectMeta(nextId);
  const pn = await cf.getProjectName(nextId);
  console.log(`\n项目名称: ${pn.name}`);
  console.log(`总筹款: ${hre.ethers.formatEther(pm.currentAmount)} ETH / ${hre.ethers.formatEther(pm.goal)} ETH`);
  console.log(`进度: ${(Number(pm.currentAmount) * 100 / Number(pm.goal)).toFixed(1)}%`);

  const donorsList = await cf.getDonors(nextId);
  console.log(`捐赠者总数: ${donorsList.length}`);
  const earlyCount = donorsList.filter((d) => d.isEarlySupporter).length;
  console.log(`早鸟支持者: ${earlyCount} 人 (前10位)`);

  // 显示所有项目汇总
  const allMeta = await cf.getAllProjectMeta();
  const allNames = await cf.getAllProjectNames();
  console.log("\n=== 所有项目汇总 ===");
  for (let i = 0; i < allMeta.ids.length; i++) {
    console.log(
      `  #${allMeta.ids[i]} ${allNames.names[i]} | ` +
      `${hre.ethers.formatEther(allMeta.currentAmounts[i])}/${hre.ethers.formatEther(allMeta.goals[i])} ETH`
    );
  }

  console.log("\n=== 完成 ===");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
