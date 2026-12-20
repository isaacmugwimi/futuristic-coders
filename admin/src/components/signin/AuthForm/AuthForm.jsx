import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FcGoogle } from "react-icons/fc";
import { Mail, Lock, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useLogin } from "@/src/hooks/auth/useAuthMutations";
import "./AuthForm.css";

export default function AuthForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const loginMutation = useLogin();

  const loading = loginMutation.isPending;
  const error =
    loginMutation.error?.response?.data?.message ||
    loginMutation.error?.message ||
    "";

  async function handleSubmit(event) {
    event.preventDefault();
    loginMutation.reset();

    try {
      await loginMutation.mutateAsync({
        email: email.trim(),
        password,
        remember,
      });
      router.push("/dashboard");
    } catch (err) {
      // The mutation exposes the error to the form.
      console.error(
        "Login failed:",
        err.response?.data?.message || err.message,
      );
    }
  }

  function handleGoogle() {
    // TODO: wire to your provider, e.g. signIn("google") with NextAuth
    console.log("Continue with Google");
  }

  return (
    <section className="auth" aria-label="Sign in">
      <div className="auth__inner">
        <div className="auth__logo">
          <span className="auth__logo-tile">
            <Image
              src="/images/flogo.png"
              alt="Futuristic Coders logo"
              width={38}
              height={38}
              priority
            />
          </span>
          <div>
            <p className="auth__brand">Futuristic Coders</p>
            <p className="auth__brand-sub">Admin portal</p>
          </div>
        </div>

        <h2 className="auth__title">Welcome back</h2>
        <p className="auth__subtitle">Sign in to run your academy.</p>

        <form className="auth__form" onSubmit={handleSubmit} noValidate>
          <div className="auth__field">
            <label htmlFor="email">Email address</label>
            <div className="auth__control">
              <Mail size={20} aria-hidden="true" />
              <input
                id="email"
                name="email"
                type="email"
                placeholder="admin@futuristic-coders.co.ke"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="auth__field">
            <label htmlFor="password">Password</label>
            <div className="auth__control">
              <Lock size={20} aria-hidden="true" />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="auth__toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <div className="auth__row">
            <label className="auth__check">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>Keep me signed in</span>
            </label>
            <Link href="/forgot-password" className="auth__link">
              Forgot password?
            </Link>
          </div>

          {error && (
            <p className="auth__error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="auth__btn auth__btn--primary"
            disabled={loading}
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>

          <div className="auth__divider">
            <span>or</span>
          </div>

          <button
            type="button"
            className="auth__btn auth__btn--outline"
            onClick={handleGoogle}
          >
            <FcGoogle size={22} />
            Sign in with Google
          </button>
        </form>

        <p className="auth__note">
          <ShieldCheck size={20} aria-hidden="true" />
          Staff accounts only. Ask an administrator if you need access.
        </p>
      </div>
    </section>
  );
}
