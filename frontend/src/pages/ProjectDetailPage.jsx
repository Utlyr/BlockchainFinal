import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { parseEther } from "ethers";
import { useWallet } from "../hooks/useWallet";
import { useContract } from "../hooks/useContract";
import { useCountdown } from "../hooks/useCountdown";
import DonorList from "../components/DonorList";
import MilestoneList from "../components/MilestoneList";
import { getProject, getDonors, getMilestones, formatEth, formatAddr, getTimeLeft, STATUS_MAP } from "../utils/helpers";

const STATUS_LABEL = { Active: "进行中", Success: "已成功", Failed: "已失败" };

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { account, signer } = useWallet();
  const { contract } = useContract(signer);
  const [project, setProject] = useState(null);
  const [donors, setDonors] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [donationAmount, setDonationAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [p, d, m] = await Promise.all([
        getProject(id),
        getDonors(id),
        getMilestones(id),
      ]);
      setProject(p);
      setDonors(d);
      setMilestones(m);
    } catch (err) {
      console.error("加载项目详情失败:", err);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleDonate() {
    if (!contract || !donationAmount) return;
    setActionLoading(true);
    setMessage("");
    try {
      const tx = await contract.donate(id, { value: parseEther(donationAmount) });
      await tx.wait();
      setDonationAmount("");
      setMessage("捐赠成功！感谢你的支持。");
      await loadData();
    } catch (err) {
      console.error(err);
      setMessage(err.reason || err.message || "捐赠失败");
    }
    setActionLoading(false);
  }

  async function handleEndProject() {
    if (!contract) return;
    setActionLoading(true);
    setMessage("");
    try {
      const tx = await contract.endProject(id);
      await tx.wait();
      setMessage("项目已结束！");
      await loadData();
    } catch (err) {
      console.error(err);
      setMessage(err.reason || err.message || "结束项目失败");
    }
    setActionLoading(false);
  }

  async function handleClaimRefund() {
    if (!contract) return;
    setActionLoading(true);
    setMessage("");
    try {
      const tx = await contract.claimRefund(id);
      await tx.wait();
      setMessage("退款成功！资金已返还至你的钱包。");
      await loadData();
    } catch (err) {
      console.error(err);
      setMessage(err.reason || err.message || "退款失败");
    }
    setActionLoading(false);
  }

  async function handleCompleteMilestone(index) {
    if (!contract) return;
    setActionLoading(true);
    setMessage("");
    try {
      const tx = await contract.completeMilestone(id, index);
      await tx.wait();
      setMessage("里程碑已标记完成！");
      await loadData();
    } catch (err) {
      console.error(err);
      setMessage(err.reason || err.message || "操作失败");
    }
    setActionLoading(false);
  }

  const isDeadlinePassed = Number(project?.deadline || 0) * 1000 < Date.now();
  useCountdown(project?.deadline);

  if (loading) {
    return (
      <div className="page-center">
        <div className="loading-spinner"></div>
        <p>加载项目详情...</p>
      </div>
    );
  }
  if (!project) {
    return <div className="page-center"><p>项目不存在</p></div>;
  }

  const isCreator = account && account.toLowerCase() === project.creator.toLowerCase();
  const s = Number(project.status);
  const isActive = s === 0;
  const isSuccess = s === 1;
  const isFailed = s === 2;
  const myDonation = donors.find((d) => d.donor.toLowerCase() === account?.toLowerCase());
  const progress = project.goal > 0n
    ? Number((project.currentAmount * 10000n) / project.goal) / 100
    : 0;
  const statusKey = STATUS_MAP[project.status];
  const timeLeft = getTimeLeft(project.deadline);

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1>{project.name}</h1>
          <span className={`status-badge status-${statusKey.toLowerCase()}`}>
            {STATUS_LABEL[statusKey]}
          </span>
        </div>
        <span className="project-id-large">项目 #{project.id.toString()}</span>
      </div>

      <p className="detail-desc">{project.description}</p>

      <div className="detail-creator">
        发起人：<span title={project.creator}>{formatAddr(project.creator)}</span>
      </div>

      <div className="detail-stats">
        <div className="detail-stat">
          <span className="detail-stat-value">{formatEth(project.goal)} ETH</span>
          <span className="detail-stat-label">目标金额</span>
        </div>
        <div className="detail-stat">
          <span className="detail-stat-value">{formatEth(project.currentAmount)} ETH</span>
          <span className="detail-stat-label">已筹金额</span>
        </div>
        <div className="detail-stat">
          <span className="detail-stat-value">{timeLeft === "已截止" ? "已截止" : timeLeft}</span>
          <span className="detail-stat-label">剩余时间</span>
        </div>
        <div className="detail-stat">
          <span className="detail-stat-value">{project.donorCount.toString()}</span>
          <span className="detail-stat-label">捐赠人数</span>
        </div>
      </div>

      <div className="progress-bar progress-bar-large">
        <div className="progress-fill" style={{ width: `${Math.min(progress, 100)}%` }}></div>
        <span className="progress-text">{progress.toFixed(1)}%</span>
      </div>

      {message && (
        <p className={`form-message ${message.includes("失败") ? "msg-error" : "msg-success"}`}>
          {message}
        </p>
      )}

      <div className="detail-actions">
        {isActive && account && (
          <div className="donate-section">
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="捐赠金额 (ETH)"
              value={donationAmount}
              onChange={(e) => setDonationAmount(e.target.value)}
            />
            <button
              className="btn btn-primary"
              onClick={handleDonate}
              disabled={actionLoading || !donationAmount}
            >
              {actionLoading ? "处理中..." : "立即捐赠"}
            </button>
          </div>
        )}

        {isActive && isDeadlinePassed && (
          <button className="btn btn-warning" onClick={handleEndProject} disabled={actionLoading}>
            {actionLoading ? "处理中..." : "结束项目"}
          </button>
        )}

        {isFailed && myDonation && Number(myDonation.amount) > 0 && (
          <button className="btn btn-warning" onClick={handleClaimRefund} disabled={actionLoading}>
            提取退款 ({formatEth(myDonation.amount)} ETH)
          </button>
        )}

        {isSuccess && isCreator && project.currentAmount > project.releasedAmount && (
          <p className="info-text">资金已成功释放至你的钱包</p>
        )}
      </div>

      <div className="detail-sections">
        <MilestoneList
          milestones={milestones}
          onComplete={handleCompleteMilestone}
          isCreator={isCreator && isActive}
        />
        <DonorList donors={donors} />
      </div>
    </div>
  );
}
