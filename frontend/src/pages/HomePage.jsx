import { useState, useEffect } from "react";
import ProjectCard from "../components/ProjectCard";
import { getAllProjects } from "../utils/helpers";
import { useWallet } from "../hooks/useWallet";

const FILTERS = [
  { key: "all", label: "全部" },
  { key: "active", label: "进行中" },
  { key: "success", label: "已成功" },
  { key: "failed", label: "已失败" },
];

export default function HomePage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const { provider } = useWallet();

  useEffect(() => {
    loadProjects();
  }, [provider]);

  async function loadProjects() {
    setLoading(true);
    try {
      const data = await getAllProjects();
      setProjects(data);
    } catch (err) {
      console.error("加载项目失败:", err);
    }
    setLoading(false);
  }

  const filtered = projects.filter((p) => {
    const s = Number(p.status);
    if (filter === "active") return s === 0;
    if (filter === "success") return s === 1;
    if (filter === "failed") return s === 2;
    return true;
  });

  if (loading) {
    return (
      <div className="page-center">
        <div className="loading-spinner"></div>
        <p>加载项目数据...</p>
      </div>
    );
  }

  return (
    <div className="home-page">
      <div className="page-header">
        <h1>众筹项目广场</h1>
        <button onClick={loadProjects} className="btn btn-outline">
          刷新数据
        </button>
      </div>
      <div className="filter-bar">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            className={`btn btn-sm ${filter === f.key ? "btn-primary" : "btn-outline"}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <div className="page-center">
          <p>暂无项目</p>
        </div>
      ) : (
        <div className="project-grid">
          {filtered.map((p) => (
            <ProjectCard key={p.id.toString()} project={p} />
          ))}
        </div>
      )}
    </div>
  );
}
