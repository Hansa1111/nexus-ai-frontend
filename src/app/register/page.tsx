"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { AuthShowcasePanel } from "@/components/auth/AuthShowcasePanel";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { GlowButton } from "@/components/ui/GlowButton";
import { SPRING_TRANSITION } from "@/components/ui/MotionPrimitives";
import { hasStoredAuthToken, useAuthStore } from "@/store/useAuthStore";

const OBSIDIAN_INPUT_CLASS =
  "w-full rounded-xl border border-white/[0.09] bg-white/[0.03] py-2.5 pl-11 pr-3.5 text-sm text-zinc-100 placeholder:text-zinc-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-md transition-all duration-200 hover:border-white/[0.15] focus:border-indigo-400/50 focus:bg-white/[0.05] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/25 focus:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_24px_-6px_rgba(99,102,241,0.5)]";

export default function RegisterPage() {
  const router = useRouter();
  const { register, user, token, isAuthenticated, isLoading } = useAuthStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState(0);

  useEffect(() => {
    router.prefetch("/dashboard");
    router.prefetch("/");
    router.prefetch("/login");
  }, [router]);

  useEffect(() => {
    if (token && user && isAuthenticated && hasStoredAuthToken()) {
      router.replace("/dashboard");
    }
  }, [token, user, isAuthenticated, router]);

  const triggerError = (msg: string) => {
    setFormError(msg);
    setShakeCount((prev) => prev + 1);
    toast.error(msg);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      triggerError("Name must be at least 2 characters.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      triggerError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      triggerError("Password must be at least 8 characters long.");
      return;
    }

    try {
      await register({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });
      router.replace("/dashboard");
      toast.success("Account created! Welcome to NexusAI.");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to create account right now";
      triggerError(message);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#030305] text-white selection:bg-[#6366F1]/35 selection:text-indigo-200">
      {/* Full-Viewport Architectural Background Depth: Nebula Washes + Edge-Masked Dot Matrix */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_42%_at_50%_0%,rgba(99,102,241,0.14)_0%,rgba(59,130,246,0.05)_48%,transparent_82%),radial-gradient(48%_52%_at_72%_52%,rgba(99,102,241,0.14)_0%,rgba(139,92,246,0.08)_42%,transparent_78%)]"
      />
      <div
        aria-hidden="true"
        style={{
          maskImage:
            "radial-gradient(ellipse 80% 75% at 50% 50%, black 40%, transparent 95%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 75% at 50% 50%, black 40%, transparent 95%)",
        }}
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:28px_28px]"
      />

      {/* Top Header Bar Aligned to max-w-6xl Grid */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-8 pt-8 lg:px-12">
        <GlowButton
          href="/"
          variant="glass"
          className="gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-300"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
          <span>Back to Home</span>
        </GlowButton>

        <div className="inline-flex items-center gap-2 text-xs text-zinc-400">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/75 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
          </span>
          <span>System Operational</span>
        </div>
      </header>

      {/* Seamless Borderless Widescreen Stage */}
      <main className="relative z-10 mx-auto my-auto w-full py-8">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.988 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={SPRING_TRANSITION}
          className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 px-8 lg:grid-cols-12 lg:px-12"
        >
          {/* Left Half: Auth Form Directly Inside the Unified Stage */}
          <div className="mx-auto w-full max-w-md lg:col-span-6 lg:mx-0 lg:pr-4">
            <div className="mb-7">
              <BrandLogo size="lg" tone="light" className="mb-5" />
              <h1 className="bg-gradient-to-b from-white to-zinc-300 bg-clip-text text-3xl font-semibold tracking-tight text-transparent">
                Create your NexusAI account
              </h1>
              <p className="mt-2 text-sm text-zinc-400">
                Launch collaborative boards and AI sprint planning in seconds.
              </p>
            </div>

            <motion.div
              key={shakeCount}
              animate={
                shakeCount > 0 ? { x: [0, -9, 9, -6, 6, -3, 3, 0] } : { x: 0 }
              }
              transition={{ duration: 0.42, ease: "easeInOut" }}
            >
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="register-name"
                    className="mb-1.5 block text-xs font-medium text-zinc-300"
                  >
                    Full Name
                  </label>
                  <div className="group relative">
                    <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-zinc-400 transition-colors group-focus-within:text-indigo-400" />
                    <input
                      id="register-name"
                      type="text"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className={OBSIDIAN_INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="register-email"
                    className="mb-1.5 block text-xs font-medium text-zinc-300"
                  >
                    Work Email
                  </label>
                  <div className="group relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-zinc-400 transition-colors group-focus-within:text-indigo-400" />
                    <input
                      id="register-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@company.com"
                      className={OBSIDIAN_INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="register-password"
                      className="block text-xs font-medium text-zinc-300"
                    >
                      Password
                    </label>
                    <span className="font-mono text-[10px] text-zinc-500">
                      min 8 chars
                    </span>
                  </div>
                  <div className="group relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-zinc-400 transition-colors group-focus-within:text-indigo-400" />
                    <input
                      id="register-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className={`${OBSIDIAN_INPUT_CLASS} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 z-10 -translate-y-1/2 text-zinc-400 transition-colors hover:text-zinc-200"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {formError && (
                    <motion.div
                      key={formError}
                      initial={{ opacity: 0, y: -6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2 }}
                      role="alert"
                      className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/12 px-3 py-2.5 text-xs text-rose-300"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                      <span>{formError}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <GlowButton
                  type="submit"
                  disabled={isLoading}
                  variant="primary"
                  className="mt-2 w-full rounded-xl px-4 py-2.5 text-sm font-semibold"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Account</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </>
                  )}
                </GlowButton>
              </form>

              <p className="mt-6 text-center text-xs text-zinc-400 lg:text-left">
                Already have an account?{" "}
                <Link
                  href="/login"
                  prefetch={true}
                  className="group inline-flex items-center gap-1 font-medium text-indigo-400 transition-colors hover:text-indigo-300"
                >
                  <span>Sign in</span>
                  <span className="transition-transform duration-200 group-hover:translate-x-0.5">
                    →
                  </span>
                </Link>
              </p>
            </motion.div>
          </div>

          {/* Right Half: Edge-Melted 3D Cube Floating Inside the Same Stage */}
          <div className="lg:col-span-6">
            <AuthShowcasePanel mode="register" />
          </div>
        </motion.div>
      </main>

      {/* Aligned Bottom Bar */}
      <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-8 pb-7 text-[11px] text-zinc-500 lg:px-12">
        <span>NexusAI • Secure Workspace Access</span>
        <span className="inline-flex items-center gap-1.5 text-zinc-500">
          <Lock className="h-3 w-3 text-zinc-500" />
          <span>End-to-End Encrypted</span>
        </span>
      </footer>
    </div>
  );
}
