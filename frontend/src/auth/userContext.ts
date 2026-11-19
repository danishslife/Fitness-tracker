import { createContext } from "react";
import type { AuthUser } from "../types/auth";

export type UserContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  setUser: (user: AuthUser) => void;
  refreshUser: () => Promise<void>;
  clearUser: () => void;
};

export const UserContext = createContext<UserContextValue | null>(null);