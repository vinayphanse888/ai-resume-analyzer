import { useCallback, useEffect, useState } from "react";
import {
  FileSearch,
  History,
  Loader2,
  LogIn,
  LogOut,
  Sparkles,
  User,
} from "lucide-react";
import { Link, NavLink } from "react-router";
import { usePuterAuth } from "~/context/PuterAuthContext";
import {
  getAnalysisRecordCount,
  RESUME_HISTORY_UPDATED_EVENT,
} from "~/lib/puter";

export function Navbar() {
  const { user, isAuthenticated, isLoading, signIn, signOut } = usePuterAuth();
  const [historyCount, setHistoryCount] = useState<number | null>(null);

  const loadHistoryCount = useCallback(async () => {
    if (!isAuthenticated) {
      setHistoryCount(null);
      return;
    }

    try {
      const count = await getAnalysisRecordCount();
      setHistoryCount(count);
    } catch {
      // Ignore transient count fetch errors in the navbar
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadHistoryCount();
  }, [loadHistoryCount]);

  useEffect(() => {
    const handleHistoryUpdate = () => {
      void loadHistoryCount();
    };

    window.addEventListener(RESUME_HISTORY_UPDATED_EVENT, handleHistoryUpdate);
    return () => {
      window.removeEventListener(
        RESUME_HISTORY_UPDATED_EVENT,
        handleHistoryUpdate,
      );
    };
  }, [loadHistoryCount]);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/80 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/80 print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-90"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <FileSearch className="h-5 w-5" />
            </div>
            <span className="hidden text-base font-semibold tracking-tight text-slate-900 sm:inline dark:text-white">
              AI Resume Analyzer
            </span>
          </Link>

          <nav className="flex items-center gap-1" aria-label="Main navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white"
                }`
              }
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Analyzer</span>
            </NavLink>

            <NavLink
              to="/history"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white"
                }`
              }
            >
              <History className="h-3.5 w-3.5" />
              <span>History</span>
              {isAuthenticated && historyCount !== null && (
                <span className="ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {historyCount}
                </span>
              )}
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {isLoading && !user ? (
            <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-100/80 px-3 py-1.5 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Checking session...
            </span>
          ) : isAuthenticated && user ? (
            <>
              <div
                className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-100/80 px-3 py-1.5 text-xs font-medium text-slate-700 sm:inline-flex dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                title={`Signed in as ${user.username}`}
              >
                <User className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span className="max-w-[140px] truncate">{user.username}</span>
              </div>

              <button
                type="button"
                onClick={() => void signOut()}
                disabled={isLoading}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void signIn()}
              disabled={isLoading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogIn className="h-3.5 w-3.5" />
              )}
              <span>{isLoading ? "Signing in..." : "Sign in with Puter"}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
