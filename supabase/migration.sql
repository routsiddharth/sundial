-- Sundial Database Schema
-- Run this in Supabase SQL Editor

-- Users table
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text,
  avatar_url text,
  total_score float default 0,
  current_streak int default 0,
  longest_streak int default 0,
  created_at timestamptz default now()
);

-- Questions table
create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  question_date date unique not null,
  is_active boolean default false,
  created_at timestamptz default now()
);

-- Assignments table
create table if not exists assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  question_id uuid references questions(id) on delete cascade,
  role text check (role in ('answerer', 'predictor')) not null,
  created_at timestamptz default now(),
  unique(user_id, question_id)
);

-- Answers table
create table if not exists answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  question_id uuid references questions(id) on delete cascade,
  answer boolean not null,
  submitted_at timestamptz default now(),
  unique(user_id, question_id)
);

-- Predictions table
create table if not exists predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  question_id uuid references questions(id) on delete cascade,
  predicted_pct float not null check (predicted_pct >= 0 and predicted_pct <= 100),
  submitted_at timestamptz default now(),
  unique(user_id, question_id)
);

-- Results table
create table if not exists results (
  id uuid primary key default gen_random_uuid(),
  question_id uuid references questions(id) on delete cascade unique,
  actual_pct float not null,
  total_answerers int not null,
  total_predictors int not null,
  resolved_at timestamptz default now()
);

-- Scores table
create table if not exists scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  question_id uuid references questions(id) on delete cascade,
  base_score float not null,
  early_multiplier float default 1.0,
  rarity_multiplier float default 1.0,
  final_score float not null,
  unique(user_id, question_id)
);

-- Indexes for performance
create index if not exists idx_assignments_user on assignments(user_id);
create index if not exists idx_assignments_question on assignments(question_id);
create index if not exists idx_answers_question on answers(question_id);
create index if not exists idx_predictions_question on predictions(question_id);
create index if not exists idx_scores_question on scores(question_id);
create index if not exists idx_scores_user on scores(user_id);
create index if not exists idx_questions_date on questions(question_date);
create index if not exists idx_users_total_score on users(total_score desc);

-- Row Level Security
alter table users enable row level security;
alter table questions enable row level security;
alter table assignments enable row level security;
alter table answers enable row level security;
alter table predictions enable row level security;
alter table results enable row level security;
alter table scores enable row level security;

-- Users: can read all (for leaderboard), can update own
create policy "Users can read all profiles" on users for select using (true);
create policy "Users can update own profile" on users for update using (auth.uid() = id);
create policy "Users can insert own profile" on users for insert with check (auth.uid() = id);

-- Questions: anyone authenticated can read
create policy "Authenticated users can read questions" on questions for select using (auth.role() = 'authenticated');

-- Assignments: users can read own, insert own
create policy "Users can read own assignments" on assignments for select using (auth.uid() = user_id);
create policy "Users can insert own assignments" on assignments for insert with check (auth.uid() = user_id);

-- Answers: users can read own, insert own
create policy "Users can read own answers" on answers for select using (auth.uid() = user_id);
create policy "Users can insert own answers" on answers for insert with check (auth.uid() = user_id);

-- Predictions: users can read own, insert own
create policy "Users can read own predictions" on predictions for select using (auth.uid() = user_id);
create policy "Users can insert own predictions" on predictions for insert with check (auth.uid() = user_id);

-- Results: public after resolution
create policy "Anyone can read results" on results for select using (true);

-- Scores: users can read own, public for leaderboard
create policy "Users can read all scores" on scores for select using (true);

-- Service role bypass for the resolve endpoint (service_role key bypasses RLS by default)
