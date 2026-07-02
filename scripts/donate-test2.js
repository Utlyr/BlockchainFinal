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

  const count = Number(await cf.projectCount());
  const nextId = count + 1;

  console.log(`=== 创建项目 #${nextId} ===`);
  const tx = await cf.connect(creator).createProject(
    "Web3 开发者教育基金",
    "为全球开发者提供免费的 Web3 和智能合约开发课程，降低区块链开发的学习门槛。",
    hre.ethers.parseEther("80"),
    7200,
    ["课程大纲设计", "首批课程录制", "平台上线运营"],
    [25, 50, 25]
  );
  const receipt = await tx.wait();
  console.log(`项目已创建，ID: ${nextId}，Gas: ${receipt.gasUsed}`);

  console.log("\n=== 多账户批量捐赠 ===");
  const amounts = [3, 7, 2, 10, 5, 8, 4, 6, 9, 1, 12, 4, 7, 5, 3, 8, 2, 6, 5, 9];

  for (let i = 0; i < Math.min(donors.length, amounts.length); i++) {
    const amount = hre.ethers.parseEther(String(amounts[i]));
    const txDonate = await cf.connect(donors[i]).donate(nextId, { value: amount });
    await txDonate.wait();
    console.log(`  [${String(i + 1).padStart(2, " ")}] ${donors[i].address.slice(0, 10)}... ${amounts[i]} ETH 已捐赠`);
  }

  const pm = await cf.getProjectMeta(nextId);
  const pn = await cf.getProjectName(nextId);
  console.log(`\n项目名称: ${pn[0]}`);
  console.log(`总筹款: ${hre.ethers.formatEther(pm[4])} ETH / ${hre.ethers.formatEther(pm[2])} ETH`);
  console.log(`进度: ${(Number(pm[4]) * 100 / Number(pm[2])).toFixed(1)}%`);

  const donorsList = await cf.getDonors(nextId);
  const earlyCount = donorsList.filter((d) => d[2]).length;
  console.log(`捐赠者总数: ${donorsList.length}`);
  console.log(`早鸟支持者: ${earlyCount} 人 (前10位)`);

  const allMeta = await cf.getAllProjectMeta();
  const allNames = await cf.getAllProjectNames();
  console.log("\n=== 所有项目汇总 ===");
  for (let i = 0; i < allMeta[0].length; i++) {
    console.log(`  #${allMeta[0][i]} ${allNames[0][i]} | ${hre.ethers.formatEther(allMeta[4][i])}/${hre.ethers.formatEther(allMeta[2][i])} ETH`);
  }

  console.log("\n=== 完成 ===");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
