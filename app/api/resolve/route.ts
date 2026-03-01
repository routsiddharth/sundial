import { createServiceRoleClient } from "@/lib/supabase-server";
import {
  calculateBaseScore,
  calculateEarlyMultiplier,
  calculateRarityMultiplier,
  calculateFinalScore,
  hoursElapsed,
} from "@/lib/scoring";
import { getTodayET, getMidnightET } from "@/lib/utils";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceRoleClient();
  const today = getTodayET();

  // Find the active question (today's or the most recent one that needs resolving)
  // We resolve the question whose date is today (which was live yesterday-to-today)
  // Actually, we resolve the question that just ended — so we look for the question
  // whose question_date matches today, since it went live at midnight today and
  // should be resolved at the NEXT midnight. Let's resolve yesterday's question.
  const yesterday = new Date();
  const et = new Date(
    yesterday.toLocaleString("en-US", { timeZone: "America/New_York" })
  );
  et.setDate(et.getDate() - 1);
  const yesterdayStr = et.toISOString().split("T")[0];

  const { data: question } = await supabase
    .from("questions")
    .select("*")
    .eq("question_date", yesterdayStr)
    .single();

  if (!question) {
    return NextResponse.json(
      { message: "No question to resolve for yesterday" },
      { status: 200 }
    );
  }

  // Check if already resolved
  const { data: existingResult } = await supabase
    .from("results")
    .select("id")
    .eq("question_id", question.id)
    .single();

  if (existingResult) {
    return NextResponse.json(
      { message: "Already resolved" },
      { status: 200 }
    );
  }

  // 1. Calculate actual_pct from answers
  const { data: answers } = await supabase
    .from("answers")
    .select("answer")
    .eq("question_id", question.id);

  if (!answers || answers.length === 0) {
    return NextResponse.json(
      { message: "No answers submitted" },
      { status: 200 }
    );
  }

  const yesCount = answers.filter((a) => a.answer === true).length;
  const actualPct = (yesCount / answers.length) * 100;

  // 2. Get all predictions
  const { data: predictions } = await supabase
    .from("predictions")
    .select("*")
    .eq("question_id", question.id);

  const totalPredictors = predictions?.length || 0;

  // 3. Store result
  await supabase.from("results").insert({
    question_id: question.id,
    actual_pct: actualPct,
    total_answerers: answers.length,
    total_predictors: totalPredictors,
  });

  // 4. Score each predictor
  if (predictions && predictions.length > 0) {
    const questionLiveAt = getMidnightET(question.question_date);

    // Calculate absolute errors for ranking
    const predictorErrors = predictions.map((p) => ({
      ...p,
      absError: Math.abs(p.predicted_pct - actualPct),
    }));

    // Sort by error (ascending — lowest error = best)
    predictorErrors.sort((a, b) => a.absError - b.absError);

    // Assign ranks (1-based)
    const ranked = predictorErrors.map((p, i) => ({
      ...p,
      rank: i + 1,
    }));

    const scoreInserts = [];
    const userScoreUpdates: { userId: string; finalScore: number }[] = [];

    for (const p of ranked) {
      const baseScore = calculateBaseScore(p.predicted_pct, actualPct);
      const hours = hoursElapsed(new Date(p.submitted_at), questionLiveAt);
      const earlyMult = calculateEarlyMultiplier(hours);
      const rarityMult = calculateRarityMultiplier(p.rank, totalPredictors);
      const finalScore = calculateFinalScore(baseScore, earlyMult, rarityMult);

      scoreInserts.push({
        user_id: p.user_id,
        question_id: question.id,
        base_score: baseScore,
        early_multiplier: earlyMult,
        rarity_multiplier: rarityMult,
        final_score: finalScore,
      });

      userScoreUpdates.push({ userId: p.user_id, finalScore });
    }

    // Batch insert scores
    await supabase.from("scores").insert(scoreInserts);

    // Update user total scores
    for (const update of userScoreUpdates) {
      const { data: user } = await supabase
        .from("users")
        .select("total_score")
        .eq("id", update.userId)
        .single();

      if (user) {
        await supabase
          .from("users")
          .update({ total_score: user.total_score + update.finalScore })
          .eq("id", update.userId);
      }
    }
  }

  // 5. Update streaks for all participants
  const { data: allAssignments } = await supabase
    .from("assignments")
    .select("user_id")
    .eq("question_id", question.id);

  if (allAssignments) {
    const participantIds = new Set<string>();

    for (const a of allAssignments) {
      // Check if they actually submitted
      const { data: answer } = await supabase
        .from("answers")
        .select("id")
        .eq("user_id", a.user_id)
        .eq("question_id", question.id)
        .single();

      const { data: prediction } = await supabase
        .from("predictions")
        .select("id")
        .eq("user_id", a.user_id)
        .eq("question_id", question.id)
        .single();

      if (answer || prediction) {
        participantIds.add(a.user_id);
      }
    }

    for (const userId of Array.from(participantIds)) {
      const { data: user } = await supabase
        .from("users")
        .select("current_streak, longest_streak")
        .eq("id", userId)
        .single();

      if (user) {
        const newStreak = user.current_streak + 1;
        const newLongest = Math.max(newStreak, user.longest_streak);
        await supabase
          .from("users")
          .update({
            current_streak: newStreak,
            longest_streak: newLongest,
          })
          .eq("id", userId);
      }
    }

    // Reset streaks for users who didn't participate
    // (Get all users, subtract participants)
    const { data: allUsers } = await supabase.from("users").select("id");
    if (allUsers) {
      for (const u of allUsers) {
        if (!participantIds.has(u.id)) {
          await supabase
            .from("users")
            .update({ current_streak: 0 })
            .eq("id", u.id);
        }
      }
    }
  }

  // 6. Set today's question as active (deactivate old one)
  await supabase
    .from("questions")
    .update({ is_active: false })
    .eq("id", question.id);

  const { data: todayQuestion } = await supabase
    .from("questions")
    .select("id")
    .eq("question_date", today)
    .single();

  if (todayQuestion) {
    await supabase
      .from("questions")
      .update({ is_active: true })
      .eq("id", todayQuestion.id);
  }

  return NextResponse.json({
    message: "Resolved successfully",
    actualPct,
    totalAnswerers: answers.length,
    totalPredictors,
  });
}
