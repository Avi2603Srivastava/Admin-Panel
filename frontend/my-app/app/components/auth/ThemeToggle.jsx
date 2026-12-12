"use client";

import React from "react";
import { FiSun, FiMoon } from "react-icons/fi";

export default function ThemeToggle({ isDark, toggleTheme, className = "" }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggleTheme}
      className={`group relative flex items-center w-16 sm:w-[72px] h-8 sm:h-9 p-1 rounded-full backdrop-blur-xl border transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer shadow-md select-none ${
        isDark
          ? "bg-slate-900/80 border-white/10 shadow-[inset_0_2px_4px_rgba(0,0,0,0.5),0_4px_16px_rgba(99,102,241,0.25)] hover:border-indigo-400/50"
          : "bg-white/80 border-white/90 shadow-[inset_0_2px_4px_rgba(0,0,0,0.06),0_4px_12px_rgba(99,102,241,0.12)] hover:border-indigo-300"
      } ${className}`}
    >
      {/* Background Track Icons */}
      <div className="absolute inset-x-2 flex items-center justify-between text-[11px] pointer-events-none px-0.5">
        <FiSun
          className={`w-3.5 h-3.5 transition-opacity duration-300 ${
            isDark ? "opacity-35 text-slate-400" : "opacity-0"
          }`}
        />
        <FiMoon
          className={`w-3.5 h-3.5 transition-opacity duration-300 ${
            isDark ? "opacity-0" : "opacity-35 text-indigo-400"
          }`}
        />
      </div>

      {/* 3D Sliding Thumb / Orb */}
      <div
        className={`relative w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center transform transition-transform duration-300 ease-out z-10 ${
          isDark
            ? "translate-x-8 sm:translate-x-9 bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 text-white shadow-[0_2px_10px_rgba(99,102,241,0.7),inset_0_1px_2px_rgba(255,255,255,0.6)]"
            : "translate-x-0 bg-gradient-to-tr from-amber-400 via-amber-300 to-yellow-200 text-amber-900 shadow-[0_2px_8px_rgba(245,158,11,0.55),inset_0_1px_2px_rgba(255,255,255,0.8)]"
        }`}
      >
        {/* Subtle Specular Highlight on Orb */}
        <div className="absolute top-0.5 left-1 right-1 h-1.5 bg-white/40 rounded-full blur-[0.3px]" />

        {isDark ? (
          <FiMoon className="w-3.5 h-3.5 transition-transform duration-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]" />
        ) : (
          <FiSun className="w-3.5 h-3.5 transition-transform duration-300 drop-shadow-[0_1px_2px_rgba(255,255,255,0.4)]" />
        )}
      </div>
    </button>
  );
}
