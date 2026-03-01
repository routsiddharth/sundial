"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import LeaderboardTable from "@/components/LeaderboardTable";
import type { LeaderboardEntry } from "@/lib/types";
import { motion } from "framer-motion";

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      setCurrentUserId(user.id);

      const { data: users } = await supabase
        .from("users")
        .select("id, name, avatar_url, total_score, current_streak")
        .order("total_score", { ascending: false });

      if (users) {
        const ranked: LeaderboardEntry[] = users.map((u, i) => ({
          ...u,
          rank: i + 1,
        }));
        setEntries(ranked);
      }
      setLoading(false);
    }

    load();
  }, []);

  const filtered = search
    ? entries.filter((e) =>
        (e.name || "").toLowerCase().includes(search.toLowerCase())
      )
    : entries;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-6 h-6 border-2 border-navy/20 border-t-navy rounded-full animate-spin" />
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
        Leaderboard
      </motion.p>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search by name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl border border-navy/10 bg-white text-sm text-navy placeholder:text-navy/30 focus:outline-none focus:border-navy/25 transition-colors"
        />
      </div>

      {entries.length === 0 ? (
        <p className="text-navy/40 text-center mt-20">
          No scores yet. Play today&apos;s question to get on the board.
        </p>
      ) : (
        <LeaderboardTable entries={filtered} currentUserId={currentUserId} />
      )}
    </div>
  );
}
