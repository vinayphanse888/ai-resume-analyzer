import type { ReactNode } from "react";
import {
  AlertCircle,
  Cloud,
  Loader2,
  Lock,
  LogIn,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { usePuterAuth } from "~/context/PuterAuthContext";

const BENEFITS = [
  {
    icon: Cloud,
    title: "Private Cloud Storage",
    description:
      "Resumes and analysis reports stay saved inside your personal Puter account.",
  },
  {
    icon: Sparkles,
    title: "Zero-Config AI Analysis",
    description:
      "Run ATS scoring and tailored resume feedback directly via Puter.js AI.",
  },
  {
    icon: ShieldCheck,
    title: "Session Controlled",
    description:
      "You control access and can sign out or switch accounts at any time.",
  },
];

export function AuthGuard({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading, error, signIn, clearError } =
    usePuterAuth();

  if (isLoading && !user) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
          Connecting to Puter
        </h2>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          Checking your authentication status...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="mx-auto w-full max-w-3xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs sm:p-10 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Lock className="h-7 w-7" />
            </div>

            <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Sign in with Puter to Continue
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Connect your Puter account to upload resumes, store files
              securely, and run AI-powered ATS evaluations against target job
              descriptions.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 flex w-full max-w-lg items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-left text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="flex-1">
                  <p className="font-medium">{error}</p>
                </div>
                <button
                  type="button"
                  onClick={clearError}
                  className="cursor-pointer font-medium underline underline-offset-2 hover:opacity-80"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="mt-6">
              <button
                type="button"
                onClick={() => void signIn()}
                disabled={isLoading}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                <span>
                  {isLoading ? "Signing in..." : "Sign in with Puter"}
                </span>
              </button>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 border-t border-slate-200/80 pt-8 sm:grid-cols-3 dark:border-slate-800/80">
            {BENEFITS.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={benefit.title}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800/80 dark:bg-slate-950/40"
                >
                  <Icon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  <h2 className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {benefit.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {benefit.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
