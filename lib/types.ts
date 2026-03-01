export interface User {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  total_score: number;
  current_streak: number;
  longest_streak: number;
  created_at: string;
}

export interface Question {
  id: string;
  text: string;
  question_date: string;
  is_active: boolean;
  created_at: string;
}

export type Role = "answerer" | "predictor";

export interface Assignment {
  id: string;
  user_id: string;
  question_id: string;
  role: Role;
}

export interface Answer {
  id: string;
  user_id: string;
  question_id: string;
  answer: boolean;
  submitted_at: string;
}

export interface Prediction {
  id: string;
  user_id: string;
  question_id: string;
  predicted_pct: number;
  submitted_at: string;
}

export interface Result {
  id: string;
  question_id: string;
  actual_pct: number;
  total_answerers: number;
  total_predictors: number;
  resolved_at: string;
}

export interface Score {
  id: string;
  user_id: string;
  question_id: string;
  base_score: number;
  early_multiplier: number;
  rarity_multiplier: number;
  final_score: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string | null;
  avatar_url: string | null;
  total_score: number;
  current_streak: number;
  rank: number;
}

export interface ScoreBreakdown {
  base_score: number;
  early_multiplier: number;
  rarity_multiplier: number;
  final_score: number;
  rank: number;
  total_predictors: number;
}
