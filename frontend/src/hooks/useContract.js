import { useState, useEffect, useCallback } from "react";
import { Contract } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../utils/contract";

export function useContract(signer, provider) {
  const [contract, setContract] = useState(null);

  useEffect(() => {
    if (signer) {
      setContract(new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer));
    } else if (provider) {
      setContract(new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider));
    } else {
      setContract(null);
    }
  }, [signer, provider]);

  const getContract = useCallback(() => {
    return contract;
  }, [contract]);

  return { contract, getContract };
}
