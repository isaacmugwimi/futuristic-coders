"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useResetPassword } from "@/src/hooks/auth/useAuthMutations";
import "./ResetForm.css";

// Matches the backend rule in resetPasswordService.
const MIN_LENGTH = 8;

const STRENGTH_LABELS = ["", "Weak", "Fair", "Good", "Strong"];

/* Feedback only. The backend requires 8+ characters; the rest nudges people toward better ones. */
function getStrength(password) {
  if (!password) return 0;
  if (password.length < MIN_LENGTH) return 1;

  let level = 1;
  if (password.length >= 12) level += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) level += 1;
  if (/\d/.test(password)) level += 1;
  if (/[^A-Za-z0-9]/.test(password)) level += 1;

  return Math.min(4, level);
}

export default function ResetForm({ onStageChange }) {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({ password: "", confirm: "" });
  const [done, setDone] = useState(false);
  const [expired, setExpired] = useState(false);

  const resetMutation = useResetPassword();

  const loading = resetMutation.isPending;
  const invalid = !token || expired;
  const serverMessage =
    resetMutation.error?.response?.data?.message ||
    resetMutation.error?.message ||
    "";

  // Tell the steps panel on the right which stage we are in.
  useEffect(() => {
    onStageChange?.(done ? "done" : invalid ? "invalid" : "form");
  }, [done, invalid, onStageChange]);

  const strength = getStrength(password);
  const passwordsMatch = confirm.length > 0 && confirm === password;

  function handleSubmit(event) {
    event.preventDefault();

    const next = { password: "", confirm: "" };

    if (password.length < MIN_LENGTH) {
      next.password = "Password must be at least 8 characters long.";
    }

    if (!confirm) {
      next.confirm = "Confirm your new password.";
    } else if (confirm !== password) {
      next.confirm = "Passwords do not match.";
    }

    if (next.password || next.confirm) {
      setErrors(next);
      return;
    }

    setErrors({ password: "", confirm: "" });
    resetMutation.reset();

    resetMutation.mutate(
      { token, password },
      {
        onSuccess: () => setDone(true),
        onError: (err) => {
          // The backend answers 400 when the link is invalid, expired or already used.
          if (err?.response?.status === 400) setExpired(true);
        },
      },
    );
  }

  const invalidMessage = expired
    ? serverMessage || "This reset link is invalid or has expired."
    : "This reset link is incomplete. Open the link from your email again, or request a new one.";

  return (
    <section className="rp-auth" aria-label="Reset password">
      <div className="rp-card">
        <div className="rp-logo">
          <span className="rp-logo__tile">
            <Image
              src="/images/flogo.png"
              alt="Futuristic Coders logo"
              width={38}
              height={38}
              priority
            />
          </span>
          <div>
            <p className="rp-logo__brand">Futuristic Coders</p>
            <p className="rp-logo__sub">Admin portal</p>
          </div>
        </div>

        {done ? (
          /* ---------- Success ---------- */
          <div className="rp-state" role="status">
            <span className="rp-state__icon rp-state__icon--ok" aria-hidden="true">
              <ShieldCheck size={30} strokeWidth={1.8} />
            </span>

            <div>
              <h1 className="rp-title">Password updated</h1>
              <p className="rp-subtitle">
                Your password has been reset. You can now sign in with your new
                password.
              </p>
            </div>

            <Link href="/signin" className="rp-btn rp-btn--primary">
              Go to sign in
            </Link>
          </div>
        ) : invalid ? (
          /* ---------- Missing, expired or used link ---------- */
          <div className="rp-state" role="alert">
            <span className="rp-state__icon rp-state__icon--bad" aria-hidden="true">
              <ShieldAlert size={30} strokeWidth={1.8} />
            </span>

            <div>
              <h1 className="rp-title">Link not valid</h1>
              <p className="rp-subtitle">{invalidMessage}</p>
            </div>

            <Link href="/forgot-password" className="rp-btn rp-btn--primary">
              Request a new link
            </Link>

            <Link href="/signin" className="rp-back">
              <ArrowLeft size={18} aria-hidden="true" />
              Back to sign in
            </Link>
          </div>
        ) : (
          /* ---------- Form ---------- */
          <>
            <div>
              <h1 className="rp-title">Choose a new password</h1>
              <p className="rp-subtitle">
                Pick something strong. You will use it to sign in from now on.
              </p>
            </div>

            <form className="rp-form" onSubmit={handleSubmit} noValidate>
              <div className="rp-field">
                <label htmlFor="rp-password">New password</label>
                <div
                  className={`rp-control ${
                    errors.password ? "rp-control--error" : ""
                  }`}
                >
                  <Lock size={20} aria-hidden="true" />
                  <input
                    id="rp-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) {
                        setErrors((prev) => ({ ...prev, password: "" }));
                      }
                    }}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby="rp-password-help"
                    disabled={loading}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="rp-toggle"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>

                <div id="rp-password-help" className="rp-help">
                  {errors.password ? (
                    <p className="rp-field-error">{errors.password}</p>
                  ) : password ? (
                    <div className="rp-meter" data-level={strength}>
                      <span className="rp-meter__bars" aria-hidden="true">
                        {[1, 2, 3, 4].map((n) => (
                          <span
                            key={n}
                            className={`rp-meter__bar${
                              n <= strength ? " rp-meter__bar--on" : ""
                            }`}
                          />
                        ))}
                      </span>
                      <span className="rp-meter__label" aria-live="polite">
                        {STRENGTH_LABELS[strength]}
                      </span>
                    </div>
                  ) : (
                    <p className="rp-hint">Use 8 or more characters.</p>
                  )}
                </div>
              </div>

              <div className="rp-field">
                <label htmlFor="rp-confirm">Confirm password</label>
                <div
                  className={`rp-control ${
                    errors.confirm ? "rp-control--error" : ""
                  }`}
                >
                  <Lock size={20} aria-hidden="true" />
                  <input
                    id="rp-confirm"
                    name="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => {
                      setConfirm(e.target.value);
                      if (errors.confirm) {
                        setErrors((prev) => ({ ...prev, confirm: "" }));
                      }
                    }}
                    aria-invalid={Boolean(errors.confirm)}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="rp-toggle"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={
                      showConfirm ? "Hide confirmation" : "Show confirmation"
                    }
                    aria-pressed={showConfirm}
                  >
                    {showConfirm ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>

                {errors.confirm ? (
                  <p className="rp-field-error">{errors.confirm}</p>
                ) : passwordsMatch ? (
                  <p className="rp-match">
                    <Check size={15} strokeWidth={3} aria-hidden="true" />
                    Passwords match
                  </p>
                ) : null}
              </div>

              {serverMessage && !expired && (
                <p className="rp-error" role="alert">
                  {serverMessage}
                </p>
              )}

              <button
                type="submit"
                className="rp-btn rp-btn--primary"
                disabled={loading}
              >
                {loading ? "Updating password…" : "Reset password"}
              </button>
            </form>

            <Link href="/signin" className="rp-back">
              <ArrowLeft size={18} aria-hidden="true" />
              Back to sign in
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
