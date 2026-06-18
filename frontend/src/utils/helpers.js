import { JsonRpcProvider, Contract } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../utils/contract";

const rpcProvider = new JsonRpcProvider("http://127.0.0.1:8545");

function getReadOnlyContract() {
  return new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, rpcProvider);
}

export async function getAllProjects() {
  const c = getReadOnlyContract();
  const [meta, names] = await Promise.all([
    c.getAllProjectMeta(),
    c.getAllProjectNames(),
  ]);
  const count = meta.ids.length;
  const projects = [];
  for (let i = 0; i < count; i++) {
    projects.push({
      id: meta.ids[i],
      creator: meta.creators[i],
      name: names.names[i],
      description: names.descriptions[i],
      goal: meta.goals[i],
      deadline: meta.deadlines[i],
      currentAmount: meta.currentAmounts[i],
      releasedAmount: meta.releasedAmounts[i],
      status: meta.statuses[i],
      donorCount: meta.donorCounts[i],
    });
  }
  return projects;
}

export async function getProject(id) {
  const c = getReadOnlyContract();
  const [meta, name] = await Promise.all([
    c.getProjectMeta(id),
    c.getProjectName(id),
  ]);
  return {
    id: meta.id,
    creator: meta.creator,
    name: name.name,
    description: name.description,
    goal: meta.goal,
    deadline: meta.deadline,
    currentAmount: meta.currentAmount,
    releasedAmount: meta.releasedAmount,
    status: meta.status,
    donorCount: meta.donorCount,
  };
}

export async function getDonors(id) {
  const c = getReadOnlyContract();
  return await c.getDonors(id);
}

export async function getMilestones(id) {
  const c = getReadOnlyContract();
  return await c.getMilestones(id);
}

export const STATUS_MAP = { 0: "Active", 1: "Success", 2: "Failed" };

export function formatAddr(addr) {
  if (!addr) return "";
  return addr.slice(0, 6) + "..." + addr.slice(-4);
}

export function formatEth(wei) {
  if (!wei) return "0";
  return (Number(wei) / 1e18).toFixed(4);
}

export function getTimeLeft(deadline) {
  const now = Math.floor(Date.now() / 1000);
  const remaining = Number(deadline) - now;
  if (remaining <= 0) return "已截止";
  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);
  const mins = Math.floor((remaining % 3600) / 60);
  const secs = remaining % 60;
  if (days > 0) return `${days}天 ${hours}时 ${mins}分`;
  if (hours > 0) return `${hours}时 ${mins}分 ${secs}秒`;
  if (mins > 0) return `${mins}分 ${secs}秒`;
  return `${secs}秒`;
}
