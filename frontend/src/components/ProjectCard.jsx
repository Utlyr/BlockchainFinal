import { Link } from "react-router-dom";
import { formatEth, getTimeLeft, STATUS_MAP } from "../utils/helpers";
import { useCountdown } from "../hooks/useCountdown";

const STATUS_LABEL = { Active: "进行中", Success: "已成功", Failed: "已失败" };

export default function ProjectCard({ project }) {
  const progress = project.goal > 0n
    ? Number((project.currentAmount * 10000n) / project.goal) / 100
    : 0;
  const statusKey = STATUS_MAP[project.status];
  useCountdown(project.deadline);
  const timeLeft = getTimeLeft(project.deadline);
  const goalReached = project.goal > 0n && project.currentAmount >= project.goal && Number(project.status) === 0;

  return (
    <Link to={`/project/${project.id}`} className="project-card">
      <div className="card-header">
        <span className={`status-badge status-${statusKey.toLowerCase()}`}>
          {STATUS_LABEL[statusKey]}
        </span>
        {goalReached && <span className="status-badge status-goal-reached">已达标</span>}
        <span className="project-id">NO.{project.id.toString()}</span>
      </div>
      <h3 className="card-title">{project.name}</h3>
      <p className="card-desc">
        {project.description.slice(0, 120)}{project.description.length > 120 ? "…" : ""}
      </p>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${Math.min(progress, 100)}%` }}></div>
      </div>
      <div className="card-stats">
        <div className="stat">
          <span className="stat-value">{formatEth(project.currentAmount)} ETH</span>
          <span className="stat-label">目标 {formatEth(project.goal)} ETH</span>
        </div>
        <div className="stat stat-right">
          <span className="stat-value">{progress.toFixed(1)}%</span>
          <span className="stat-label">{timeLeft === "已截止" ? "已截止" : timeLeft}</span>
        </div>
      </div>
    </Link>
  );
}
