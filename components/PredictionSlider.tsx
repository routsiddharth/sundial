"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase";
import { formatMultiplier, getMidnightET } from "@/lib/utils";
import { calculateEarlyMultiplier } from "@/lib/scoring";

interface PredictionSliderProps {
  questionId: string;
  questionDate: string;
  onSubmitted: () => void;
}

export default function PredictionSlider({
  questionId,
  questionDate,
  onSubmitted,
}: PredictionSliderProps) {
  const [value, setValue] = useState(50);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<number | null>(null);
  const [earlyMult, setEarlyMult] = useState<number | null>(null);

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("predictions").insert({
      user_id: user.id,
      question_id: questionId,
      predicted_pct: value,
    });

    if (!error) {
      const now = new Date();
      const liveAt = getMidnightET(questionDate);
      const hours = (now.getTime() - liveAt.getTime()) / (1000 * 60 * 60);
      const mult = calculateEarlyMultiplier(hours);
      setEarlyMult(mult);
      setSubmitted(value);
      setTimeout(onSubmitted, 800);
    }
    setSubmitting(false);
  };

  return (
    <AnimatePresence mode="wait">
      {submitted === null ? (
        <motion.div
          key="slider"
          className="w-full mt-8"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <p className="text-sm text-navy/60 mb-6 text-center">
            What % will say Yes?
          </p>

          <div className="relative mb-2 px-1">
            <div
              className="absolute -top-10 transform -translate-x-1/2 pointer-events-none"
              style={{ left: `${value}%` }}
            >
              <motion.div
                className="bg-navy text-white text-lg font-bold rounded-lg px-3 py-1 shadow-md"
                layout
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              >
                {value}%
              </motion.div>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={value}
              onChange={(e) => setValue(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-navy/30 mt-1 font-medium">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>

          <motion.button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full mt-6 py-4 rounded-2xl bg-navy text-white font-semibold text-lg transition-all hover:bg-navy-light disabled:opacity-50"
            whileTap={{ scale: 0.97 }}
          >
            {submitting ? "Submitting..." : "Lock it in"}
          </motion.button>
        </motion.div>
      ) : (
        <motion.div
          key="confirmed"
          className="flex flex-col items-center mt-8"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <div className="w-16 h-16 rounded-full bg-navy/10 flex items-center justify-center mb-3">
            <motion.svg
              className="w-8 h-8 text-navy"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <motion.path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.4, delay: 0.1 }}
              />
            </motion.svg>
          </div>
          <p className="text-navy font-medium text-lg">
            Locked in at {submitted}%
          </p>
          {earlyMult !== null && (
            <p className="text-navy/50 text-sm mt-1">
              Early bird multiplier: {formatMultiplier(earlyMult)}
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
