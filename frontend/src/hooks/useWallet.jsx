import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { BrowserProvider } from "ethers";

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [account, setAccount] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [ready, setReady] = useState(false);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const explicitlyConnected = useRef(false);

  const refreshSigner = useCallback((acct) => {
    if (!window.ethereum || !acct) return;
    const p = new BrowserProvider(window.ethereum);
    setAccount(acct);
    setProvider(p);
    p.getSigner().then(setSigner);
    p.getNetwork().then((n) => setChainId(Number(n.chainId)));
  }, []);

  const fetchAccounts = useCallback(async (skipConnectedCheck) => {
    if (!window.ethereum || (!explicitlyConnected.current && !skipConnectedCheck)) return;
    try {
      const list = await window.ethereum.request({ method: "eth_accounts" });
      setAccounts(list);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (window.ethereum) {
      const handleAccountsChanged = (accs) => {
        if (!explicitlyConnected.current) return;
        if (accs.length === 0) {
          setAccount(null);
          setSigner(null);
          setAccounts([]);
          explicitlyConnected.current = false;
        } else {
          refreshSigner(accs[0]);
          setAccounts(accs);
        }
      };

      const handleChainChanged = () => window.location.reload();

      window.ethereum.on("accountsChanged", handleAccountsChanged);
      window.ethereum.on("chainChanged", handleChainChanged);
      setReady(true);

      return () => {
        window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
        window.ethereum.removeListener("chainChanged", handleChainChanged);
      };
    } else {
      setReady(true);
    }
  }, [refreshSigner]);

  const connect = useCallback(async () => {
    if (!window.ethereum || !window.ethereum.request) {
      alert("未检测到 MetaMask，请安装浏览器扩展后刷新页面。");
      return;
    }
    try {
      const accs = await window.ethereum.request({ method: "eth_requestAccounts" });
      if (!accs || accs.length === 0) {
        alert("请在 MetaMask 中选择一个账户。");
        return;
      }
      explicitlyConnected.current = true;
      setAccounts(accs);
      refreshSigner(accs[0]);
    } catch (err) {
      console.error("钱包连接失败:", err);
      if (err.code === 4001) {
        alert("你拒绝了连接请求。");
      } else if (err.code === -32002) {
        alert("MetaMask 已有待处理的连接请求，请先在 MetaMask 中处理。");
      }
    }
  }, [refreshSigner]);

  const switchAccount = useCallback(async () => {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }],
      });
    } catch (err) {
      console.error("切换账户失败:", err);
    }
  }, []);

  const disconnect = useCallback(() => {
    explicitlyConnected.current = false;
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setAccounts([]);
    setShowSwitcher(false);
  }, []);

  return (
    <WalletContext.Provider value={{
      account, accounts, provider, signer, chainId, ready,
      connect, disconnect, switchAccount, fetchAccounts,
      showSwitcher, setShowSwitcher,
    }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used within WalletProvider");
  return ctx;
}
