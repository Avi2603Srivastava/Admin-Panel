"use client";

import React from "react";

export default function Illustration3D({ isDark = false }) {
  return (
    <div className="relative w-full max-w-[400px] xl:max-w-[440px] mx-auto select-none flex items-center justify-center p-2">
      {/* Background Ambient Glow Orbs */}
      <div
        className={`absolute -top-8 -left-8 w-40 h-40 rounded-full blur-3xl pointer-events-none transition-all duration-700 ${
          isDark ? "bg-indigo-600/35" : "bg-blue-300/45"
        }`}
      />
      <div
        className={`absolute -bottom-8 -right-8 w-44 h-44 rounded-full blur-3xl pointer-events-none transition-all duration-700 ${
          isDark ? "bg-purple-600/30" : "bg-indigo-300/40"
        }`}
      />

      {/* Main 3D Composition SVG */}
      <svg
        viewBox="0 0 540 440"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto drop-shadow-[0_20px_35px_rgba(79,70,229,0.18)] dark:drop-shadow-[0_20px_45px_rgba(0,0,0,0.6)] transition-all duration-500"
      >
        <defs>
          {/* 3D Shield Gradients */}
          <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="45%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>

          <linearGradient id="shieldBevel" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="40%" stopColor="#93c5fd" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.7" />
          </linearGradient>

          {/* Laptop Gradients */}
          <linearGradient id="laptopScreenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isDark ? "#1e293b" : "#ffffff"} />
            <stop offset="100%" stopColor={isDark ? "#0f172a" : "#f1f5f9"} />
          </linearGradient>

          <linearGradient id="laptopBaseGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isDark ? "#334155" : "#cbd5e1"} />
            <stop offset="50%" stopColor={isDark ? "#475569" : "#e2e8f0"} />
            <stop offset="100%" stopColor={isDark ? "#1e293b" : "#94a3b8"} />
          </linearGradient>

          {/* Bar Chart 3D Columns */}
          <linearGradient id="barGrad1" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#60a5fa" />
          </linearGradient>

          <linearGradient id="barGrad2" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>

          <linearGradient id="barGrad3" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#a5b4fc" />
          </linearGradient>

          <linearGradient id="barGrad4" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>

          {/* Spheres Realistic Lighting */}
          <radialGradient id="sphereGrad1" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="40%" stopColor="#93c5fd" />
            <stop offset="85%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </radialGradient>

          <radialGradient id="sphereGrad2" cx="30%" cy="25%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#c4b5fd" />
            <stop offset="85%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#4c1d95" />
          </radialGradient>

          {/* Glowing Orbital Ring */}
          <radialGradient id="ringGlow" cx="50%" cy="50%" r="50%">
            <stop offset="70%" stopColor="#38bdf8" stopOpacity="0.7" />
            <stop offset="95%" stopColor="#818cf8" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </radialGradient>

          {/* Filters for Glow and Shadows */}
          <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="9" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <filter id="dropShadowFilter" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="16" stdDeviation="14" floodColor="#1e1b4b" floodOpacity="0.28" />
          </filter>
        </defs>

        {/* Ambient Ring / Orbit around the laptop */}
        <ellipse
          cx="245"
          cy="260"
          rx="185"
          ry="68"
          transform="rotate(-14 245 260)"
          stroke="url(#ringGlow)"
          strokeWidth="4.5"
          fill="none"
          className="animate-pulse-glow"
        />

        {/* Background 3D Shield (Behind Laptop) */}
        <g transform="translate(240, 85)">
          {/* Outer Shield Glow */}
          <path
            d="M 60 10 Q 115 5 130 50 Q 140 120 60 160 Q -20 120 -10 50 Q 5 5 60 10 Z"
            fill="url(#shieldGrad)"
            opacity="0.38"
            filter="url(#softGlow)"
          />

          {/* Main 3D Shield Body */}
          <path
            d="M 60 12 Q 110 8 122 48 Q 130 110 60 148 Q -10 110 -2 48 Q 10 8 60 12 Z"
            fill="url(#shieldGrad)"
            stroke="url(#shieldBevel)"
            strokeWidth="3.5"
            filter="url(#dropShadowFilter)"
          />

          {/* 3D Shield Inner Specular Reflection */}
          <path
            d="M 60 20 Q 95 18 106 48 Q 112 90 60 126 Q 58 60 60 20 Z"
            fill="#ffffff"
            opacity="0.25"
          />

          {/* Glowing 3D Padlock on Shield */}
          <g transform="translate(42, 58)">
            {/* Shackle */}
            <path
              d="M 10 14 V 8 A 8 8 0 0 1 26 8 V 14"
              stroke="#ffffff"
              strokeWidth="4.5"
              strokeLinecap="round"
              fill="none"
            />
            {/* Body */}
            <rect
              x="4"
              y="13"
              width="28"
              height="24"
              rx="6"
              fill="#ffffff"
              filter="drop-shadow(0 2px 6px rgba(0,0,0,0.3))"
            />
            {/* Keyhole */}
            <circle cx="18" cy="22" r="2.5" fill="#3b82f6" />
            <path d="M 17 23 L 16.5 28 H 19.5 L 19 23 Z" fill="#3b82f6" />
          </g>
        </g>

        {/* 3D Isometric Laptop Platform & Screen */}
        <g transform="translate(60, 130)">
          {/* Laptop Base Shadow */}
          <path
            d="M 40 230 L 220 280 L 340 230 L 160 185 Z"
            fill="#0f172a"
            opacity={isDark ? "0.5" : "0.2"}
            filter="blur(8px)"
          />

          {/* Laptop Base (Isometric Bottom Chassis) */}
          <path
            d="M 35 224 L 210 274 L 335 224 L 165 178 Z"
            fill="url(#laptopBaseGrad)"
            stroke={isDark ? "#475569" : "#cbd5e1"}
            strokeWidth="1.5"
          />
          {/* Base Front Edge Chamfer */}
          <path
            d="M 35 224 L 210 274 L 210 282 L 35 232 Z"
            fill={isDark ? "#1e293b" : "#94a3b8"}
          />
          <path
            d="M 210 274 L 335 224 L 335 232 L 210 282 Z"
            fill={isDark ? "#0f172a" : "#64748b"}
          />

          {/* Trackpad */}
          <path
            d="M 130 234 L 190 252 L 215 242 L 155 225 Z"
            fill={isDark ? "#334155" : "#f8fafc"}
            opacity="0.8"
          />

          {/* Laptop Screen Display Assembly (Perspective Tilt) */}
          <g>
            {/* Screen Bezel Outer Frame */}
            <path
              d="M 48 38 L 228 88 L 228 226 L 48 176 Z"
              fill={isDark ? "#090d16" : "#1e293b"}
              filter="drop-shadow(0 14px 24px rgba(0,0,0,0.4))"
            />
            {/* Top Camera Dot */}
            <circle cx="138" cy="62" r="2.2" fill="#64748b" />

            {/* Screen Inner Glass Viewport */}
            <path
              d="M 56 48 L 220 94 L 220 216 L 56 170 Z"
              fill="url(#laptopScreenGrad)"
              stroke={isDark ? "#334155" : "#e2e8f0"}
              strokeWidth="1.5"
            />

            {/* Top App Header inside Screen */}
            <path
              d="M 58 52 L 218 97 L 218 108 L 58 63 Z"
              fill={isDark ? "#1e293b" : "#e2e8f0"}
              opacity="0.75"
            />
            <circle cx="68" cy="61" r="2.2" fill="#ef4444" />
            <circle cx="76" cy="63" r="2.2" fill="#f59e0b" />
            <circle cx="84" cy="65" r="2.2" fill="#10b981" />

            {/* Dashboard Content inside Screen */}
            {/* Left Card: Image/Media Thumbnail */}
            <g transform="translate(64, 76)">
              <path
                d="M 0 0 L 64 18 L 64 54 L 0 36 Z"
                fill={isDark ? "#334155" : "#dbeafe"}
                stroke="#3b82f6"
                strokeWidth="1"
                opacity="0.8"
              />
              {/* Image Icon Symbol (Sun + Mountain) */}
              <circle cx="20" cy="14" r="3.5" fill="#3b82f6" />
              <path
                d="M 8 28 L 24 16 L 44 28 L 56 22 L 56 32 L 8 18 Z"
                fill="#60a5fa"
                opacity="0.6"
              />
            </g>

            {/* Bottom Content Skeleton Lines */}
            <g transform="translate(64, 126)">
              <path
                d="M 0 0 L 60 17 L 60 21 L 0 4 Z"
                fill={isDark ? "#475569" : "#94a3b8"}
                opacity="0.5"
              />
              <path
                d="M 0 8 L 48 21 L 48 25 L 0 12 Z"
                fill={isDark ? "#334155" : "#cbd5e1"}
                opacity="0.6"
              />
            </g>

            {/* Right Side: 3D Gradient Analytics Bars */}
            <g transform="translate(142, 102)">
              {/* Bar 1 */}
              <path d="M 0 36 L 10 39 L 10 55 L 0 52 Z" fill="url(#barGrad1)" />
              {/* Bar 2 */}
              <path d="M 14 26 L 24 29 L 24 59 L 14 56 Z" fill="url(#barGrad2)" />
              {/* Bar 3 */}
              <path d="M 28 14 L 38 17 L 38 63 L 28 60 Z" fill="url(#barGrad3)" />
              {/* Bar 4 */}
              <path d="M 42 2 L 52 5 L 52 67 L 42 64 Z" fill="url(#barGrad4)" />
            </g>
          </g>
        </g>

        {/* Floating 3D Spheres with Realistic Shading */}
        {/* Sphere 1: Bottom-Left Foreground Floating Sphere */}
        <g transform="translate(35, 305)" className="animate-float-slow">
          <ellipse cx="18" cy="38" rx="16" ry="6" fill="#0f172a" opacity={isDark ? "0.45" : "0.18"} filter="blur(4px)" />
          <circle cx="18" cy="18" r="18" fill="url(#sphereGrad1)" filter="drop-shadow(0 8px 14px rgba(59,130,246,0.35))" />
          <ellipse cx="13" cy="12" rx="6" ry="3.5" fill="#ffffff" opacity="0.8" transform="rotate(-30 13 12)" />
        </g>

        {/* Sphere 2: Top-Left Floating Accent Sphere */}
        <g transform="translate(95, 105)">
          <circle cx="11" cy="11" r="11" fill="url(#sphereGrad2)" filter="drop-shadow(0 6px 12px rgba(139,92,246,0.4))" />
          <ellipse cx="8" cy="7.5" rx="4" ry="2.2" fill="#ffffff" opacity="0.85" transform="rotate(-30 8 7.5)" />
        </g>

        {/* Sphere 3: Right Accent Orb */}
        <g transform="translate(450, 185)" className="animate-float-slow">
          <circle cx="13" cy="13" r="13" fill="url(#sphereGrad1)" filter="drop-shadow(0 8px 14px rgba(59,130,246,0.3))" opacity="0.9" />
          <ellipse cx="10" cy="8.5" rx="4.5" ry="2.8" fill="#ffffff" opacity="0.75" transform="rotate(-30 10 8.5)" />
        </g>
      </svg>
    </div>
  );
}
