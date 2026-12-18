export const MAX_ISLANDS = 8;

/** Ask once, and only where there is a real choice: the viewer joined, never picked, and 2+ islands exist. */
export function needsIslandPick(
  me: { island_chosen_at?: string | null } | null,
  islands: readonly unknown[],
): boolean {
  return me !== null && !me.island_chosen_at && islands.length >= 2;
}

const MESSAGES: Record<string, string> = {
  ISLAND_LIMIT: `This garden already has ${MAX_ISLANDS} islands.`,
  BLOCKED_WORDS: "That name isn’t allowed. Try another one.",
  BANNED: "You can’t change teams right now.",
  FORBIDDEN: "You need to be a member of this garden to do that.",
  ISLAND_IS_MAIN: "The main island can’t be deleted.",
  ISLAND_HAS_MEMBERS: "Move everyone off this island before deleting it.",
  ISLAND_UNAVAILABLE: "That island is no longer available.",
};

/** Maps an RPC/trigger error message (the exception code) to something a person can act on. */
export function islandErrorMessage(message: string | undefined): string {
  const code = Object.keys(MESSAGES).find((key) => message?.includes(key));
  return code ? MESSAGES[code] : "Something went wrong. Please try again.";
}
