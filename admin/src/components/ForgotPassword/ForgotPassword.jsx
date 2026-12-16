"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Lock, Mail, MailCheck } from "lucide-react";
import { useForgotPassword } from "@/src/hooks/auth/useAuthMutations";
import "./ForgotPassword.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Logo({ tone = "dark", size = 56 }) {
  return (
    <div className={`fp-logo fp-logo--${tone}`}>
      <Image
        src="/images/flogo.png"
        alt="Futuristic Coders logo"
        width={size}
        height={size}
        className="fp-logo__mark"
        priority
      />
      <div className="fp-logo__text">
        <span className="fp-logo__name">
          Futuristic <span className="fp-logo__accent">Coders</span>
        </span>
        <span className="fp-logo__sub">Admin Portal</span>
      </div>
    </div>
  );
}

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [sentTo, setSentTo] = useState("");

  const forgotMutation = useForgotPassword();

  const loading = forgotMutation.isPending;
  const serverError =
    forgotMutation.error?.response?.data?.message ||
    forgotMutation.error?.message ||
    "";

  function handleSubmit(event) {
    event.preventDefault();

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setFieldError("Enter your email address.");
      return;
    }

    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setFieldError("Enter a valid email address.");
      return;
    }

    setFieldError("");
    forgotMutation.reset();

    forgotMutation.mutate(
      { email: cleanEmail },
      { onSuccess: () => setSentTo(cleanEmail) },
    );
  }

  function handleUseAnotherEmail() {
    setSentTo("");
    forgotMutation.reset();
  }

  const error = fieldError || serverError;

  return (
    <main className="fp">
      {/* ---------- Background ---------- */}
      <div className="fp-hero" aria-hidden="true">
        <Image
          src="/images/hero.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="fp-hero__img"
        />
      </div>

      {/* ---------- Left: showcase ---------- */}
      <section className="fp-showcase">
        <div className="fp-secure-pill">
          <Lock size={16} aria-hidden="true" />
          Secure Access
        </div>

        <header>
          <Logo tone="light" size={80} />
        </header>

        <div className="fp-showcase__body">
          <h2 className="fp-headline">
            <span className="fp-headline__line">Get back to your</span>
            <span className="fp-headline__line fp-headline__line--accent">
              academy
            </span>
            <span className="fp-headline__line">workspace</span>
          </h2>

          <p className="fp-lede">
            We will email you a secure link to choose a new password, so you can
            return to your students, programs and payments.
          </p>
        </div>

        <footer className="fp-showcase__footer">
          <span className="fp-showcase__rule" aria-hidden="true" />
          Empowering the next generation of creators.
        </footer>
      </section>

      {/* ---------- Right: card ---------- */}
      <section className="fp-auth" aria-label="Forgot password">
        <div className="fp-card">
          <Logo tone="dark" size={54} />

          {sentTo ? (
            <div className="fp-sent" role="status">
              <span className="fp-sent__icon" aria-hidden="true">
                <MailCheck size={34} strokeWidth={1.8} />
              </span>

              <div>
                <h1 className="fp-card__title">Check your email</h1>
                <p className="fp-card__subtitle">
                  If an account exists for <strong>{sentTo}</strong>, we have
                  sent a link to reset your password. It expires in 30 minutes.
                </p>
              </div>

              <p className="fp-hint">
                Nothing in your inbox? Check your spam folder.
              </p>

              <button
                type="button"
                className="fp-btn fp-btn--outline"
                onClick={handleUseAnotherEmail}
              >
                Use a different email
              </button>
            </div>
          ) : (
            <>
              <div>
                <h1 className="fp-card__title">Forgot your password?</h1>
                <p className="fp-card__subtitle">
                  Enter your email and we will send you a link to reset it
                </p>
              </div>

              <form className="fp-form" onSubmit={handleSubmit} noValidate>
                <div className="fp-field">
                  <label className="fp-field__label" htmlFor="fp-email">
                    Email address
                  </label>
                  <div
                    className={`fp-field__control ${
                      fieldError ? "fp-field__control--error" : ""
                    }`}
                  >
                    <Mail
                      className="fp-field__icon"
                      size={22}
                      aria-hidden="true"
                    />
                    <input
                      id="fp-email"
                      name="email"
                      type="email"
                      className="fp-field__input"
                      placeholder="admin@futuristic-coders.co.ke"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldError) setFieldError("");
                      }}
                      aria-invalid={Boolean(fieldError)}
                      disabled={loading}
                      autoFocus
                    />
                  </div>
                </div>

                {error && (
                  <p className="fp-form__error" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="fp-btn fp-btn--primary"
                  disabled={loading}
                >
                  {loading ? "Sending link…" : "Send reset link"}
                  {!loading && <ArrowRight size={20} aria-hidden="true" />}
                </button>
              </form>
            </>
          )}

          <Link href="/signin" className="fp-back">
            <ArrowLeft size={18} aria-hidden="true" />
            Back to sign in
          </Link>
        </div>
      </section>
    </main>
  );
}