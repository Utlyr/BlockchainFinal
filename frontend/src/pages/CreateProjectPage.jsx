import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "../hooks/useWallet";
import { useContract } from "../hooks/useContract";
import { parseEther } from "ethers";

export default function CreateProjectPage() {
  const { account, signer } = useWallet();
  const { contract } = useContract(signer);
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    goal: "",
    durationDays: "",
  });
  const [milestones, setMilestones] = useState([
    { description: "", percent: "" },
  ]);
  const [error, setError] = useState("");

  function addMilestone() {
    setMilestones([...milestones, { description: "", percent: "" }]);
  }

  function removeMilestone(index) {
    if (milestones.length <= 1) return;
    setMilestones(milestones.filter((_, i) => i !== index));
  }

  function updateMilestone(index, field, value) {
    const updated = [...milestones];
    updated[index][field] = value;
    setMilestones(updated);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!contract) { setError("请先连接钱包"); return; }

    try {
      parseEther(form.goal);
    } catch {
      setError("目标金额格式无效");
      return;
    }

    const goalWei = parseEther(form.goal);
    const descs = milestones.filter((m) => m.description.trim()).map((m) => m.description);
    const percents = milestones.filter((m) => m.description.trim()).map((m) => Number(m.percent) || 0);

    const totalPercent = percents.reduce((a, b) => a + b, 0);
    if (totalPercent > 100) {
      setError("里程碑百分比总和不能超过 100%");
      return;
    }

    setSubmitting(true);
    try {
      const tx = await contract.createProject(
        form.name,
        form.description,
        goalWei,
        Number(form.durationDays),
        descs,
        percents
      );
      await tx.wait();
      navigate("/");
    } catch (err) {
      console.error(err);
      setError(err.reason || err.message || "交易失败，请重试");
    }
    setSubmitting(false);
  }

  return (
    <div className="create-page">
      <h1>发起众筹项目</h1>
      <form onSubmit={handleSubmit} className="create-form">
        <div className="form-group">
          <label>项目名称</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="为你的项目起一个响亮的名字"
          />
        </div>
        <div className="form-group">
          <label>项目描述</label>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="详细描述你的项目愿景、执行计划和预期成果..."
          />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>目标金额 (ETH)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.goal}
              onChange={(e) => setForm({ ...form, goal: e.target.value })}
              placeholder="10.0"
            />
          </div>
          <div className="form-group">
            <label>筹款期限 (秒)</label>
            <input
              type="number"
              min="1"
              required
              value={form.durationDays}
              onChange={(e) => setForm({ ...form, durationDays: e.target.value })}
              placeholder="3600"
            />
          </div>
        </div>

        <div className="milestones-section">
          <div className="section-header">
            <label>里程碑 (可选)</label>
            <button type="button" onClick={addMilestone} className="btn btn-sm btn-outline">
              + 添加
            </button>
          </div>
          {milestones.map((m, i) => (
            <div key={i} className="milestone-row">
              <input
                type="text"
                placeholder="里程碑描述"
                value={m.description}
                onChange={(e) => updateMilestone(i, "description", e.target.value)}
              />
              <input
                type="number"
                min="1"
                max="100"
                placeholder="%"
                value={m.percent}
                onChange={(e) => updateMilestone(i, "percent", e.target.value)}
              />
              {milestones.length > 1 && (
                <button type="button" onClick={() => removeMilestone(i)} className="btn btn-sm btn-danger">
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn btn-primary btn-lg" disabled={submitting || !account}>
          {submitting ? "交易确认中..." : account ? "发起众筹" : "请先连接钱包"}
        </button>
      </form>
    </div>
  );
}
