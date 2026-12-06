import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "./firebase";
import { loadProfile, type AuthStatus } from "./auth";

export interface AuthContextValue {
  status: AuthStatus;
  /** Re-fetch the profile for the current signed-in user (e.g. after a username change). */
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Provides a single auth subscription + profile load shared across the app. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const AUTH_LOG = "[auth]";
  const [status, setStatus] = useState<AuthStatus>({ state: "loading" });
  const userRef = useRef<User | null>(null);

  const applyUser = useCallback(async (user: User | null) => {
    userRef.current = user;
    if (!user) {
      console.log(`${AUTH_LOG} no signed-in user → state: signed-out`);
      setStatus({ state: "signed-out" });
      return;
    }
    console.log(
      `${AUTH_LOG} signed-in user detected (${user.uid}), loading Firestore profile...`,
    );
    try {
      const profile = await loadProfile(user);
      if (profile) {
        console.log(
          `${AUTH_LOG} profile found → state: authorized (department=${profile.department})`,
        );
        setStatus({ state: "authorized", user, profile });
      } else {
        console.log(`${AUTH_LOG} no profile → state: rejected`);
        setStatus({ state: "rejected", user });
      }
    } catch (err) {
      console.error(`${AUTH_LOG} unexpected error loading profile:`, err);
      setStatus({ state: "rejected", user });
    }
  }, []);

  useEffect(() => {
    console.log(
      `${AUTH_LOG} AuthProvider mounted, subscribing to onAuthStateChanged`,
    );
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      console.log(
        `${AUTH_LOG} onAuthStateChanged fired. user=${user ? `${user.uid} (${user.email})` : "null"}`,
      );
      applyUser(user);
    });
    return () => {
      console.log(`${AUTH_LOG} AuthProvider cleanup, unsubscribing`);
      unsubscribe();
    };
  }, [applyUser]);

  const refreshProfile = useCallback(async () => {
    await applyUser(userRef.current);
  }, [applyUser]);

  const value = useMemo<AuthContextValue>(
    () => ({ status, refreshProfile }),
    [status, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Reads the shared auth state + profile from AuthProvider. */
export function useAuth(): AuthStatus {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth() must be used within <AuthProvider>");
  }
  return ctx.status;
}

/** Reads the shared auth value, including refreshProfile. */
export function useAuthValue(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuthValue() must be used within <AuthProvider>");
  }
  return ctx;
}
