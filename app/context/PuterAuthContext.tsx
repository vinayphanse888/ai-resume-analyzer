import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@heyputer/puter.js";
import { getPuter } from "~/lib/puter";

export interface PuterAuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  signIn: () => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  clearError: () => void;
}

const PuterAuthContext = createContext<PuterAuthContextValue | null>(null);

function formatAuthError(err: unknown): string {
  if (err instanceof Error) {
    return err.message;
  }

  if (err && typeof err === "object") {
    const record = err as { error?: unknown; message?: unknown };
    if (record.error === "popup_blocked") {
      return "Sign-in popup was blocked by your browser. Please allow popups and try again.";
    }
    if (record.error === "auth_window_closed") {
      return "Sign-in window was closed before authentication completed.";
    }
    if (record.error === "not_available_in_app") {
      return "Interactive sign-in is not available inside this app context.";
    }
    if (record.error === "unsupported_origin") {
      return "Puter authentication is not supported on this origin.";
    }
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message;
    }
    if (typeof record.error === "string" && record.error.trim()) {
      return record.error;
    }
  }

  return "Failed to authenticate with Puter. Please try again.";
}

export function PuterAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const checkSession = useCallback(async (isMounted?: () => boolean) => {
    try {
      const puter = await getPuter();
      if (!puter.auth.isSignedIn()) {
        if (!isMounted || isMounted()) {
          setUser(null);
        }
        return;
      }

      const currentUser = await puter.auth.getUser();
      if (!isMounted || isMounted()) {
        setUser(currentUser);
      }
    } catch {
      // Treat 401/expired tokens as signed out during background session checks
      if (!isMounted || isMounted()) {
        setUser(null);
      }
    } finally {
      if (!isMounted || isMounted()) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    void checkSession(() => active);
    return () => {
      active = false;
    };
  }, [checkSession]);

  const refreshAuth = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    await checkSession();
  }, [checkSession]);

  const signIn = useCallback(async (): Promise<boolean> => {
    setError(null);
    setIsLoading(true);

    try {
      const puter = await getPuter();
      await puter.auth.signIn();

      if (puter.auth.isSignedIn()) {
        const currentUser = await puter.auth.getUser();
        setUser(currentUser);
        return true;
      }

      setUser(null);
      return false;
    } catch (err) {
      setError(formatAuthError(err));
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setError(null);
    try {
      const puter = await getPuter();
      puter.auth.signOut();
    } finally {
      setUser(null);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value = useMemo<PuterAuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      error,
      signIn,
      signOut,
      refreshAuth,
      clearError,
    }),
    [user, isLoading, error, signIn, signOut, refreshAuth, clearError],
  );

  return (
    <PuterAuthContext.Provider value={value}>
      {children}
    </PuterAuthContext.Provider>
  );
}

export function usePuterAuth(): PuterAuthContextValue {
  const context = useContext(PuterAuthContext);
  if (!context) {
    throw new Error("usePuterAuth must be used within a PuterAuthProvider.");
  }
  return context;
}
