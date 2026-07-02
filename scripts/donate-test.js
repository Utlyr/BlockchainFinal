import hre from "hardhat";

async function main() {
  const provider = new hre.ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const signers = await hre.ethers.getSigners();
  const [creator, ...donors] = signers;
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

  const abi = [
    "function createProject(string,string,uint256,uint256,string[],uint256[])",
    "function donate(uint256) payable",
    "function getProjectMeta(uint256) view returns (uint256,address,uint256,uint256,uint256,uint256,uint8,uint256)",
    "function getProjectName(uint256) view returns (string,string)",
    "function getDonors(uint256) view returns (tuple(address,uint256,bool)[])",
    "function getAllProjectMeta() view returns (uint256[],address[],uint256[],uint256[],uint256[],uint256[],uint8[],uint256[])",
    "function getAllProjectNames() view returns (string[],string[])",
    "function projectCount() view returns (uint256)",
  ];
  const cf = new hre.ethers.Contract(contractAddress, abi, provider);

  console.log("=== 创建测试项目 ===");
  const tx = await cf.connect(creator).createProject(
    "去中心化图书馆",
    "为社区建立一个基于区块链的免费数字图书馆，收藏开源书籍和学术论文。",
    hre.ethers.parseEther("100"),
    3600,
    ["基础设施搭建", "首批藏书上线", "社区运营启动"],
    [30, 40, 30]
  );
  const receipt = await tx.wait();
  console.log(`项目已创建，ID: 1，Gas: ${receipt.gasUsed}`);

  console.log("\n=== 多账户批量捐赠 ===");
  const amounts = [5, 8, 3, 12, 6, 10, 4, 7, 9, 2, 11, 5, 8, 6, 4, 10, 3, 7, 6, 5];

  for (let i = 0; i < Math.min(donors.length, amounts.length); i++) {
    const amount = hre.ethers.parseEther(String(amounts[i]));
    const txDonate = await cf.connect(donors[i]).donate(1, { value: amount });
    await txDonate.wait();
    console.log(`  [${String(i + 1).padStart(2, " ")}] ${donors[i].address.slice(0, 10)}... ${amounts[i]} ETH 已捐赠`);
  }

  const pm = await cf.getProjectMeta(1);
  const pn = await cf.getProjectName(1);
  console.log(`\n总筹款: ${hre.ethers.formatEther(pm[4])} ETH / ${hre.ethers.formatEther(pm[2])} ETH`);
  console.log(`进度: ${(Number(pm[4]) * 100 / Number(pm[2])).toFixed(1)}%`);

  const donorsList = await cf.getDonors(1);
  const earlyCount = donorsList.filter((d) => d[2]).length;
  console.log(`\n捐赠者总数: ${donorsList.length}`);
  console.log(`早鸟支持者: ${earlyCount} 人 (前10位)`);

  console.log("\n=== 完成 ===");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
