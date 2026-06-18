import { useState, useEffect } from "react";

export function useCountdown(deadline) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!deadline || Number(deadline) <= 0) return;
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [deadline]);

  return tick;
}
