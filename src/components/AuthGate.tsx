import { useState, type ReactNode } from "react";
import { signInWithGoogle, submitAccessRequest } from "../lib/auth";
import { useAuth } from "../lib/authContext";

type Props = {
  children: ReactNode;
};

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

function Spinner() {
  return (
    <div className="flex min-h-[60svh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <span className="loading loading-spinner loading-lg" />
        <span className="eyebrow">Loading workspace…</span>
      </div>
    </div>
  );
}

export default function AuthGate({ children }: Props) {
  const GATE_LOG = "[authgate]";
  const status = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accessCode, setAccessCode] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);

  console.log(`${GATE_LOG} AuthGate render → status.state = ${status.state}`);

  async function handleSignIn() {
    console.log(
      `${GATE_LOG} handleSignIn() clicked — calling signInWithGoogle()`,
    );
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle();
      console.log(
        `${GATE_LOG} signInWithGoogle resolved — awaiting auth state change`,
      );
    } catch (e) {
      console.error(`${GATE_LOG} handleSignIn() caught error:`, e);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function handleRequestAccess() {
    console.log(
      `${GATE_LOG} handleRequestAccess() — status.state = ${status.state}`,
    );
    if (status.state !== "rejected") return;
    const email = status.user.email ?? "unknown";
    const uid = status.user.uid;
    console.log(
      `${GATE_LOG} submitting access request for email=${email}, uid=${uid}`,
    );
    setRequesting(true);
    setError(null);
    try {
      const code = await submitAccessRequest(
        email,
        uid,
        status.user.displayName ?? "",
        status.user.photoURL ?? "",
      );
      console.log(`${GATE_LOG} access request submitted, showing code=${code}`);
      setAccessCode(code);
    } catch (e) {
      console.error(`${GATE_LOG} handleRequestAccess() failed:`, e);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRequesting(false);
    }
  }

  if (status.state === "loading") {
    console.log(`${GATE_LOG} rendering loading spinner`);
    return <Spinner />;
  }
  if (status.state === "signed-out")
    console.log(`${GATE_LOG} rendering login screen`);
  if (status.state === "rejected")
    console.log(`${GATE_LOG} rendering rejected screen`);
  if (status.state === "authorized")
    console.log(`${GATE_LOG} authorized → rendering dashboard`);

  if (status.state === "signed-out") {
    return (
      <div className="grid min-h-[60svh] place-items-center px-4">
        <div className="w-full max-w-sm">
          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body items-center text-center">
              <div className="hazard-stripes h-2 w-14 mb-3" aria-hidden />
              <h1 className="text-3xl font-semibold">Meganinho</h1>
              <p className="eyebrow mt-1">ERTA · FS26 · Build Console</p>
              <p className="mt-4 text-sm text-base-content/60">
                Sign in with your team Google account to access the build
                dashboard.
              </p>
              {error && (
                <div className="alert alert-error py-2 text-sm w-full">
                  <span>{error}</span>
                </div>
              )}
              <button
                className="btn btn-neutral mt-2 w-full gap-2"
                onClick={handleSignIn}
                disabled={busy}
              >
                {busy ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : (
                  <GoogleIcon />
                )}
                Continue with Google
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status.state === "rejected") {
    return (
      <div className="grid min-h-[60svh] place-items-center px-4">
        <div className="w-full max-w-md">
          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body text-center">
              <h1 className="text-2xl font-semibold">Account not authorized</h1>
              <p className="mt-2 text-sm text-base-content/60">
                You&apos;re signed in as{" "}
                <span className="font-mono">{status.user.email}</span>, but this
                account hasn&apos;t been added to the team roster yet.
              </p>

              {accessCode ? (
                <div className="mt-4 rounded-box border border-primary/40 bg-primary/10 p-4">
                  <div className="eyebrow mb-1">Your access code</div>
                  <div className="font-mono text-3xl font-semibold tracking-widest text-primary">
                    {accessCode}
                  </div>
                  <p className="mt-2 text-xs text-base-content/60">
                    Contact an admin and give them this code so they can find
                    your account and approve it.
                  </p>
                </div>
              ) : (
                <div className="mt-4">
                  <button
                    className="btn btn-primary w-full"
                    onClick={handleRequestAccess}
                    disabled={requesting}
                  >
                    {requesting && (
                      <span className="loading loading-spinner loading-sm" />
                    )}
                    Request access
                  </button>
                  {error && (
                    <div className="alert alert-error py-2 text-sm mt-2">
                      <span>{error}</span>
                    </div>
                  )}
                </div>
              )}

              <button
                className="btn btn-ghost btn-sm mt-4"
                onClick={() => signInWithGoogle().catch(() => {})}
              >
                Switch account
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
