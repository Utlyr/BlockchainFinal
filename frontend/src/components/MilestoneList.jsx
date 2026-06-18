export default function MilestoneList({ milestones, onComplete, isCreator }) {
  if (!milestones || milestones.length === 0) {
    return <p className="empty-text">未设置里程碑</p>;
  }

  return (
    <div className="milestone-list">
      <h3>里程碑</h3>
      {milestones.map((m, i) => (
        <div key={i} className={`milestone-item ${m.completed ? "completed" : ""}`}>
          <div className="milestone-header">
            <span className={`milestone-dot ${m.completed ? "dot-done" : "dot-pending"}`}></span>
            <span className="milestone-title">{m.description}</span>
            <span className="milestone-percent">{m.releasePercent.toString()}%</span>
          </div>
          {isCreator && !m.completed && (
            <button
              className="btn btn-sm btn-outline"
              onClick={() => onComplete(i)}
            >
              标记完成
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
