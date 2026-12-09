"use client";

import { motion } from "framer-motion";
import Tilt from "react-parallax-tilt";

interface AuthShowcasePanelProps {
  mode: "login" | "register";
}

export function AuthShowcasePanel({ mode }: AuthShowcasePanelProps) {
  return (
    <div className="relative hidden flex-col items-center justify-center bg-transparent text-zinc-100 lg:flex">
      {/* Subtle Ambient Indigo/Violet Glow Behind the Edge-Melted Cube */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[46%] h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[48%] h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500/15 blur-3xl"
      />

      {/* Centerpiece: Edge-Melted Floating 3D Frosted Glass Cube */}
      <div className="relative z-10 flex w-full max-w-[500px] flex-col items-center justify-center">
        {/* Breathing Float Animation */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1, y: [-7, 7, -7] }}
          transition={{
            opacity: { duration: 0.6, ease: "easeOut" },
            scale: { duration: 0.6, ease: "easeOut" },
            y: { duration: 6.4, repeat: Infinity, ease: "easeInOut" },
          }}
          className="relative w-full"
        >
          <Tilt
            tiltMaxAngleX={10}
            tiltMaxAngleY={10}
            perspective={1000}
            glareEnable={false}
            transitionSpeed={1400}
            className="w-full"
          >
            <div className="relative w-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/image/auth-showcase.jpg"
                alt="NexusAI 3D frosted glass core sculpture"
                style={{
                  maskImage:
                    "radial-gradient(circle at 50% 50%, black 42%, transparent 74%)",
                  WebkitMaskImage:
                    "radial-gradient(circle at 50% 50%, black 42%, transparent 74%)",
                }}
                className="block aspect-square w-full select-none object-cover mix-blend-lighten"
              />

                {/* Multi-Axis 3D Gyroscope Orbital Rings & Spinning Core Around the Central Purple Sphere */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[50.4%] top-[51.4%] h-[54%] w-[54%] -translate-x-1/2 -translate-y-1/2"
                >
                  {/* Synchronized Radiating Radial Glow Aura Pulsing at 3.5s */}
                  <motion.div
                    animate={{
                      scale: [0.96, 1.08, 0.96],
                      opacity: [0.65, 1, 0.65],
                    }}
                    transition={{
                      duration: 3.5,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    style={{
                      boxShadow:
                        "0 0 24px rgba(168, 85, 247, 0.55), 0 0 42px rgba(34, 211, 238, 0.25)",
                    }}
                    className="pointer-events-none absolute left-1/2 top-1/2 h-[24%] w-[24%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(168,85,247,0.65)_0%,rgba(34,211,238,0.35)_54%,transparent_76%)] blur-[5px] mix-blend-screen will-change-transform"
                  />

                  {/* Spinning Inner Sphere Energy Overlay (Tightly Matched to Sphere Diameter, 3.5s Axis Rotation) */}
                  <div className="pointer-events-none absolute left-1/2 top-1/2 h-[18.5%] w-[18.5%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full mix-blend-screen">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{
                        duration: 3.5,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                      className="relative h-full w-full rounded-full will-change-transform"
                    >
                      {/* Swirling Plasma Conic Gradient */}
                      <div
                        className="absolute inset-0 rounded-full opacity-85"
                        style={{
                          background:
                            "conic-gradient(from 0deg, transparent 0deg, rgba(168,85,247,0.72) 55deg, rgba(245,243,255,0.92) 92deg, transparent 140deg, rgba(34,211,238,0.72) 225deg, rgba(168,85,247,0.58) 280deg, transparent 360deg)",
                        }}
                      />

                      {/* Curved Internal Nebula / Plasma Light Filaments */}
                      <svg
                        viewBox="0 0 100 100"
                        fill="none"
                        className="absolute inset-0 h-full w-full"
                      >
                        <path
                          d="M 18 52 C 26 24, 62 18, 80 42"
                          stroke="#F5F3FF"
                          strokeOpacity={0.9}
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 82 54 C 72 80, 34 84, 20 60"
                          stroke="#22D3EE"
                          strokeOpacity={0.85}
                          strokeWidth="2.8"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 30 30 C 48 44, 58 58, 72 72"
                          stroke="#A855F7"
                          strokeOpacity={0.9}
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="12"
                          fill="#F5F3FF"
                          fillOpacity={0.35}
                        />
                      </svg>
                    </motion.div>
                  </div>

                  {/* Precessing 3-Axis Orbital Ring Cage (3.5s / 4s Reverse / 4.5s) */}
                  <motion.div
                    animate={{ rotate: [-7, 7, -7] }}
                    transition={{
                      duration: 12,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="h-full w-full will-change-transform"
                  >
                    <svg
                      viewBox="0 0 260 260"
                      fill="none"
                      className="h-full w-full overflow-visible"
                    >
                      <defs>
                        {/* Depth mask: softly dims only the rear half passing behind the central sphere */}
                        <mask id="nexusSphereDepthMask">
                          <rect
                            x="0"
                            y="0"
                            width="260"
                            height="260"
                            fill="white"
                          />
                          <path
                            d="M 106 130 A 24 24 0 0 1 154 130 Z"
                            fill="#262626"
                          />
                        </mask>
                      </defs>

                      {/* Axis 1: Primary Equatorial Violet-White Orbit (-24deg, 3.5s forward) */}
                      <g
                        transform="rotate(-24 130 130)"
                        mask="url(#nexusSphereDepthMask)"
                        style={{
                          filter:
                            "drop-shadow(0 0 8px rgba(139, 92, 246, 0.9))",
                        }}
                      >
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="78"
                          ry="21"
                          stroke="rgba(139, 92, 246, 0.22)"
                          strokeWidth="1.1"
                        />
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="78"
                          ry="21"
                          pathLength={100}
                          stroke="#8B5CF6"
                          strokeOpacity={0.22}
                          strokeWidth="2.3"
                          strokeLinecap="round"
                          strokeDasharray="28 72"
                          style={{
                            animation: "orbitComet 3.5s linear infinite",
                          }}
                        />
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="78"
                          ry="21"
                          pathLength={100}
                          stroke="#8B5CF6"
                          strokeOpacity={0.62}
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeDasharray="0 10 18 72"
                          style={{
                            animation: "orbitComet 3.5s linear infinite",
                          }}
                        />
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="78"
                          ry="21"
                          pathLength={100}
                          stroke="#C4B5FD"
                          strokeOpacity={0.9}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeDasharray="0 18 10 72"
                          style={{
                            animation: "orbitComet 3.5s linear infinite",
                          }}
                        />
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="78"
                          ry="21"
                          pathLength={100}
                          stroke="#F5F3FF"
                          strokeWidth="2.9"
                          strokeLinecap="round"
                          strokeDasharray="0 24.5 3.5 72"
                          style={{
                            animation: "orbitComet 3.5s linear infinite",
                          }}
                        />
                      </g>

                      {/* Axis 2: Diagonal Electric Cyan-Violet Orbit (+38deg, 4s reverse) */}
                      <g
                        transform="rotate(38 130 130)"
                        mask="url(#nexusSphereDepthMask)"
                        style={{
                          filter:
                            "drop-shadow(0 0 8px rgba(34, 211, 238, 0.85))",
                        }}
                      >
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="70"
                          ry="24"
                          stroke="rgba(34, 211, 238, 0.18)"
                          strokeWidth="1"
                        />
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="70"
                          ry="24"
                          pathLength={100}
                          stroke="#8B5CF6"
                          strokeOpacity={0.22}
                          strokeWidth="2.1"
                          strokeLinecap="round"
                          strokeDasharray="28 72"
                          style={{
                            animation: "orbitCometReverse 4s linear infinite",
                          }}
                        />
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="70"
                          ry="24"
                          pathLength={100}
                          stroke="#22D3EE"
                          strokeOpacity={0.58}
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeDasharray="18 82"
                          style={{
                            animation: "orbitCometReverse 4s linear infinite",
                          }}
                        />
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="70"
                          ry="24"
                          pathLength={100}
                          stroke="#67E8F9"
                          strokeOpacity={0.9}
                          strokeWidth="2.3"
                          strokeLinecap="round"
                          strokeDasharray="9 91"
                          style={{
                            animation: "orbitCometReverse 4s linear infinite",
                          }}
                        />
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="70"
                          ry="24"
                          pathLength={100}
                          stroke="#F5F3FF"
                          strokeWidth="2.6"
                          strokeLinecap="round"
                          strokeDasharray="3.2 96.8"
                          style={{
                            animation: "orbitCometReverse 4s linear infinite",
                          }}
                        />
                      </g>

                      {/* Axis 3: Polar Violet-Indigo Orbit (+86deg, 4.5s forward) */}
                      <g
                        transform="rotate(86 130 130)"
                        mask="url(#nexusSphereDepthMask)"
                        style={{
                          filter:
                            "drop-shadow(0 0 8px rgba(139, 92, 246, 0.9))",
                        }}
                      >
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="66"
                          ry="22"
                          stroke="rgba(167, 139, 250, 0.2)"
                          strokeWidth="1"
                        />
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="66"
                          ry="22"
                          pathLength={100}
                          stroke="#6366F1"
                          strokeOpacity={0.24}
                          strokeWidth="2.1"
                          strokeLinecap="round"
                          strokeDasharray="26 74"
                          style={{
                            animation: "orbitComet 4.5s linear infinite",
                          }}
                        />
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="66"
                          ry="22"
                          pathLength={100}
                          stroke="#8B5CF6"
                          strokeOpacity={0.62}
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeDasharray="0 9 17 74"
                          style={{
                            animation: "orbitComet 4.5s linear infinite",
                          }}
                        />
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="66"
                          ry="22"
                          pathLength={100}
                          stroke="#C4B5FD"
                          strokeOpacity={0.88}
                          strokeWidth="2.3"
                          strokeLinecap="round"
                          strokeDasharray="0 17 9 74"
                          style={{
                            animation: "orbitComet 4.5s linear infinite",
                          }}
                        />
                        <ellipse
                          cx="130"
                          cy="130"
                          rx="66"
                          ry="22"
                          pathLength={100}
                          stroke="#F5F3FF"
                          strokeWidth="2.6"
                          strokeLinecap="round"
                          strokeDasharray="0 23 3 74"
                          style={{
                            animation: "orbitComet 4.5s linear infinite",
                          }}
                        />
                      </g>
                    </svg>
                  </motion.div>
                </div>
            </div>
          </Tilt>
        </motion.div>
      </div>

      {/* Bottom Executive Caption */}
      <div className="relative z-10 mt-2 text-center">
        <p className="text-sm font-medium text-zinc-200">
          {mode === "login"
            ? "Pick up right where your sprint left off."
            : "Spin up an AI-native workspace in seconds."}
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Intelligent workspaces synced in real time.
        </p>
      </div>
    </div>
  );
}
