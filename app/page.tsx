"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AuthButton from "@/components/AuthButton";

function LandingContent() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6">
      <div className="flex flex-col items-center max-w-sm w-full">
        {/* Sundial icon */}
        <motion.div
          className="mb-8"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
        >
          <svg
            className="w-16 h-16 text-navy"
            viewBox="0 0 64 64"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="32" cy="32" r="28" strokeOpacity="0.15" />
            <circle cx="32" cy="32" r="20" strokeOpacity="0.1" />
            <line x1="32" y1="32" x2="32" y2="8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="32" y1="32" x2="48" y2="20" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.4" />
            <circle cx="32" cy="32" r="3" fill="currentColor" />
          </svg>
        </motion.div>

        {/* Wordmark */}
        <motion.h1
          className="text-4xl font-semibold text-navy tracking-tight mb-2"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
        >
          Sundial
        </motion.h1>

        {/* Tagline */}
        <motion.p
          className="text-navy/40 text-base mb-12"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          The daily pulse of Columbia
        </motion.p>

        {/* Error message for non-Columbia emails */}
        <AnimatePresence>
          {error === "invalid_domain" && (
            <motion.div
              className="bg-red-50 border border-red-100 rounded-xl px-5 py-4 mb-6 text-center"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <p className="text-sm text-red-800">
                Sundial is only for Columbia students.
              </p>
              <p className="text-xs text-red-600/70 mt-1">
                Please sign in with your columbia.edu email.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sign in */}
        <AuthButton />

        {/* Footer */}
        <motion.p
          className="text-xs text-navy/25 mt-16"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.5 }}
        >
          Only available to Columbia students
        </motion.p>
      </div>
    </main>
  );
}

export default function LandingPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-navy/20 border-t-navy rounded-full animate-spin" />
        </main>
      }
    >
      <LandingContent />
    </Suspense>
  );
}
