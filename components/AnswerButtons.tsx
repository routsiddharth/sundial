"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase";

interface AnswerButtonsProps {
  questionId: string;
  onSubmitted: () => void;
}

export default function AnswerButtons({
  questionId,
  onSubmitted,
}: AnswerButtonsProps) {
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<boolean | null>(null);

  const handleAnswer = async (answer: boolean) => {
    if (submitting) return;
    setSubmitting(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("answers").insert({
      user_id: user.id,
      question_id: questionId,
      answer,
    });

    if (!error) {
      setSubmitted(answer);
      setTimeout(onSubmitted, 800);
    }
    setSubmitting(false);
  };

  return (
    <AnimatePresence mode="wait">
      {submitted === null ? (
        <motion.div
          key="buttons"
          className="flex gap-4 w-full mt-8"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <button
            onClick={() => handleAnswer(true)}
            disabled={submitting}
            className="flex-1 py-4 rounded-2xl bg-navy text-white font-semibold text-lg transition-all hover:bg-navy-light active:scale-[0.97] disabled:opacity-50"
          >
            Yes
          </button>
          <button
            onClick={() => handleAnswer(false)}
            disabled={submitting}
            className="flex-1 py-4 rounded-2xl border-2 border-navy text-navy font-semibold text-lg transition-all hover:bg-navy/5 active:scale-[0.97] disabled:opacity-50"
          >
            No
          </button>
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
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.4, delay: 0.1 }}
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
          <p className="text-navy font-medium">
            Locked in: {submitted ? "Yes" : "No"}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
