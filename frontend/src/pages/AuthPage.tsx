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
  const [showPassword, setShowPassword] = useState(false);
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
<<<<<<< HEAD
          <h1>Question Paper Generator</h1>
=======
          <h1>ExamForge</h1>
          <p className="auth-subtitle">Create question papers from your own study materials.</p>
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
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

<<<<<<< HEAD
          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <div className="password-input-wrapper">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••••••"
                required
              />
              <button
                className="password-visibility-btn"
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {showPassword ? (
                    <>
                      <path d="M3 3l18 18" />
                      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                      <path d="M9.9 5.2A11 11 0 0 1 12 5c5 0 9 4.5 10 7a11.8 11.8 0 0 1-3 4.2" />
                      <path d="M6.2 6.2A12.6 12.6 0 0 0 2 12c1 2.5 5 7 10 7a10.7 10.7 0 0 0 4-.8" />
                    </>
                  ) : (
                    <>
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  )}
                </svg>
              </button>
            </div>
          </div>
=======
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
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad

          {isSignup && (
            <label className="field">
              <span>Account Role</span>
              <select value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="faculty">Faculty</option>
                <option value="reviewer">Reviewer</option>
              </select>
            </label>
          )}

          {error && <p className="form-message is-error" role="alert">{error}</p>}

          <button className="button button-primary auth-submit-btn" disabled={isSubmitting}>
            {isSubmitting
              ? isSignup ? "Creating account..." : "Signing in..."
              : isSignup ? "Create account" : "Sign in"}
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
