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
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { AuthShowcasePanel } from "@/components/auth/AuthShowcasePanel";
import { SPRING_TRANSITION } from "@/components/ui/MotionPrimitives";
import { hasStoredAuthToken, useAuthStore } from "@/store/useAuthStore";

const OBSIDIAN_INPUT_CLASS =
  "w-full rounded-xl border border-white/10 bg-[#07070B]/85 py-2.5 pl-11 pr-3.5 text-sm text-zinc-100 placeholder:text-zinc-500 transition-all duration-200 focus:border-[#6366F1] focus:bg-[#0B0B12] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/30 focus:shadow-[0_0_24px_-6px_rgba(99,102,241,0.55)]";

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
    <div className="grid min-h-screen bg-[#030305] text-white selection:bg-[#6366F1]/35 selection:text-indigo-200 lg:grid-cols-2">
      {/* Left Column: Frosted Obsidian Glass Auth Form */}
      <div className="relative flex flex-col justify-between overflow-hidden px-5 py-8 sm:px-10">
        {/* Ambient Radial Mesh Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_45%_at_30%_15%,rgba(99,102,241,0.16)_0%,rgba(168,85,247,0.06)_45%,transparent_80%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-dot-grid opacity-30"
        />

        {/* Top Utility Bar */}
        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-400 backdrop-blur-xl transition-colors hover:border-white/20 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>

          <Link
            href="/login"
            className="text-xs font-medium text-zinc-400 transition-colors hover:text-indigo-300"
          >
            Already have an account?
          </Link>
        </div>

        {/* Centered Frosted Glass Form Card */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={SPRING_TRANSITION}
          className="relative z-10 mx-auto my-auto w-full max-w-md py-8"
        >
          <div className="mb-7">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#6366F1]/20 ring-1 ring-[#6366F1]/50 shadow-[0_0_28px_-4px_rgba(99,102,241,0.75)]">
              <Sparkles className="h-5 w-5 text-indigo-300" />
            </div>
            <h1 className="bg-gradient-to-b from-white to-zinc-300 bg-clip-text text-2xl font-semibold tracking-tight text-transparent">
              Create your NexusAI account
            </h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              Launch collaborative boards and Gemini AI sprint planning in
              seconds.
            </p>
          </div>

          <motion.div
            key={shakeCount}
            animate={
              shakeCount > 0 ? { x: [0, -9, 9, -6, 6, -3, 3, 0] } : { x: 0 }
            }
            transition={{ duration: 0.42, ease: "easeInOut" }}
            className="rounded-2xl border border-white/10 bg-zinc-900/50 p-6 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:p-7"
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
                  <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500 transition-colors group-focus-within:text-indigo-400" />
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
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500 transition-colors group-focus-within:text-indigo-400" />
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
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500 transition-colors group-focus-within:text-indigo-400" />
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition-colors hover:text-zinc-200"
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

              <motion.button
                type="submit"
                disabled={isLoading}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                transition={SPRING_TRANSITION}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6366F1] via-violet-500 to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_30px_-6px_rgba(99,102,241,0.85)] transition-all hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-[#6366F1]/50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Creating account...</span>
                  </>
                ) : (
                  <>
                    <span>Create Account</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </motion.button>
            </form>

            <div className="mt-6 border-t border-white/[0.08] pt-5 text-center text-xs text-zinc-400">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-medium text-indigo-400 transition-colors hover:text-indigo-300"
              >
                Sign in
              </Link>
            </div>
          </motion.div>
        </motion.div>

        <div className="relative z-10 text-center font-mono text-[10px] text-zinc-500 lg:text-left">
          Protected by bcrypt + JWT · Instant default Kanban workspace
        </div>
      </div>

      {/* Right Column: 3D Frosted Glass Cube Showcase */}
      <AuthShowcasePanel mode="register" />
    </div>
  );
}
