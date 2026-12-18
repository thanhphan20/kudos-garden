import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  jsonb,
  primaryKey,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["owner", "admin", "member"]);
export const kindEnum = pgEnum("kind", ["thanks", "kudos", "shout"]);

export const workspaces = pgTable("workspaces", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  inviteCode: text("invite_code")
    .notNull()
    .unique()
    .default(sql`replace(gen_random_uuid()::text, '-', '')`),
  rules: jsonb("rules").$type<{
    maxReceivePerDay?: number;
    maxGivePerDay?: number;
    shoutsPerWeek?: number;
  }>().notNull(),
  // Anyone may view a public garden; only the seeded default one is.
  isPublic: boolean("is_public").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const islands = pgTable("islands", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id),
  name: text("name").notNull(),
  colour: text("colour").notNull(),
  theme: text("theme").default("farm").notNull(),
  position: jsonb("position").$type<Record<string, number>>().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}, (t) => [
  check("islands_colour_hex", sql`${t.colour} ~ '^#[0-9a-fA-F]{6}$'`),
  check("islands_theme_check", sql`${t.theme} IN (
    'farm', 'orchard', 'fairy', 'lake', 'meadow', 'camp',
    'zen', 'tropical', 'lighthouse', 'greenhouse', 'snow', 'oasis'
  )`),
]);

export const members = pgTable("members", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id),
  userId: uuid("user_id"),
  displayName: text("display_name").notNull(),
  email: text("email"),
  role: roleEnum("role").default("member").notNull(),
  islandId: uuid("island_id")
    .notNull()
    .references(() => islands.id),
  islandChosenAt: timestamp("island_chosen_at", { withTimezone: true }),
  palette: jsonb("palette").$type<string[]>().notNull(),
  hidden: boolean("hidden").default(false).notNull(),
  // Set by an admin; a banned member cannot give kudos or rejoin as a new member.
  bannedAt: timestamp("banned_at", { withTimezone: true }),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  // Who added a placeholder member (migration 0009 limits this to 5 a day). Never readable by clients.
  createdBy: uuid("created_by").default(sql`auth.uid()`),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}, (t) => [
  uniqueIndex("members_workspace_user_active")
    .on(t.workspaceId, t.userId)
    .where(sql`${t.userId} IS NOT NULL AND ${t.deletedAt} IS NULL`),
]);

export const kudos = pgTable("kudos", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id),
  toMember: uuid("to_member")
    .notNull()
    .references(() => members.id),
  fromMember: uuid("from_member")
    .notNull()
    .references(() => members.id),
  kind: kindEnum("kind").notNull(),
  note: varchar("note", { length: 80 }),
  flower: jsonb("flower").$type<Record<string, unknown>>().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const seenMarks = pgTable("seen_marks", {
  memberId: uuid("member_id")
    .primaryKey()
    .references(() => members.id),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull(),
});

// The announcement banner shown in a garden. Bounds (length, tone, http(s) link) are CHECKs in 0005.
export const banners = pgTable("banners", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id),
  message: text("message").notNull(),
  material: text("material").$type<"straw" | "wood" | "hedge" | "flowers">().default("straw").notNull(),
  tone: text("tone").$type<"info" | "success" | "warning">().default("info").notNull(),
  linkUrl: text("link_url"),
  active: boolean("active").default(false).notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// Words that kudos notes and display names may not contain (migration 0009). Admin-only.
export const blockedWords = pgTable("blocked_words", {
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id),
  word: text("word").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}, (t) => [primaryKey({ columns: [t.workspaceId, t.word] })]);
