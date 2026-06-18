export default function DonorList({ donors }) {
  if (!donors || donors.length === 0) {
    return <p className="empty-text">暂无捐赠记录</p>;
  }

  return (
    <div className="donor-list">
      <h3>捐赠者 · {donors.length}</h3>
      <table className="donor-table">
        <thead>
          <tr>
            <th>#</th>
            <th>地址</th>
            <th>金额</th>
            <th>徽章</th>
          </tr>
        </thead>
        <tbody>
          {donors.map((d, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td className="addr-cell" title={d.donor}>
                {d.donor.slice(0, 6)}...{d.donor.slice(-4)}
              </td>
              <td>{(Number(d.amount) / 1e18).toFixed(4)} ETH</td>
              <td>
                {d.isEarlySupporter && <span className="badge badge-early">早鸟</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
