// Migration 0009 in PGlite: blocked words, anti-spam limits and member delete/purge.
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const db = new PGlite();
const dir = "supabase/migrations";

beforeAll(async () => {
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `);
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(`${dir}/${file}`, "utf8"));
  }
}, 60_000);

async function as<T = Record<string, unknown>>(user: string | null, sql: string, params: unknown[] = [], role = "authenticated") {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? ""]);
    await tx.exec(`set local role ${role}`);
    return tx.query<T>(sql, params);
  });
}

/** members[0] is the owner, members[1] an admin, the rest plain members; all are signed in. */
async function workspace(size = 5) {
  const ws = randomUUID();
  const island = randomUUID();
  await db.query("insert into workspaces (id, name, slug, rules) values ($1, 'w', $2, '{}')", [ws, ws]);
  await db.query("insert into islands (id, workspace_id, name, colour, position) values ($1, $2, 'i', '#4f6a33', '{}')", [island, ws]);
  const members = [];
  for (let i = 0; i < size; i++) {
    const m = { id: randomUUID(), user: randomUUID() };
    await db.query(
      "insert into members (id, workspace_id, user_id, display_name, role, island_id, palette) values ($1, $2, $3, 'm', $4, $5, '[]')",
      [m.id, ws, m.user, ["owner", "admin"][i] ?? "member", island],
    );
    members.push(m);
  }
  return { ws, island, members };
}

const give = (user: string, ws: string, to: string, note: string | null = null, kind = "thanks") =>
  as(user, "select * from create_kudos($1, $2, $3, $4, '{}')", [ws, to, kind, note]);
const age = (ws: string, interval: string) =>
  db.query(`update kudos set created_at = created_at - interval '${interval}' where workspace_id = $1`, [ws]);
const addWord = (ws: string, word: string) => db.query("insert into blocked_words (workspace_id, word) values ($1, $2)", [ws, word]);
const blocked = async (ws: string, text: string) =>
  (await db.query<{ b: boolean }>("select contains_blocked_word($1, $2) as b", [ws, text])).rows[0].b;

describe("blocked words", () => {
  it("seeds every workspace, existing or new, with a moderate starter list", async () => {
    const { ws } = await workspace();
    const { rows } = await db.query<{ n: number }>("select count(*)::int as n from blocked_words where workspace_id = $1", [ws]);
    expect(rows[0].n).toBeGreaterThanOrEqual(60);
    expect(rows[0].n).toBeLessThanOrEqual(120);
    const seeded = await db.query("select 1 from workspaces w where not exists (select 1 from blocked_words b where b.workspace_id = w.id)");
    expect(seeded.rows).toEqual([]);
  });

  it("blocks them in a kudos note, with variants and diacritics", async () => {
    const { ws, members: [, a, b] } = await workspace();
    for (const note of ["fuck you", "FUCK", "what the f.u.c.k", "f u c k", "fuuuuck", "sh1t", "a$$hole", "đ.m mày", "DM me", "ĐỊT mẹ", "dit me", "vãi LỒN", "đéo"]) {
      await expect(give(a.user, ws, b.id, note), note).rejects.toThrow("BLOCKED_WORDS");
    }
    expect((await give(a.user, ws, b.id, "Thanks a lot for the help!")).rows).toHaveLength(1);
  });

  it("does not block innocent words that contain or resemble a blocked one", async () => {
    const { ws, members: [, a, b, c] } = await workspace();
    await addWord(ws, "lon");
    expect(await blocked(ws, "lon")).toBe(true);
    const fine = ["long", "access", "class", "assistant", "grass", "thorny", "Cảm ơn các bạn", "buổi sáng", "đeo kính", "bánh dẻo", "Nhà văn", "sassy"];
    for (const note of fine) expect(await blocked(ws, note), note).toBe(false);
    // Through the real entry point too, and a null or blank note is fine.
    for (const [to, note] of [[b.id, "long"], [c.id, "access class"], [b.id, null], [c.id, "  "]] as const) {
      await expect(give(a.user, ws, to, note), String(note)).resolves.toBeDefined();
      await age(ws, "61 seconds");
    }
  });

  it("only blocks accented slurs as written, so plain spellings of common words pass", async () => {
    const { ws } = await workspace();
    expect(await blocked(ws, "lồn")).toBe(true);
    expect(await blocked(ws, "LỒN")).toBe(true);
    expect(await blocked(ws, "lon")).toBe(false);
    expect(await blocked(ws, "cac ban")).toBe(false);
    expect(await blocked(ws, "buoi sang")).toBe(false);
  });

  it("blocks display names on join, on adding a person and on renaming", async () => {
    const { ws, island, members: [, , a] } = await workspace();
    const { invite_code } = (await db.query<{ invite_code: string }>("select invite_code from workspaces where id = $1", [ws])).rows[0];
    const join = (name: string) => as(randomUUID(), "select * from join_workspace($1, $2)", [invite_code, name]);
    await expect(join("Dm")).rejects.toThrow("BLOCKED_WORDS");
    await expect(join("ĐỊT mẹ")).rejects.toThrow("BLOCKED_WORDS");
    await expect(join("Long")).resolves.toBeDefined();

    const add = (name: string) =>
      as(a.user, "insert into members (workspace_id, display_name, island_id, palette) values ($1, $2, $3, '[]')", [ws, name, island]);
    await expect(add("fuck")).rejects.toThrow("BLOCKED_WORDS");
    await expect(add("Class Access")).resolves.toBeDefined();

    const rename = (name: string) => as(a.user, "update members set display_name = $2 where id = $1", [a.id, name]);
    await expect(rename("vcl")).rejects.toThrow("BLOCKED_WORDS");
    await expect(rename("Anh")).resolves.toBeDefined();
    // Other columns still update when the stored name is already fine.
    expect((await as(a.user, "update members set hidden = true where id = $1", [a.id])).affectedRows).toBe(1);
  });

  it("blocks the owner's name when creating a workspace", async () => {
    await expect(as(randomUUID(), "select * from create_workspace('Acme', 'shit')")).rejects.toThrow("BLOCKED_WORDS");
    await expect(as(randomUUID(), "select * from create_workspace('Acme', 'Ann')")).resolves.toBeDefined();
  });

  it("does not filter admins, the admin RPCs or the server", async () => {
    const { ws, members: [owner, admin, a, b] } = await workspace();
    await expect(as(owner.user, "update members set display_name = 'fuck' where id = $1", [owner.id])).resolves.toBeDefined();
    await expect(as(admin.user, "update members set display_name = 'dm' where id = $1", [a.id])).resolves.toBeDefined();
    await expect(as(owner.user, "select admin_set_member($1, 'shit', null, null, null)", [a.id])).resolves.toBeDefined();
    const made = await as<{ id: string }>(owner.user, "select * from admin_create_kudos($1, $2, $3, 'thanks', 'fuck', '{}')", [ws, a.id, b.id]);
    await expect(
      as(owner.user, "select * from admin_update_kudos($1, $2, $3, 'thanks', 'shit', '{}')", [made.rows[0].id, a.id, b.id]),
    ).resolves.toBeDefined();
    await expect(db.query("update members set display_name = 'fuck' where id = $1", [b.id])).resolves.toBeDefined();
  });

  it("is readable and editable by workspace admins only", async () => {
    const { ws, members: [owner, admin, a] } = await workspace();
    const other = await workspace();
    const list = (user: string, w = ws) => as(user, "select word from blocked_words where workspace_id = $1", [w]);
    expect((await list(owner.user)).rows.length).toBeGreaterThan(50);
    expect((await list(admin.user)).rows.length).toBeGreaterThan(50);
    expect((await list(a.user)).rows).toEqual([]);
    expect((await list(owner.user, other.ws)).rows).toEqual([]);
    expect((await as(null, "select word from blocked_words", [], "anon").catch((e) => String(e))) as string).toContain("permission denied");

    const insert = (user: string, word: string, w = ws) =>
      as(user, "insert into blocked_words (workspace_id, word) values ($1, $2)", [w, word]);
    await insert(admin.user, "mylittleword");
    await expect(insert(a.user, "another")).rejects.toThrow("row-level security");
    await expect(insert(owner.user, "elsewhere", other.ws)).rejects.toThrow("row-level security");
    await expect(insert(owner.user, "mylittleword")).rejects.toThrow("duplicate key");
    await expect(insert(owner.user, " padded ")).rejects.toThrow("blocked_words_word_shape");
    await expect(insert(owner.user, "x".repeat(41))).rejects.toThrow("blocked_words_word_shape");

    const remove = (user: string, word: string) =>
      as(user, "delete from blocked_words where workspace_id = $1 and word = $2", [ws, word]);
    expect((await remove(a.user, "mylittleword")).affectedRows).toBe(0);
    expect((await remove(admin.user, "mylittleword")).affectedRows).toBe(1);
    await expect(as(owner.user, "update blocked_words set word = 'x'")).rejects.toThrow("permission denied");
    expect(await blocked(ws, "mylittleword")).toBe(false);
  });

  it("cannot be used by clients to probe the list", async () => {
    const { ws, members: [owner] } = await workspace();
    await expect(as(owner.user, "select contains_blocked_word($1, 'fuck')", [ws])).rejects.toThrow("permission denied");
    await expect(as(owner.user, "select moderation_norm('x', true, true)")).rejects.toThrow("permission denied");
  });

  it("picks up words an admin adds", async () => {
    const { ws, members: [, a, b] } = await workspace();
    await expect(give(a.user, ws, b.id, "kudos to the grinch")).resolves.toBeDefined();
    await age(ws, "61 seconds");
    await addWord(ws, "grinch");
    await expect(give(a.user, ws, b.id, "the Grinch rules")).rejects.toThrow("BLOCKED_WORDS");
  });
});

describe("anti-spam", () => {
  it("allows 3 kudos per minute per giver, then SLOW_DOWN", async () => {
    const { ws, members: [, a, b, c, d] } = await workspace();
    for (const to of [b, c, d]) await give(a.user, ws, to.id);
    await expect(give(a.user, ws, b.id)).rejects.toThrow("SLOW_DOWN");
    // Other givers are not affected, and the minute passes.
    await expect(give(b.user, ws, c.id)).resolves.toBeDefined();
    await age(ws, "61 seconds");
    await expect(give(a.user, ws, b.id)).resolves.toBeDefined();
  });

  it("counts soft-deleted kudos in the burst, so deleting them is no reset", async () => {
    const { ws, members: [, a, b, c, d] } = await workspace();
    for (const to of [b, c, d]) await give(a.user, ws, to.id);
    await db.query("update kudos set deleted_at = now() where workspace_id = $1", [ws]);
    await expect(give(a.user, ws, b.id)).rejects.toThrow("SLOW_DOWN");
  });

  it("rejects the same note to the same person within 24 hours", async () => {
    const { ws, members: [, a, b, c] } = await workspace();
    await give(a.user, ws, b.id, "Great job on the demo!");
    await expect(give(a.user, ws, b.id, "great   JOB on the demo")).rejects.toThrow("DUPLICATE_KUDOS");
    await expect(give(a.user, ws, b.id, "Great job on the demo", "kudos")).rejects.toThrow("DUPLICATE_KUDOS");
    // A different person, a different giver and a different note are all fine.
    await expect(give(a.user, ws, c.id, "Great job on the demo!")).resolves.toBeDefined();
    await expect(give(c.user, ws, b.id, "Great job on the demo!")).resolves.toBeDefined();
    await age(ws, "61 seconds");
    await expect(give(a.user, ws, b.id, "Great job on the slides!")).resolves.toBeDefined();
    await age(ws, "25 hours");
    await expect(give(a.user, ws, b.id, "Great job on the demo!")).resolves.toBeDefined();
  });

  it("does not treat kudos without a note, or a deleted duplicate, as duplicates", async () => {
    const { ws, members: [, a, b] } = await workspace();
    await give(a.user, ws, b.id);
    await give(a.user, ws, b.id, "  ");
    await give(a.user, ws, b.id, "hi there");
    await age(ws, "61 seconds");
    await db.query("update kudos set deleted_at = now() where note = 'hi there'");
    await expect(give(a.user, ws, b.id, "hi there")).resolves.toBeDefined();
  });

  it("keeps the existing checks and the daily limits ahead of the burst limit", async () => {
    const { ws, members: [, a, b] } = await workspace(4);
    await db.query("update workspaces set rules = '{\"maxGivePerDay\":1}' where id = $1", [ws]);
    await give(a.user, ws, b.id);
    await expect(give(a.user, ws, b.id)).rejects.toThrow("GIVE_LIMIT");
    await expect(give(a.user, ws, a.id)).rejects.toThrow("SELF_KUDOS");
  });

  it("limits non-admins to 5 added people per creator per day", async () => {
    const { ws, island, members: [owner, , a, b] } = await workspace();
    const add = (user: string, n: number) =>
      as(user, "insert into members (workspace_id, display_name, island_id, palette) values ($1, $2, $3, '[]')", [ws, `Guest ${n}`, island]);
    for (let i = 0; i < 5; i++) await add(a.user, i);
    await expect(add(a.user, 5)).rejects.toThrow("MEMBER_LIMIT");
    // Per creator: b is unaffected, and admins are not limited.
    await expect(add(b.user, 0)).resolves.toBeDefined();
    for (let i = 0; i < 6; i++) await add(owner.user, i);
    // It resets with the UTC day.
    await db.query(
      "update members set created_at = (date_trunc('day', now() at time zone 'utc') at time zone 'utc') - interval '1 second' where created_by = $1",
      [a.user],
    );
    await expect(add(a.user, 6)).resolves.toBeDefined();
  });

  it("records the real creator even if the client names someone else, and hides created_by", async () => {
    const { ws, island, members: [, , a, b] } = await workspace();
    const insert = (user: string, as_: string) =>
      as(user, "insert into members (workspace_id, display_name, island_id, palette, created_by) values ($1, 'x', $2, '[]', $3) returning id", [ws, island, as_]);
    for (let i = 0; i < 5; i++) await insert(a.user, b.user);
    await expect(insert(a.user, randomUUID())).rejects.toThrow("MEMBER_LIMIT");
    const { rows } = await db.query<{ n: number }>("select count(*)::int as n from members where created_by = $1", [a.user]);
    expect(rows[0].n).toBe(5);
    await expect(as(a.user, "select created_by from members")).rejects.toThrow("permission denied");
    await expect(as(a.user, "update members set created_by = $2 where id = $1", [a.id, randomUUID()])).rejects.toThrow("FORBIDDEN");
  });

  it("does not count joining a garden as adding a person", async () => {
    const { ws } = await workspace();
    const { invite_code } = (await db.query<{ invite_code: string }>("select invite_code from workspaces where id = $1", [ws])).rows[0];
    const user = randomUUID();
    await as(user, "select * from join_workspace($1, 'Newcomer')", [invite_code]);
    const { rows } = await db.query<{ created_by: string }>("select created_by from members where user_id = $1", [user]);
    expect(rows[0].created_by).toBe(user);
  });
});

describe("deleting members", () => {
  const setDeleted = (user: string | null, id: string, deleted: boolean, role = "authenticated") =>
    as(user, "select admin_set_member_deleted($1, $2)", [id, deleted], role);
  const purge = (user: string | null, id: string, role = "authenticated") =>
    as(user, "select admin_purge_member($1)", [id], role);
  const deletedAt = async (id: string) =>
    (await db.query<{ deleted_at: string | null }>("select deleted_at from members where id = $1", [id])).rows[0]?.deleted_at;

  it("soft-deletes and restores a member, leaving their kudos alone", async () => {
    const { ws, members: [owner, , a, b] } = await workspace();
    await give(a.user, ws, b.id, "one");
    await setDeleted(owner.user, b.id, true);
    expect(await deletedAt(b.id)).not.toBeNull();
    expect((await db.query("select 1 from kudos where to_member = $1 and deleted_at is null", [b.id])).rows).toHaveLength(1);
    // Gone from the garden and from the pickers: clients only list members that are not deleted.
    expect((await as(a.user, "select id from members where workspace_id = $1 and deleted_at is null", [ws])).rows.map((r) => r.id)).not.toContain(b.id);
    await expect(give(a.user, ws, b.id, "two")).rejects.toThrow("BAD_TARGET");
    await expect(give(b.user, ws, a.id)).rejects.toThrow("NOT_MEMBER");
    // Deleting twice keeps the first timestamp; restoring brings them back.
    const first = await deletedAt(b.id);
    await setDeleted(owner.user, b.id, true);
    expect(await deletedAt(b.id)).toEqual(first);
    await setDeleted(owner.user, b.id, false);
    expect(await deletedAt(b.id)).toBeNull();
    await age(ws, "61 seconds");
    await expect(give(a.user, ws, b.id, "two")).resolves.toBeDefined();
  });

  it("lets an admin remove plain members but not other admins or owners", async () => {
    const { ws, members: [owner, admin, a] } = await workspace();
    await setDeleted(admin.user, a.id, true);
    await setDeleted(admin.user, a.id, false);
    await expect(setDeleted(admin.user, owner.id, true)).rejects.toThrow("FORBIDDEN");
    await expect(setDeleted(admin.user, owner.id, false)).rejects.toThrow("FORBIDDEN");
    const other = await db.query<{ id: string }>(
      "insert into members (workspace_id, user_id, display_name, role, island_id, palette) select $1, gen_random_uuid(), 'a2', 'admin', island_id, '[]' from members where id = $2 returning id",
      [ws, a.id],
    );
    await expect(setDeleted(admin.user, other.rows[0].id, true)).rejects.toThrow("FORBIDDEN");
    await setDeleted(owner.user, other.rows[0].id, true);
    expect(await deletedAt(other.rows[0].id)).not.toBeNull();
  });

  it("never lets anyone delete themselves, and keeps the last owner", async () => {
    const { ws, island, members: [owner, admin, a] } = await workspace();
    await expect(setDeleted(admin.user, admin.id, true)).rejects.toThrow("SELF_DELETE");
    await expect(setDeleted(a.user, a.id, true)).rejects.toThrow("FORBIDDEN");
    await expect(setDeleted(owner.user, owner.id, true)).rejects.toThrow("LAST_OWNER");
    await db.query("insert into members (workspace_id, user_id, display_name, role, island_id, palette) values ($1, $2, 'o2', 'owner', $3, '[]')", [
      ws, randomUUID(), island,
    ]);
    await expect(setDeleted(owner.user, owner.id, true)).rejects.toThrow("SELF_DELETE");
    expect(await deletedAt(owner.id)).toBeNull();
  });

  it("refuses strangers, other workspaces, anon and bad ids", async () => {
    const { members: [, , a, b] } = await workspace();
    const other = await workspace();
    await expect(setDeleted(a.user, b.id, true)).rejects.toThrow("FORBIDDEN");
    await expect(setDeleted(other.members[0].user, b.id, true)).rejects.toThrow("FORBIDDEN");
    await expect(setDeleted(other.members[0].user, randomUUID(), true)).rejects.toThrow("FORBIDDEN");
    await expect(setDeleted(null, b.id, true, "anon")).rejects.toThrow("permission denied");
    await expect(as(other.members[0].user, "select admin_set_member_deleted($1, null)", [b.id])).rejects.toThrow("BAD_INPUT");
    expect(await deletedAt(b.id)).toBeNull();
  });

  it("will not restore someone who has since joined again", async () => {
    const { ws, island, members: [owner, , a] } = await workspace();
    await setDeleted(owner.user, a.id, true);
    await db.query("insert into members (workspace_id, user_id, display_name, island_id, palette) values ($1, $2, 'again', $3, '[]')", [ws, a.user, island]);
    await expect(setDeleted(owner.user, a.id, false)).rejects.toThrow("ALREADY_ACTIVE");
  });

  it("purges only deleted members with no kudos, who are not owners", async () => {
    const { ws, island, members: [owner, admin, a, b, c] } = await workspace(6);
    await expect(purge(owner.user, a.id)).rejects.toThrow("MEMBER_NOT_DELETED");

    // Kudos given or received, even soft-deleted ones, keep a member.
    await give(a.user, ws, b.id);
    await setDeleted(owner.user, a.id, true);
    await setDeleted(owner.user, b.id, true);
    await expect(purge(owner.user, a.id)).rejects.toThrow("MEMBER_HAS_KUDOS");
    await expect(purge(owner.user, b.id)).rejects.toThrow("MEMBER_HAS_KUDOS");
    await db.query("update kudos set deleted_at = now()");
    await expect(purge(owner.user, a.id)).rejects.toThrow("MEMBER_HAS_KUDOS");

    // Owners never; admins only by an owner.
    const o2 = (await db.query<{ id: string }>(
      "insert into members (workspace_id, user_id, display_name, role, island_id, palette, deleted_at) values ($1, $2, 'o2', 'owner', $3, '[]', now()) returning id",
      [ws, randomUUID(), island],
    )).rows[0];
    await expect(purge(owner.user, o2.id)).rejects.toThrow("MEMBER_IS_OWNER");
    const a2 = (await db.query<{ id: string }>(
      "insert into members (workspace_id, user_id, display_name, role, island_id, palette, deleted_at) values ($1, $2, 'a2', 'admin', $3, '[]', now()) returning id",
      [ws, randomUUID(), island],
    )).rows[0];
    await expect(purge(admin.user, a2.id)).rejects.toThrow("FORBIDDEN");
    await purge(owner.user, a2.id);
    expect(await deletedAt(a2.id)).toBeUndefined();

    // A plain member by an admin, with their seen mark.
    await db.query("insert into seen_marks values ($1, now())", [c.id]);
    await setDeleted(admin.user, c.id, true);
    await expect(purge(a.user, c.id)).rejects.toThrow("FORBIDDEN");
    await purge(admin.user, c.id);
    expect(await deletedAt(c.id)).toBeUndefined();
    expect((await db.query("select 1 from seen_marks where member_id = $1", [c.id])).rows).toEqual([]);
    await expect(purge(admin.user, c.id)).rejects.toThrow("FORBIDDEN");
    await expect(purge(null, b.id, "anon")).rejects.toThrow("permission denied");
  });
});
