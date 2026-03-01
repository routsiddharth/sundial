"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase";
import { formatScore } from "@/lib/utils";
import { motion } from "framer-motion";
import type { User } from "@/lib/types";

interface HistoryItem {
  question_text: string;
  question_date: string;
  role: "answerer" | "predictor";
  answer?: boolean;
  predicted_pct?: number;
  actual_pct?: number;
  final_score?: number;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [rank, setRank] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [stats, setStats] = useState({
    predictorCount: 0,
    answererCount: 0,
    avgAccuracy: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      if (!authUser) return;

      // Get user profile
      const { data: profile } = await supabase
        .from("users")
        .select("*")
        .eq("id", authUser.id)
        .single();

      if (!profile) return;
      setUser(profile);

      // Get rank
      const { count: betterCount } = await supabase
        .from("users")
        .select("*", { count: "exact", head: true })
        .gt("total_score", profile.total_score);
      setRank((betterCount || 0) + 1);

      // Get assignments with questions
      const { data: assignments } = await supabase
        .from("assignments")
        .select("role, question_id, questions(text, question_date)")
        .eq("user_id", authUser.id)
        .order("created_at", { ascending: false } as Record<string, unknown>)
        .limit(20);

      if (assignments) {
        let predictorCount = 0;
        let answererCount = 0;
        let totalError = 0;
        let predictionsMade = 0;

        const items: HistoryItem[] = [];

        for (const a of assignments) {
          const q = (a as unknown as { questions: { text: string; question_date: string } }).questions;
          if (!q) continue;

          const item: HistoryItem = {
            question_text: q.text,
            question_date: q.question_date,
            role: a.role as "answerer" | "predictor",
          };

          if (a.role === "answerer") {
            answererCount++;
            const { data: answer } = await supabase
              .from("answers")
              .select("answer")
              .eq("user_id", authUser.id)
              .eq("question_id", a.question_id)
              .single();
            if (answer) item.answer = answer.answer;
          } else {
            predictorCount++;
            const { data: prediction } = await supabase
              .from("predictions")
              .select("predicted_pct")
              .eq("user_id", authUser.id)
              .eq("question_id", a.question_id)
              .single();
            if (prediction) item.predicted_pct = prediction.predicted_pct;

            const { data: score } = await supabase
              .from("scores")
              .select("final_score")
              .eq("user_id", authUser.id)
              .eq("question_id", a.question_id)
              .single();
            if (score) item.final_score = score.final_score;
          }

          // Get result
          const { data: result } = await supabase
            .from("results")
            .select("actual_pct")
            .eq("question_id", a.question_id)
            .single();
          if (result) {
            item.actual_pct = result.actual_pct;
            if (
              a.role === "predictor" &&
              item.predicted_pct !== undefined
            ) {
              totalError += Math.abs(item.predicted_pct - result.actual_pct);
              predictionsMade++;
            }
          }

          items.push(item);
        }

        setHistory(items);
        setStats({
          predictorCount,
          answererCount,
          avgAccuracy:
            predictionsMade > 0
              ? 100 - totalError / predictionsMade
              : 0,
        });
      }

      setLoading(false);
    }

    load();
  }, []);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-6 h-6 border-2 border-navy/20 border-t-navy rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="max-w-lg mx-auto px-6 pt-12 pb-8">
      <motion.p
        className="text-xs font-medium text-navy/30 uppercase tracking-widest mb-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        Profile
      </motion.p>

      {/* User info */}
      <motion.div
        className="flex items-center gap-4 mb-8"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {user.avatar_url ? (
          <Image
            src={user.avatar_url}
            alt=""
            width={56}
            height={56}
            className="w-14 h-14 rounded-full"
          />
        ) : (
          <div className="w-14 h-14 rounded-full bg-navy/10 flex items-center justify-center text-navy text-xl font-semibold">
            {(user.name || "?")[0].toUpperCase()}
          </div>
        )}
        <div>
          <h2 className="text-lg font-semibold text-navy">
            {user.name || "Anonymous"}
          </h2>
          <p className="text-sm text-navy/40">{user.email}</p>
        </div>
      </motion.div>

      {/* Stats grid */}
      <motion.div
        className="grid grid-cols-2 gap-3 mb-8"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
      >
        <div className="bg-white rounded-xl p-4 border border-navy/5">
          <p className="text-xs text-navy/40 mb-1">Total Score</p>
          <p className="text-xl font-bold text-navy">
            {formatScore(user.total_score)}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-navy/5">
          <p className="text-xs text-navy/40 mb-1">Rank</p>
          <p className="text-xl font-bold text-navy">#{rank}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-navy/5">
          <p className="text-xs text-navy/40 mb-1">Current Streak</p>
          <p className="text-xl font-bold text-navy">
            {user.current_streak}d
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-navy/5">
          <p className="text-xs text-navy/40 mb-1">Longest Streak</p>
          <p className="text-xl font-bold text-navy">
            {user.longest_streak}d
          </p>
        </div>
      </motion.div>

      {/* Stats summary */}
      <motion.div
        className="bg-white rounded-xl p-4 border border-navy/5 mb-8"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.4 }}
      >
        <p className="text-xs text-navy/40 mb-2">Stats</p>
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-navy/60">Predictor games</span>
            <span className="text-navy font-medium">{stats.predictorCount}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-navy/60">Answerer games</span>
            <span className="text-navy font-medium">{stats.answererCount}</span>
          </div>
          {stats.predictorCount > 0 && (
            <div className="flex justify-between">
              <span className="text-navy/60">Avg prediction accuracy</span>
              <span className="text-navy font-medium">
                {stats.avgAccuracy.toFixed(1)}%
              </span>
            </div>
          )}
        </div>
      </motion.div>

      {/* History */}
      {history.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
        >
          <p className="text-xs font-medium text-navy/30 uppercase tracking-widest mb-4">
            History
          </p>
          <div className="space-y-2">
            {history.map((item, i) => (
              <div
                key={i}
                className="bg-white rounded-xl p-4 border border-navy/5"
              >
                <p className="text-sm font-medium text-navy mb-1 leading-snug">
                  {item.question_text}
                </p>
                <div className="flex items-center gap-2 text-xs text-navy/40">
                  <span>{item.question_date}</span>
                  <span>&middot;</span>
                  <span className="capitalize">{item.role}</span>
                  {item.role === "predictor" && item.predicted_pct !== undefined && (
                    <>
                      <span>&middot;</span>
                      <span>Predicted {item.predicted_pct}%</span>
                    </>
                  )}
                  {item.role === "answerer" && item.answer !== undefined && (
                    <>
                      <span>&middot;</span>
                      <span>{item.answer ? "Yes" : "No"}</span>
                    </>
                  )}
                  {item.actual_pct !== undefined && (
                    <>
                      <span>&middot;</span>
                      <span>Actual: {Math.round(item.actual_pct)}%</span>
                    </>
                  )}
                  {item.final_score !== undefined && (
                    <>
                      <span>&middot;</span>
                      <span className="font-medium text-navy/60">
                        +{formatScore(item.final_score)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Sign out */}
      <motion.button
        onClick={handleSignOut}
        className="w-full mt-8 py-3 text-sm text-navy/40 hover:text-navy/60 transition-colors"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
      >
        Sign out
      </motion.button>
    </div>
  );
}
