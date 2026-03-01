"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { getYesterdayET } from "@/lib/utils";
import ResultsReveal from "@/components/ResultsReveal";
import type { ScoreBreakdown } from "@/lib/types";
import { motion } from "framer-motion";

interface ResultsData {
  questionText: string;
  actualPct: number;
  totalAnswerers: number;
  role: "answerer" | "predictor" | null;
  userAnswer?: boolean;
  userPrediction?: number;
  scoreBreakdown?: ScoreBreakdown;
  topPredictors: Array<{
    name: string | null;
    final_score: number;
    predicted_pct: number;
  }>;
}

export default function ResultsPage() {
  const [data, setData] = useState<ResultsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [noResults, setNoResults] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const yesterday = getYesterdayET();

      // Get yesterday's question
      const { data: question } = await supabase
        .from("questions")
        .select("*")
        .eq("question_date", yesterday)
        .single();

      if (!question) {
        setNoResults(true);
        setLoading(false);
        return;
      }

      // Get results
      const { data: result } = await supabase
        .from("results")
        .select("*")
        .eq("question_id", question.id)
        .single();

      if (!result) {
        setNoResults(true);
        setLoading(false);
        return;
      }

      // Get user's assignment
      const { data: assignment } = await supabase
        .from("assignments")
        .select("*")
        .eq("user_id", user.id)
        .eq("question_id", question.id)
        .single();

      let role: "answerer" | "predictor" | null = null;
      let userAnswer: boolean | undefined;
      let userPrediction: number | undefined;
      let scoreBreakdown: ScoreBreakdown | undefined;

      if (assignment) {
        role = assignment.role as "answerer" | "predictor";

        if (role === "answerer") {
          const { data: answer } = await supabase
            .from("answers")
            .select("*")
            .eq("user_id", user.id)
            .eq("question_id", question.id)
            .single();
          if (answer) userAnswer = answer.answer;
        } else {
          const { data: prediction } = await supabase
            .from("predictions")
            .select("*")
            .eq("user_id", user.id)
            .eq("question_id", question.id)
            .single();
          if (prediction) userPrediction = prediction.predicted_pct;

          const { data: score } = await supabase
            .from("scores")
            .select("*")
            .eq("user_id", user.id)
            .eq("question_id", question.id)
            .single();

          if (score) {
            // Get rank
            const { count: betterCount } = await supabase
              .from("scores")
              .select("*", { count: "exact", head: true })
              .eq("question_id", question.id)
              .gt("final_score", score.final_score);

            scoreBreakdown = {
              base_score: score.base_score,
              early_multiplier: score.early_multiplier,
              rarity_multiplier: score.rarity_multiplier,
              final_score: score.final_score,
              rank: (betterCount || 0) + 1,
              total_predictors: result.total_predictors,
            };
          }
        }
      }

      // Get top 3 predictors
      const { data: topScores } = await supabase
        .from("scores")
        .select("user_id, final_score")
        .eq("question_id", question.id)
        .order("final_score", { ascending: false })
        .limit(3);

      const topPredictors: ResultsData["topPredictors"] = [];

      if (topScores) {
        for (const score of topScores) {
          const { data: u } = await supabase
            .from("users")
            .select("name")
            .eq("id", score.user_id)
            .single();
          const { data: p } = await supabase
            .from("predictions")
            .select("predicted_pct")
            .eq("user_id", score.user_id)
            .eq("question_id", question.id)
            .single();

          topPredictors.push({
            name: u?.name || null,
            final_score: score.final_score,
            predicted_pct: p?.predicted_pct || 0,
          });
        }
      }

      setData({
        questionText: question.text,
        actualPct: result.actual_pct,
        totalAnswerers: result.total_answerers,
        role,
        userAnswer,
        userPrediction,
        scoreBreakdown,
        topPredictors,
      });
      setLoading(false);
    }

    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-6 h-6 border-2 border-navy/20 border-t-navy rounded-full animate-spin" />
      </div>
    );
  }

  if (noResults || !data) {
    return (
      <div className="max-w-lg mx-auto px-6 pt-12">
        <p className="text-xs font-medium text-navy/30 uppercase tracking-widest mb-8">
          Results
        </p>
        <p className="text-navy/40 text-center mt-20">
          No results available yet. Check back after midnight.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-6 pt-12 pb-8">
      <motion.p
        className="text-xs font-medium text-navy/30 uppercase tracking-widest mb-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        Results
      </motion.p>

      <ResultsReveal
        questionText={data.questionText}
        actualPct={data.actualPct}
        totalAnswerers={data.totalAnswerers}
        role={data.role || "answerer"}
        userAnswer={data.userAnswer}
        userPrediction={data.userPrediction}
        scoreBreakdown={data.scoreBreakdown}
        topPredictors={data.topPredictors}
      />
    </div>
  );
}
