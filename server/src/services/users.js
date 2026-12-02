// Code generated with AI assistance (Claude, Anthropic / Gemini), declared per the CIS046-3 brief.
// The ONLY place that decides which user fields may leave the server.
// passwordHash is never included, and email only goes to the account owner or admins.
export function toOwnUser(user) {
  return {
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    avatar: user.avatar,
    bio: user.bio,
    role: user.role ?? 'player',
    totalPoints: user.totalPoints,
    currentStreak: user.currentStreak,
    bestStreak: user.bestStreak,
    roundsPlayed: user.roundsPlayed,
    roundsWon: user.roundsWon,
    createdAt: user.createdAt,
  };
}

export function toAdminUser(user) {
  return {
    id: user._id.toHexString(),
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    avatar: user.avatar,
    bio: user.bio,
    role: user.role ?? 'player',
    disabled: Boolean(user.disabled),
    totalPoints: user.totalPoints,
    currentStreak: user.currentStreak,
    bestStreak: user.bestStreak,
    roundsPlayed: user.roundsPlayed,
    roundsWon: user.roundsWon,
    createdAt: user.createdAt,
  };
}
