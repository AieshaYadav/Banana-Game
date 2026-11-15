// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
// The ONLY place that decides which user fields may leave the server.
// password_hash is never included, and email only goes to the account owner.
export function toOwnUser(row) {
  return {
    username: row.username,
    email: row.email,
    displayName: row.display_name,
    avatar: row.avatar,
    bio: row.bio,
    totalPoints: row.total_points,
    currentStreak: row.current_streak,
    bestStreak: row.best_streak,
    roundsPlayed: row.rounds_played,
    roundsWon: row.rounds_won,
    createdAt: row.created_at,
  };
}
