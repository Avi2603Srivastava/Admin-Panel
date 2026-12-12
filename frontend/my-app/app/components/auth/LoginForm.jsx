"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiZap,
  FiShield,
  FiBarChart2,
  FiArrowRight,
  FiAlertCircle,
  FiCheckCircle,
} from "react-icons/fi";
import { FcGoogle } from "react-icons/fc";
import Illustration3D from "./Illustration3D";
import ThemeToggle from "./ThemeToggle";

// React 19 recommended hydration guard
const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export default function LoginForm() {
  const isClient = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [theme, setTheme] = useState("light");
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const router = useRouter();

  // Load saved theme and remembered email on initial mount
  useEffect(() => {
    const savedTheme = localStorage.getItem("cms-theme");
    const activeTheme =
      savedTheme === "dark" || savedTheme === "light"
        ? savedTheme
        : window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";

    document.documentElement.classList.toggle("dark", activeTheme === "dark");

    const savedEmail = localStorage.getItem("cms_remember_email");

    queueMicrotask(() => {
      setTheme(activeTheme);
      if (savedEmail) {
        setFormData((prev) => ({ ...prev, email: savedEmail }));
        setRememberMe(true);
      }
    });
  }, []);

  // Theme toggle handler
  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    localStorage.setItem("cms-theme", nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const apiOrigin = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").trim().replace(/\/+$/, "").replace(/\/api$/, "");
      const res = await fetch(`${apiOrigin}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Invalid credentials. Please try again.");
        setLoading(false);
        return;
      }

      // Handle Remember Me
      if (rememberMe) {
        localStorage.setItem("cms_remember_email", formData.email.trim());
      } else {
        localStorage.removeItem("cms_remember_email");
      }

      localStorage.setItem("token", data.token);
      setSuccess("Login Successful! Redirecting to Dashboard...");
      setTimeout(() => {
        router.push("/Dashboard");
      }, 1000);
    } catch (err) {
      console.error("Login error:", err);
      setError("Unable to connect to server. Please check your network.");
      setLoading(false);
    }
  };

  const isDark = isClient && theme === "dark";

  return (
    <div
      className={`min-h-screen w-full relative overflow-x-hidden flex flex-col justify-center items-center p-3 sm:p-6 md:p-10 font-sans transition-colors duration-500 ${
        isDark
          ? "bg-[#090d16] text-slate-100"
          : "bg-gradient-to-br from-[#e0e7ff] via-[#ede9fe] to-[#e0f2fe] text-slate-900"
      }`}
    >
      {/* Dynamic Background Ambient Glow Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {/* Top-left ambient orb */}
        <div
          className={`absolute -top-32 -left-32 w-96 h-96 rounded-full blur-[110px] transition-all duration-700 ${
            isDark
              ? "bg-indigo-600/35"
              : "bg-blue-300/60"
          }`}
        />
        {/* Center-right ambient orb */}
        <div
          className={`absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full blur-[130px] transition-all duration-700 ${
            isDark
              ? "bg-purple-700/30"
              : "bg-purple-300/50"
          }`}
        />
        {/* Bottom-left ambient orb */}
        <div
          className={`absolute -bottom-28 left-1/4 w-[26rem] h-[26rem] rounded-full blur-[120px] transition-all duration-700 ${
            isDark
              ? "bg-blue-600/25"
              : "bg-indigo-200/60"
          }`}
        />
        {/* Soft grid/specular texture overlay */}
        <div
          className={`absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] opacity-30 ${
            isDark
              ? "from-indigo-900/20 via-transparent to-transparent"
              : "from-white/70 via-transparent to-transparent"
          }`}
        />
      </div>

      {/* Top Floating Bar: Theme Toggle */}
      <header className="relative z-20 w-full max-w-6xl flex items-center justify-end mb-4 sm:mb-6 px-2 sm:px-4">
        {/* Modern Animated 3D Glassmorphic Theme Toggle */}
        <ThemeToggle isDark={isDark} toggleTheme={toggleTheme} />

        {/* Previous theme toggle preserved in comments:
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="group relative flex items-center gap-2 px-2.5 py-1.5 rounded-full text-xs font-medium backdrop-blur-xl border shadow-md transition-all duration-300 hover:scale-105 active:scale-95 bg-white/70 dark:bg-slate-900/70 border-white/80 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-indigo-500"
        >
          {isDark ? (
            <FiSun className="w-7 h-7 text-amber-400 transition-transform duration-300 group-hover:rotate-45" />
          ) : (
            <FiMoon className="w-7 h-7 text-indigo-600 transition-transform duration-300 group-hover:-rotate-12" />
          )}
        </button>
        */}
      </header>

      {/* Main Glassmorphic Container (Dual Column Panorama) */}
      <main className="relative z-10 w-full max-w-6xl">
        <div
          className={`w-full rounded-3xl sm:rounded-[36px] backdrop-blur-2xl border transition-all duration-500 overflow-hidden shadow-2xl p-3 sm:p-8 md:p-12 lg:p-14 ${
            isDark
              ? "bg-slate-900/50 border-white/10 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8)]"
              : "bg-white/45 border-white/70 shadow-[0_25px_60px_-15px_rgba(99,102,241,0.18)]"
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Brand Hero + 3D Isometric Artwork + Feature Bullets */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6 sm:space-y-8">
              {/* Brand Header */}
              <div>
                {/* Logo Mark */}
                {/* <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-blue-500 to-cyan-400 p-[2px] shadow-md shadow-indigo-500/25 flex items-center justify-center">
                    <div className="w-full h-full rounded-[10px] bg-slate-900 flex items-center justify-center">
                      <svg
                        className="w-5 h-5 text-transparent bg-clip-text bg-gradient-to-tr from-blue-400 to-indigo-300"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M4 5h3.5l4.5 7.5L16.5 5H20v14h-3.5V10.5L12 18l-4.5-7.5V19H4V5z" />
                      </svg>
                    </div>
                  </div>
                  <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                    CMS <span className="text-indigo-600 dark:text-indigo-400">Pro</span>
                  </span>
                </div> */}

                {/* Hero Headings */}
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
                  Welcome <span className="text-indigo-600 dark:text-indigo-400">Back!</span>
                </h1>
                <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-md font-normal leading-relaxed">
                  Manage your website with ease and take control of your content.
                </p>
              </div>

              {/* 3D Dashboard + Shield Visual Illustration */}
              <div className="w-full my-1 sm:my-2">
                <Illustration3D isDark={isDark} />
              </div>

              {/* Feature Highlights with Frosted Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {/* Fast & Reliable */}
                <div className="flex items-center gap-3 p-2.5 rounded-2xl backdrop-blur-md border transition-all duration-300 bg-white/40 dark:bg-slate-800/40 border-white/50 dark:border-white/5 shadow-sm">
                  <div className="w-8 h-8 rounded-xl bg-blue-500/15 dark:bg-blue-400/20 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
                    <FiZap className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Fast & Reliable
                  </span>
                </div>

                {/* Secure Access */}
                <div className="flex items-center gap-3 p-2.5 rounded-2xl backdrop-blur-md border transition-all duration-300 bg-white/40 dark:bg-slate-800/40 border-white/50 dark:border-white/5 shadow-sm">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/15 dark:bg-indigo-400/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center flex-shrink-0">
                    <FiShield className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Secure Access
                  </span>
                </div>

                {/* Powerful Dashboard */}
                <div className="flex items-center gap-3 p-2.5 rounded-2xl backdrop-blur-md border transition-all duration-300 bg-white/40 dark:bg-slate-800/40 border-white/50 dark:border-white/5 shadow-sm">
                  <div className="w-8 h-8 rounded-xl bg-cyan-500/15 dark:bg-cyan-400/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center flex-shrink-0">
                    <FiBarChart2 className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Powerful Dashboard
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Modern Frosted-Glass Login Card */}
            <div className="lg:col-span-5 w-full flex justify-center">
              <div
                className={`w-full max-w-md rounded-[28px] sm:rounded-[32px] p-6 sm:p-9 backdrop-blur-2xl border transition-all duration-500 relative overflow-hidden ${
                  isDark
                    ? "bg-slate-900/70 border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.7)]"
                    : "bg-white/80 border-white/90 shadow-[0_20px_50px_rgba(99,102,241,0.14)]"
                }`}
              >
                {/* Subtle Card Ambient Glow */}
                <div className="absolute -top-16 -right-16 w-40 h-40 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

                {/* Card Header: Minimal 3D Security/Shield Icon */}
                <div className="flex flex-col items-center text-center mb-6 sm:mb-7">
                  {/* 3D Security Badge */}
                  <div className="relative mb-3.5 group">
                    {/* Outer Glow Ring */}
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 blur-md opacity-60 group-hover:opacity-85 transition-opacity" />

                    {/* 3D Glossy Badge Body */}
                    <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-b from-blue-400 via-blue-500 to-indigo-600 border border-white/50 shadow-[inset_0_2px_4px_rgba(255,255,255,0.7),0_8px_20px_rgba(59,130,246,0.4)] flex items-center justify-center text-white transform transition-transform duration-300 hover:scale-105">
                      <FiLock className="w-6 h-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]" />
                      {/* Top Specular Reflection Arc */}
                      <div className="absolute top-1 left-2 right-2 h-3.5 bg-white/35 rounded-t-xl blur-[0.5px]" />
                    </div>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    Sign In
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Enter your credentials to continue
                  </p>
                </div>

                {/* Notifications: Error or Success */}
                {error && (
                  <div
                    role="alert"
                    className="mb-4 p-3 rounded-2xl backdrop-blur-md flex items-center gap-2.5 text-xs sm:text-sm font-medium border bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400 animate-fadeIn"
                  >
                    <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                {success && (
                  <div
                    role="status"
                    className="mb-4 p-3 rounded-2xl backdrop-blur-md flex items-center gap-2.5 text-xs sm:text-sm font-medium border bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 animate-fadeIn"
                  >
                    <FiCheckCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{success}</span>
                  </div>
                )}

                {/* Login Form */}
                <form onSubmit={handleLogin} className="space-y-4 px-3">
                  {/* Email Input */}
                  <div className="mb-2">
                    <label
                      htmlFor="email"
                      className="block text-base font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative flex items-center">
                      <div className="absolute left-3.5 text-slate-400 dark:text-slate-400 pointer-events-none">
                        <FiMail className="w-4 h-4" />
                      </div>
                      <input
                        id="email"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        placeholder="name@company.com"
                        style={{ padding: "0.35rem" }}
                        className={`w-full pl-10 pr-4 py-[0.35rem] sm:py-3  rounded-2xl text-xs sm:text-sm font-medium transition-all duration-200 outline-none backdrop-blur-md shadow-sm border ${
                          isDark
                            ? "bg-slate-800/60 border-slate-700/70 text-slate-100 placeholder:text-slate-500 focus:bg-slate-800/90 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                            : "bg-white/85 border-slate-200/90 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                        }`}
                      />
                    </div>
                  </div>

                  {/* Password Input */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="password"
                        className="block text-base font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Password
                      </label>
                      <Link
                        href="/forgotPassword"
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors hover:underline no-underline"
                      >
                        Forgot Password?
                      </Link>
                    </div>
                    <div className="relative flex items-center">
                      <div className="absolute left-3.5 text-slate-400 dark:text-slate-400 pointer-events-none">
                        <FiLock className="w-4 h-4" />
                      </div>
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        style={{ padding: "0.35rem" }}
                        required
                        placeholder="••••••••"
                        className={`w-full pl-10 pr-11 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-medium transition-all duration-200 outline-none backdrop-blur-md shadow-sm border ${
                          isDark
                            ? "bg-slate-800/60 border-slate-700/70 text-slate-100 placeholder:text-slate-500 focus:bg-slate-800/90 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                            : "bg-white/85 border-slate-200/90 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 rounded-md"
                      >
                        {showPassword ? (
                          <FiEyeOff className="w-4 h-4" />
                        ) : (
                          <FiEye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me Checkbox */}
                  {/* <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <div className="relative flex items-center">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all duration-200 ${
                            rememberMe
                              ? "bg-indigo-600 border-indigo-600 shadow-sm shadow-indigo-500/40"
                              : isDark
                              ? "bg-slate-800 border-slate-700"
                              : "bg-white border-slate-300"
                          }`}
                        >
                          {rememberMe && <FiCheck className="w-3 h-3 text-white stroke-[3]" />}
                        </div>
                      </div>
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Remember Me
                      </span>
                    </label>
                  </div> */}

                  {/* Premium Gradient Login Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="group relative w-full mt-2 py-3 sm:py-3.5 px-6 rounded-2xl text-white font-semibold text-xs sm:text-sm tracking-wide shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/45 transition-all duration-300 active:scale-[0.98] disabled:opacity-75 disabled:pointer-events-none flex items-center justify-center gap-2 overflow-hidden bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-600 hover:from-indigo-500 hover:to-blue-500"
                  >
                    {/* Shiny Specular Edge */}
                    <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-1000 ease-out" />

                    {loading ? (
                      <span className="flex items-center gap-2">
                        <svg
                          className="animate-spin h-4 w-4 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          />
                        </svg>
                        <span>Signing in...</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        {/* <span>→</span> */}
                        <span>Login</span>
                        <FiArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                      </span>
                    )}
                  </button>

                  {/* Divider */}
                  <div className="relative flex items-center justify-center my-4">
                    <div className="w-full border-t border-slate-200/80 dark:border-slate-700/60" />
                    <span className="px-3 text-[11px] uppercase tracking-wider text-slate-400 bg-transparent font-medium">
                      or
                    </span>
                    <div className="w-full border-t border-slate-200/80 dark:border-slate-700/60" />
                  </div>

                  {/* Continue with Google Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setError("Google Login is configured in enterprise settings. Please use email & password.");
                    }}
                    className={`w-full py-2.5 sm:py-3 px-4 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 transition-all duration-200 backdrop-blur-md shadow-sm hover:scale-[1.01] active:scale-[0.99] ${
                      isDark
                        ? "bg-slate-800/70 border-slate-700/80 text-slate-200 hover:bg-slate-800"
                        : "bg-white/90 border-slate-200/90 text-slate-700 hover:bg-white shadow-slate-200/50"
                    }`}
                  >
                    <FcGoogle className="w-4 h-4 flex-shrink-0" />
                    <span>Continue with Google</span>
                  </button>
                </form>

                {/* Card Footer */}
                <div className="mt-5 pt-3 border-t border-slate-200/60 dark:border-slate-800 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Don&apos;t have an account?{" "}
                    <Link
                      href="/signup"
                      className="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline transition-colors no-underline"
                    >
                      Signup
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
