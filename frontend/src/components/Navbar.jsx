import { Link, useLocation } from "react-router-dom";
import { useWallet } from "../hooks/useWallet";
import { formatAddr } from "../utils/helpers";

export default function Navbar() {
  const {
    account, accounts, connect, disconnect, ready,
    switchAccount, showSwitcher, setShowSwitcher,
  } = useWallet();
  const location = useLocation();

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/">霓链</Link>
      </div>
      <div className="navbar-links">
        <Link to="/" className={location.pathname === "/" ? "active" : ""}>
          项目广场
        </Link>
        {account && (
          <Link to="/create" className={location.pathname === "/create" ? "active" : ""}>
            发起众筹
          </Link>
        )}
      </div>
      <div className="navbar-wallet">
        {!ready ? (
          <span className="wallet-loading">就绪中...</span>
        ) : account ? (
          <div className="wallet-connected">
            <div className="wallet-account-display" onClick={() => setShowSwitcher(!showSwitcher)}>
              <span className="wallet-dot"></span>
              <span className="wallet-address">{formatAddr(account)}</span>
              <span className="wallet-arrow">{showSwitcher ? "▲" : "▼"}</span>
            </div>

            {showSwitcher && accounts.length > 0 && (
              <div className="account-dropdown">
                <div className="dropdown-header">
                  <span>已连接账户 ({accounts.length})</span>
                  <button onClick={switchAccount} className="btn btn-sm btn-outline">
                    切换账户
                  </button>
                </div>
                {accounts.map((acc) => (
                  <div
                    key={acc}
                    className={`dropdown-item ${acc.toLowerCase() === account.toLowerCase() ? "active" : ""}`}
                    title={acc}
                  >
                    <span className="addr-full">{acc.slice(0, 20)}...{acc.slice(-8)}</span>
                    {acc.toLowerCase() === account.toLowerCase() && (
                      <span className="current-tag">当前</span>
                    )}
                  </div>
                ))}
                <div className="dropdown-footer">
                  <button onClick={disconnect} className="btn btn-sm btn-danger">
                    断开连接
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button onClick={connect} className="btn btn-primary">
            连接钱包
          </button>
        )}
      </div>
    </nav>
  );
}
