"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Mail, MailCheck } from "lucide-react";
import { useForgotPassword } from "@/src/hooks/auth/useAuthMutations";
import "./ForgotForm.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotForm({ onStageChange }) {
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
      {
        onSuccess: () => {
          setSentTo(cleanEmail);
          onStageChange?.("sent");
        },
      },
    );
  }

  function handleUseAnotherEmail() {
    setSentTo("");
    forgotMutation.reset();
    onStageChange?.("email");
  }

  const error = fieldError || serverError;

  return (
    <section className="fp-auth" aria-label="Forgot password">
      <div className="fp-card">
        <div className="fp-logo">
          <span className="fp-logo__tile">
            <Image
              src="/images/flogo.png"
              alt="Futuristic Coders logo"
              width={38}
              height={38}
              priority
            />
          </span>
          <div>
            <p className="fp-logo__brand">Futuristic Coders</p>
            <p className="fp-logo__sub">Admin portal</p>
          </div>
        </div>

        {sentTo ? (
          <div className="fp-sent" role="status">
            <span className="fp-sent__icon" aria-hidden="true">
              <MailCheck size={30} strokeWidth={1.8} />
            </span>

            <div>
              <h1 className="fp-title">Check your email</h1>
              <p className="fp-subtitle">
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
              <h1 className="fp-title">Forgot your password?</h1>
              <p className="fp-subtitle">
                Enter your email and we will send you a link to reset it.
              </p>
            </div>

            <form className="fp-form" onSubmit={handleSubmit} noValidate>
              <div className="fp-field">
                <label htmlFor="fp-email">Email address</label>
                <div
                  className={`fp-control ${
                    fieldError ? "fp-control--error" : ""
                  }`}
                >
                  <Mail size={20} aria-hidden="true" />
                  <input
                    id="fp-email"
                    name="email"
                    type="email"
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
                <p className="fp-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="fp-btn fp-btn--primary"
                disabled={loading}
              >
                {loading ? "Sending link…" : "Send reset link"}
              </button>
            </form>
          </>
        )}

        <Link href="/" className="fp-back">
          <ArrowLeft size={18} aria-hidden="true" />
          Back to sign in
        </Link>
      </div>
    </section>
  );
}
