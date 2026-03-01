"use client";

import { motion } from "framer-motion";

interface QuestionCardProps {
  text: string;
  role: "answerer" | "predictor";
}

export default function QuestionCard({ text, role }: QuestionCardProps) {
  return (
    <motion.div
      className="w-full"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <p className="text-xs font-medium text-navy/50 uppercase tracking-widest mb-4">
        {role === "answerer" ? "You\u2019re an answerer today" : "You\u2019re a predictor today"}
      </p>
      <h2 className="text-2xl sm:text-3xl font-semibold text-navy leading-snug">
        {text}
      </h2>
    </motion.div>
  );
}
