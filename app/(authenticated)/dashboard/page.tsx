"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import { getTodayET } from "@/lib/utils";
import QuestionCard from "@/components/QuestionCard";
import AnswerButtons from "@/components/AnswerButtons";
import PredictionSlider from "@/components/PredictionSlider";
import CountdownTimer from "@/components/CountdownTimer";
import { motion } from "framer-motion";
import type { Question, Role } from "@/lib/types";

type DashboardState =
  | { status: "loading" }
  | { status: "no_question" }
  | { status: "ready"; question: Question; role: Role }
  | {
      status: "submitted";
      question: Question;
      role: Role;
      response: boolean | number;
      answerCount?: number;
    }
  | { status: "error"; message: string };

export default function DashboardPage() {
  const [state, setState] = useState<DashboardState>({ status: "loading" });
  const [answerCount, setAnswerCount] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const today = getTodayET();

    // Get today's question
    const { data: question } = await supabase
      .from("questions")
      .select("*")
      .eq("question_date", today)
      .single();

    if (!question) {
      setState({ status: "no_question" });
      return;
    }

    // Get or create assignment
    let { data: assignment } = await supabase
      .from("assignments")
      .select("*")
      .eq("user_id", user.id)
      .eq("question_id", question.id)
      .single();

    if (!assignment) {
      // Assign role: 70% answerer, 30% predictor
      const role: Role = Math.random() < 0.7 ? "answerer" : "predictor";
      const { data: newAssignment } = await supabase
        .from("assignments")
        .insert({
          user_id: user.id,
          question_id: question.id,
          role,
        })
        .select()
        .single();
      assignment = newAssignment;
    }

    if (!assignment) {
      setState({ status: "error", message: "Failed to assign role" });
      return;
    }

    // Check if already submitted
    if (assignment.role === "answerer") {
      const { data: answer } = await supabase
        .from("answers")
        .select("*")
        .eq("user_id", user.id)
        .eq("question_id", question.id)
        .single();

      if (answer) {
        // Get answer count
        const { count } = await supabase
          .from("answers")
          .select("*", { count: "exact", head: true })
          .eq("question_id", question.id);

        setState({
          status: "submitted",
          question,
          role: "answerer",
          response: answer.answer,
          answerCount: count || 0,
        });
        return;
      }
    } else {
      const { data: prediction } = await supabase
        .from("predictions")
        .select("*")
        .eq("user_id", user.id)
        .eq("question_id", question.id)
        .single();

      if (prediction) {
        setState({
          status: "submitted",
          question,
          role: "predictor",
          response: prediction.predicted_pct,
        });
        return;
      }
    }

    setState({ status: "ready", question, role: assignment.role as Role });
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Poll answer count when submitted as answerer
  useEffect(() => {
    if (state.status !== "submitted" || state.role !== "answerer") return;

    const fetchCount = async () => {
      const supabase = createClient();
      const { count } = await supabase
        .from("answers")
        .select("*", { count: "exact", head: true })
        .eq("question_id", state.question.id);
      if (count !== null) setAnswerCount(count);
    };

    fetchCount();
    const interval = setInterval(fetchCount, 15000);
    return () => clearInterval(interval);
  }, [state]);

  if (state.status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-6 h-6 border-2 border-navy/20 border-t-navy rounded-full animate-spin" />
      </div>
    );
  }

  if (state.status === "no_question") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6">
        <p className="text-navy/40 text-center">
          No question for today. Check back tomorrow.
        </p>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6">
        <p className="text-red-500/60 text-center text-sm">{state.message}</p>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-6 pt-12 pb-8">
      {/* Header */}
      <motion.p
        className="text-xs font-medium text-navy/30 uppercase tracking-widest mb-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        Today
      </motion.p>

      {state.status === "ready" && (
        <>
          <QuestionCard text={state.question.text} role={state.role} />
          {state.role === "answerer" ? (
            <AnswerButtons
              questionId={state.question.id}
              onSubmitted={loadData}
            />
          ) : (
            <PredictionSlider
              questionId={state.question.id}
              questionDate={state.question.question_date}
              onSubmitted={loadData}
            />
          )}
        </>
      )}

      {state.status === "submitted" && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-xs font-medium text-navy/50 uppercase tracking-widest mb-4">
            {state.role === "answerer"
              ? "You\u2019re an answerer today"
              : "You\u2019re a predictor today"}
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-navy leading-snug mb-8">
            {state.question.text}
          </h2>

          <div className="bg-white rounded-2xl p-5 border border-navy/5 mb-6">
            {state.role === "answerer" ? (
              <>
                <p className="text-sm text-navy/50 mb-1">Your answer</p>
                <p className="text-navy font-semibold text-xl">
                  {state.response ? "Yes" : "No"}
                </p>
                <p className="text-xs text-navy/30 mt-2">
                  Your answer is locked in.
                </p>
                {(answerCount ?? state.answerCount) !== undefined && (
                  <p className="text-sm text-navy/40 mt-3">
                    {answerCount ?? state.answerCount} people have answered so far
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="text-sm text-navy/50 mb-1">Your prediction</p>
                <p className="text-navy font-semibold text-xl">
                  {state.response as number}%
                </p>
                <p className="text-xs text-navy/30 mt-2">
                  Locked in. Results at midnight.
                </p>
              </>
            )}
          </div>

          <CountdownTimer />
        </motion.div>
      )}
    </div>
  );
}
