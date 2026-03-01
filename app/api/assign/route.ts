import { createServerSupabaseClient } from "@/lib/supabase-server";
import { getTodayET } from "@/lib/utils";
import { NextResponse } from "next/server";

export async function POST() {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = getTodayET();

  // Get today's question
  const { data: question } = await supabase
    .from("questions")
    .select("*")
    .eq("question_date", today)
    .single();

  if (!question) {
    return NextResponse.json(
      { error: "No question for today" },
      { status: 404 }
    );
  }

  // Check existing assignment
  const { data: existing } = await supabase
    .from("assignments")
    .select("*")
    .eq("user_id", user.id)
    .eq("question_id", question.id)
    .single();

  if (existing) {
    return NextResponse.json({ assignment: existing, question });
  }

  // Assign: 70% answerer, 30% predictor
  const role = Math.random() < 0.7 ? "answerer" : "predictor";
  const { data: assignment, error } = await supabase
    .from("assignments")
    .insert({
      user_id: user.id,
      question_id: question.id,
      role,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ assignment, question });
}
