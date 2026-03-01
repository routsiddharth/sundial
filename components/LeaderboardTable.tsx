"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { formatScore } from "@/lib/utils";
import type { LeaderboardEntry } from "@/lib/types";

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  currentUserId: string;
}

const rankStyles: Record<number, string> = {
  1: "bg-amber-50 border-amber-200",
  2: "bg-gray-50 border-gray-200",
  3: "bg-orange-50 border-orange-200",
};

const rankLabels: Record<number, string> = {
  1: "1st",
  2: "2nd",
  3: "3rd",
};

export default function LeaderboardTable({
  entries,
  currentUserId,
}: LeaderboardTableProps) {
  return (
    <div className="space-y-2">
      {entries.map((entry, index) => {
        const isCurrentUser = entry.id === currentUserId;
        const isTopThree = entry.rank <= 3;

        return (
          <motion.div
            key={entry.id}
            className={`flex items-center gap-3 p-3.5 rounded-xl border transition-colors ${
              isCurrentUser
                ? "bg-navy/5 border-navy/15"
                : isTopThree
                ? rankStyles[entry.rank]
                : "bg-white border-navy/5"
            }`}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.03, duration: 0.3 }}
          >
            <div className="w-8 text-center">
              {isTopThree ? (
                <span className="text-sm font-bold text-navy">
                  {rankLabels[entry.rank]}
                </span>
              ) : (
                <span className="text-sm text-navy/40 font-medium">
                  {entry.rank}
                </span>
              )}
            </div>

            {entry.avatar_url ? (
              <Image
                src={entry.avatar_url}
                alt=""
                width={32}
                height={32}
                className="w-8 h-8 rounded-full"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-navy/10 flex items-center justify-center text-navy text-xs font-semibold">
                {(entry.name || "?")[0].toUpperCase()}
              </div>
            )}

            <div className="flex-1 min-w-0">
              <p
                className={`text-sm truncate ${
                  isCurrentUser ? "font-semibold text-navy" : "text-navy/80"
                }`}
              >
                {entry.name || "Anonymous"}
                {isCurrentUser && (
                  <span className="text-navy/40 font-normal ml-1">(you)</span>
                )}
              </p>
            </div>

            <div className="text-right flex-shrink-0">
              <p className="text-sm font-semibold text-navy">
                {formatScore(entry.total_score)}
              </p>
              {entry.current_streak > 0 && (
                <p className="text-[10px] text-navy/30">
                  {entry.current_streak}d streak
                </p>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
