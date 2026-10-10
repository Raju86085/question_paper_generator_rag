import { FormEvent, useState } from "react";
import { ApiError } from "../api/client";
import { login, signup } from "../api/auth";

interface AuthPageProps {
  onAuthenticated: (token: string) => void;
}

export function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("faculty");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const result = isSignup ? await signup(email, password, role) : await login(email, password);
      onAuthenticated(result.access_token);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Authentication failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-backdrop-decor" aria-hidden="true" />
      <section className="auth-card">
        <div className="auth-header">
          <div className="auth-logo-badge">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
            </svg>
          </div>
          <h1>ExamForge</h1>
          <p className="auth-subtitle">Create question papers from your own study materials.</p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${!isSignup ? "is-active" : ""}`}
            onClick={() => { setIsSignup(false); setError(null); }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab ${isSignup ? "is-active" : ""}`}
            onClick={() => { setIsSignup(true); setError(null); }}
          >
            Create Account
          </button>
        </div>

        <form className="auth-form" onSubmit={submit}>
          <label className="field">
            <span>Email Address</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="faculty@university.edu"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              minLength={isSignup ? 8 : undefined}
              autoComplete={isSignup ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••••••"
              required
            />
          </label>

          {isSignup && (
            <label className="field">
              <span>Account Role</span>
              <select value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="faculty">Faculty (Create & Assemble)</option>
                <option value="reviewer">Reviewer (Approve & Validate)</option>
              </select>
            </label>
          )}

          {error && <p className="form-message is-error" role="alert">{error}</p>}

          <button className="button button-primary auth-submit-btn" disabled={isSubmitting}>
            {isSubmitting ? "Authenticating..." : isSignup ? "Create Account" : "Sign In to Workspace"}
          </button>
        </form>

        <div className="auth-footer-hint">
          <p>
            {isSignup
              ? "Already have an account?"
              : "Don't have an account yet?"}{" "}
            <button
              className="text-link-btn"
              type="button"
              onClick={() => { setIsSignup(!isSignup); setError(null); }}
            >
              {isSignup ? "Sign In" : "Sign Up"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
