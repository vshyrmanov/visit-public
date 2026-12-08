import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";

export function useFlash<T extends string>(timeoutMs = 4000): [T | null, (value: T | null) => void] {
  const location = useLocation();
  const navigate = useNavigate();

  const [flash, setFlash] = useState<T | null>(() => {
    const state = location.state as { flash?: T } | null;
    return state?.flash ?? null;
  });

  useEffect(() => {
    if (location.state) navigate(location.pathname + location.search, { replace: true, state: null });
  }, [location.state, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), timeoutMs);
    return () => clearTimeout(timer);
  }, [flash, timeoutMs]);

  return [flash, setFlash];
}
