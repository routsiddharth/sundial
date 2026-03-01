"use client";

import { motion } from "framer-motion";
import { formatScore, formatMultiplier } from "@/lib/utils";
import type { ScoreBreakdown } from "@/lib/types";

interface ResultsRevealProps {
  questionText: string;
  actualPct: number;
  totalAnswerers: number;
  role: "answerer" | "predictor";
  userAnswer?: boolean;
  userPrediction?: number;
  scoreBreakdown?: ScoreBreakdown;
  topPredictors?: Array<{
    name: string | null;
    final_score: number;
    predicted_pct: number;
  }>;
}

export default function ResultsReveal({
  questionText,
  actualPct,
  totalAnswerers,
  role,
  userAnswer,
  userPrediction,
  scoreBreakdown,
  topPredictors,
}: ResultsRevealProps) {
  const majorityYes = actualPct >= 50;

  return (
    <div className="w-full">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <p className="text-xs font-medium text-navy/40 uppercase tracking-widest mb-3">
          Yesterday&apos;s Question
        </p>
        <h2 className="text-xl sm:text-2xl font-semibold text-navy leading-snug mb-8">
          {questionText}
        </h2>
      </motion.div>

      {/* Big percentage reveal */}
      <motion.div
        className="text-center mb-8"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.3, type: "spring", stiffness: 200, damping: 15 }}
      >
        <p className="text-6xl sm:text-7xl font-bold text-navy mb-2">
          {Math.round(actualPct)}%
        </p>
        <p className="text-navy/50 text-sm">
          said Yes &middot; {totalAnswerers} answerers
        </p>
      </motion.div>

      {/* User-specific results */}
      <motion.div
        className="space-y-4"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        {role === "answerer" && userAnswer !== undefined && (
          <div className="bg-white rounded-2xl p-5 border border-navy/5">
            <p className="text-sm text-navy/50 mb-1">Your answer</p>
            <p className="text-navy font-semibold text-lg">
              {userAnswer ? "Yes" : "No"}{" "}
              <span className="text-navy/40 font-normal text-sm">
                &mdash;{" "}
                {userAnswer === majorityYes
                  ? "with the majority"
                  : "against the majority"}
              </span>
            </p>
          </div>
        )}

        {role === "predictor" && userPrediction !== undefined && scoreBreakdown && (
          <>
            <div className="bg-white rounded-2xl p-5 border border-navy/5">
              <div className="flex justify-between items-baseline mb-4">
                <div>
                  <p className="text-sm text-navy/50 mb-1">Your prediction</p>
                  <p className="text-navy font-semibold text-2xl">
                    {userPrediction}%
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-navy/50 mb-1">Actual</p>
                  <p className="text-navy font-semibold text-2xl">
                    {Math.round(actualPct)}%
                  </p>
                </div>
              </div>

              {/* Error bar */}
              <div className="relative h-2 bg-navy/5 rounded-full overflow-hidden mb-1">
                <motion.div
                  className="absolute top-0 left-0 h-full bg-navy/20 rounded-full"
                  initial={{ width: 0 }}
                  animate={{
                    width: `${100 - Math.abs(userPrediction - actualPct)}%`,
                  }}
                  transition={{ delay: 0.7, duration: 0.6 }}
                />
              </div>
              <p className="text-xs text-navy/30 text-right">
                {Math.abs(Math.round(userPrediction - actualPct))} points off
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-navy/5">
              <p className="text-sm text-navy/50 mb-3">Score breakdown</p>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-navy/70">Base score</span>
                  <span className="text-navy font-medium">
                    {formatScore(scoreBreakdown.base_score)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-navy/70">Early bird</span>
                  <span className="text-navy font-medium">
                    {formatMultiplier(scoreBreakdown.early_multiplier)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-navy/70">Rarity</span>
                  <span className="text-navy font-medium">
                    {formatMultiplier(scoreBreakdown.rarity_multiplier)}
                  </span>
                </div>
                <div className="border-t border-navy/5 pt-2 flex justify-between">
                  <span className="text-navy font-semibold">Final score</span>
                  <span className="text-navy font-bold text-lg">
                    {formatScore(scoreBreakdown.final_score)}
                  </span>
                </div>
              </div>
              <p className="text-xs text-navy/40 mt-3">
                Rank: #{scoreBreakdown.rank} of {scoreBreakdown.total_predictors}{" "}
                predictors
              </p>
            </div>
          </>
        )}

        {/* Top predictors */}
        {topPredictors && topPredictors.length > 0 && (
          <div className="bg-white rounded-2xl p-5 border border-navy/5">
            <p className="text-sm text-navy/50 mb-3">Top predictors</p>
            <div className="space-y-2">
              {topPredictors.map((p, i) => (
                <div key={i} className="flex justify-between items-center text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-navy/5 flex items-center justify-center text-xs font-semibold text-navy">
                      {i + 1}
                    </span>
                    <span className="text-navy">{p.name || "Anonymous"}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-navy font-medium">
                      {formatScore(p.final_score)}
                    </span>
                    <span className="text-navy/30 text-xs ml-2">
                      ({p.predicted_pct}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
