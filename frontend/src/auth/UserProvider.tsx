import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AuthUser } from "../types/auth";
import { getUser } from "../api/AuthService";
import { UserContext } from "./userContext";

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const setUser = useCallback((next: AuthUser) => {
    setUserState(next);
  }, []);

  const clearUser = useCallback(() => {
    setUserState(null);
  }, []);

  const refreshUser = useCallback(async () => {
    setIsLoading(true);
    try {
      const loaded = await getUser();
      setUserState(loaded);
    } catch {
      setUserState(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    void getUser()
      .then((loaded) => {
        if (!cancelled) setUserState(loaded);
      })
      .catch(() => {
        if (!cancelled) setUserState(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, setUser, refreshUser, clearUser }),
    [user, isLoading, setUser, refreshUser, clearUser],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}