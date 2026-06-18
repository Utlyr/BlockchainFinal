import hre from "hardhat";

async function main() {
  const [creator, ...donors] = await hre.ethers.getSigners();
  const contractAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
  const cf = await hre.ethers.getContractAt("Crowdfunding", contractAddress);

  console.log("=== 创建测试项目 ===");
  const tx = await cf.connect(creator).createProject(
    "去中心化图书馆",
    "为社区建立一个基于区块链的免费数字图书馆，收藏开源书籍和学术论文。",
    hre.ethers.parseEther("100"),
    3600, // 1小时
    ["基础设施搭建", "首批藏书上线", "社区运营启动"],
    [30, 40, 30]
  );
  const receipt = await tx.wait();
  console.log(`项目已创建，ID: 1，Gas: ${receipt.gasUsed}`);

  console.log("\n=== 多账户批量捐赠 ===");
  const amounts = [
    5, 8, 3, 12, 6, 10, 4, 7, 9, 2,
    11, 5, 8, 6, 4, 10, 3, 7, 6, 5,
  ];

  for (let i = 0; i < Math.min(donors.length, amounts.length); i++) {
    const donor = donors[i];
    const amount = hre.ethers.parseEther(String(amounts[i]));
    const txDonate = await cf.connect(donor).donate(1, { value: amount });
    await txDonate.wait();
    console.log(
      `  [${String(i + 1).padStart(2, " ")}] ${donor.address.slice(0, 10)}... ` +
      `${amounts[i]} ETH 已捐赠`
    );
  }

  const pm = await cf.getProjectMeta(1);
  const pn = await cf.getProjectName(1);
  console.log(`\n总筹款: ${hre.ethers.formatEther(pm.currentAmount)} ETH / ${hre.ethers.formatEther(pm.goal)} ETH`);
  console.log(`进度: ${(Number(pm.currentAmount) * 100 / Number(pm.goal)).toFixed(1)}%`);

  const donorsList = await cf.getDonors(1);
  console.log(`\n捐赠者总数: ${donorsList.length}`);
  const earlyCount = donorsList.filter((d) => d.isEarlySupporter).length;
  console.log(`早鸟支持者: ${earlyCount} 人 (前10位)`);

  console.log("\n=== 完成 ===");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
