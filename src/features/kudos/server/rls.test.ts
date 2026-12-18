// Runs the real migrations in PGlite, with stubs for what Supabase provides.
// PGlite has a single connection, so the advisory-lock serialisation is not exercised here.
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const db = new PGlite();
const dir = "supabase/migrations";
const migrations = () => readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const migrate = (target: PGlite, files: string[]) =>
  files.reduce<Promise<unknown>>((done, file) => done.then(() => target.exec(readFileSync(`${dir}/${file}`, "utf8"))), Promise.resolve());

async function supabaseStubs(target: PGlite) {
  // Like Supabase: client roles get all privileges by default, so RLS and revokes are the gate.
  await target.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `);
}

beforeAll(async () => {
  await supabaseStubs(db);
  await migrate(db, migrations());
}, 60_000);

async function as<T = Record<string, unknown>>(
  user: string | null,
  sql: string,
  params: unknown[] = [],
  role = "authenticated",
) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? ""]);
    await tx.exec(`set local role ${role}`);
    return tx.query<T>(sql, params);
  });
}

async function workspace(rules: object = {}, size = 4) {
  const ws = randomUUID();
  const island = randomUUID();
  await db.query("insert into workspaces (id, name, slug, rules) values ($1, 'w', $2, $3)", [ws, ws, rules]);
  await db.query(
    "insert into islands (id, workspace_id, name, colour, position) values ($1, $2, 'i', '#4f6a33', '{}')",
    [island, ws],
  );
  // members[0] is the owner, the rest are plain members; all are signed-in guests.
  const members = [];
  for (let i = 0; i < size; i++) {
    const m = { id: randomUUID(), user: randomUUID() };
    await db.query(
      "insert into members (id, workspace_id, user_id, display_name, role, island_id, palette) values ($1, $2, $3, 'm', $4, $5, '[]')",
      [m.id, ws, m.user, i === 0 ? "owner" : "member", island],
    );
    members.push(m);
  }
  return { ws, island, members };
}

// The burst limit (3 per minute) is tested in moderation.test.ts: here, kudos from the last
// minute are aged just past it first, so tests can create as many as the daily limits allow.
const give = async (user: string | null, ws: string, to: string, kind = "thanks", note: string | null = null) => {
  await db.query(
    "update kudos set created_at = created_at - interval '61 seconds' where workspace_id = $1 and created_at > now() - interval '60 seconds'",
    [ws],
  );
  return as(user, "select * from create_kudos($1, $2, $3, $4, $5)", [ws, to, kind, note, { species: "daisy" }]);
};

const backdate = (ws: string, unit: "day" | "week") =>
  db.query(
    `update kudos set created_at = (date_trunc('${unit}', now() at time zone 'utc') at time zone 'utc') - interval '1 second' where workspace_id = $1`,
    [ws],
  );

describe("create_kudos", () => {
  it("creates a kudos from the caller's member row", async () => {
    const { ws, members: [, a, b] } = await workspace();
    const { rows } = await give(a.user, ws, b.id, "kudos", "nice");
    expect(rows[0]).toMatchObject({ from_member: a.id, to_member: b.id, kind: "kudos", note: "nice" });
  });

  it("limits gives per day to 10 by default, resetting the next UTC day", async () => {
    const { ws, members: [, a, b, c, d] } = await workspace({}, 5);
    for (const to of [b, c]) for (let i = 0; i < 5; i++) await give(a.user, ws, to.id);
    await expect(give(a.user, ws, d.id)).rejects.toThrow("GIVE_LIMIT");
    await backdate(ws, "day");
    await expect(give(a.user, ws, d.id)).resolves.toBeDefined();
  });

  it("limits receives per day to 5 by default, ignoring deleted kudos", async () => {
    const { ws, members: [a, b, c] } = await workspace();
    for (let i = 0; i < 5; i++) await give(a.user, ws, c.id);
    await expect(give(b.user, ws, c.id)).rejects.toThrow("RECEIVE_LIMIT");
    await db.query(
      "update kudos set deleted_at = now() where id = (select id from kudos where workspace_id = $1 limit 1)",
      [ws],
    );
    await expect(give(b.user, ws, c.id)).resolves.toBeDefined();
  });

  it("limits shouts to 2 per ISO week by default", async () => {
    const { ws, members: [, a, b] } = await workspace();
    await give(a.user, ws, b.id, "shout");
    await give(a.user, ws, b.id, "shout");
    await expect(give(a.user, ws, b.id, "shout")).rejects.toThrow("SHOUT_LIMIT");
    await expect(give(a.user, ws, b.id, "thanks")).resolves.toBeDefined();
    await backdate(ws, "week");
    await expect(give(a.user, ws, b.id, "shout")).resolves.toBeDefined();
  });

  it("honours workspace rules", async () => {
    const { ws, members: [, a, b] } = await workspace({ maxGivePerDay: 1 });
    await give(a.user, ws, b.id);
    await expect(give(a.user, ws, b.id)).rejects.toThrow("GIVE_LIMIT");
  });

  it("rejects self, bad targets and long notes", async () => {
    const { ws, members: [, a, b] } = await workspace();
    const other = await workspace();
    await expect(give(a.user, ws, a.id)).rejects.toThrow("SELF_KUDOS");
    await expect(give(a.user, ws, other.members[1].id)).rejects.toThrow("BAD_TARGET");
    await expect(give(a.user, ws, b.id, "thanks", "x".repeat(81))).rejects.toThrow("NOTE_TOO_LONG");
    await db.query("update members set deleted_at = now() where id = $1", [b.id]);
    await expect(give(a.user, ws, b.id)).rejects.toThrow("BAD_TARGET");
  });

  it("rejects non-members, deleted members and anon", async () => {
    const { ws, members: [, a, b] } = await workspace();
    const other = await workspace();
    await expect(give(other.members[0].user, ws, b.id)).rejects.toThrow("NOT_MEMBER");
    await expect(give(null, ws, b.id)).rejects.toThrow("NOT_MEMBER");
    await expect(
      as(null, "select create_kudos($1, $2, 'thanks', null, '{}')", [ws, b.id], "anon"),
    ).rejects.toThrow("permission denied");
    await db.query("update members set deleted_at = now() where id = $1", [a.id]);
    await expect(give(a.user, ws, b.id)).rejects.toThrow("NOT_MEMBER");
  });
});

describe("row level security", () => {
  it("is enabled on every public table", async () => {
    const { rows } = await db.query(
      "select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity",
    );
    expect(rows).toEqual([]);
  });

  it("isolates workspaces", async () => {
    const a = await workspace();
    const b = await workspace();
    await give(b.members[0].user, b.ws, b.members[1].id);
    await db.query("insert into seen_marks values ($1, now())", [b.members[0].id]);
    for (const [table, column] of [
      ["workspaces", "id"],
      ["islands", "workspace_id"],
      ["members", "workspace_id"],
      ["kudos", "workspace_id"],
    ]) {
      const sql = `select 1 from ${table} where ${column} = $1`;
      expect((await as(a.members[0].user, sql, [b.ws])).rows, table).toEqual([]);
      expect((await as(b.members[1].user, sql, [b.ws])).rows.length, table).toBeGreaterThan(0);
    }
    expect((await as(a.members[0].user, "select * from seen_marks")).rows).toEqual([]);
  });

  it("keeps soft-deleted rows readable", async () => {
    const { ws, members: [, a, b] } = await workspace();
    await db.query("update members set deleted_at = now() where id = $1", [b.id]);
    expect((await as(a.user, "select 1 from members where id = $1", [b.id])).rows).toHaveLength(1);
    expect((await as(b.user, "select 1 from members where workspace_id = $1", [ws])).rows).toEqual([]);
  });

  it("forbids direct kudos writes", async () => {
    const { ws, members: [a, b] } = await workspace();
    await give(a.user, ws, b.id);
    for (const sql of [
      "insert into kudos (workspace_id, to_member, from_member, kind, flower) select workspace_id, to_member, from_member, kind, flower from kudos",
      "update kudos set note = 'x'",
      "delete from kudos",
    ]) {
      await expect(as(a.user, sql)).rejects.toThrow("permission denied");
    }
  });

  it("only lets a user read and write their own seen_marks", async () => {
    const { members: [a, b] } = await workspace();
    const insert = "insert into seen_marks values ($1, now())";
    await as(a.user, insert, [a.id]);
    await expect(as(a.user, insert, [b.id])).rejects.toThrow("row-level security");
    expect((await as(b.user, "select * from seen_marks")).rows).toEqual([]);
    expect((await as(a.user, "update seen_marks set last_seen_at = now()")).affectedRows).toBe(1);
  });

  it("lets members add a person by name, only as a plain unlinked member of their workspace", async () => {
    const { ws, island, members: [, a] } = await workspace();
    const other = await workspace();
    const insert = (user: string, w: string, i: string, uid: string | null = null, role = "member") =>
      as(user, "insert into members (workspace_id, display_name, island_id, palette, user_id, role) values ($1, 'n', $2, '[]', $3, $4)", [w, i, uid, role]);
    await insert(a.user, ws, island);
    await expect(insert(a.user, ws, island, randomUUID())).rejects.toThrow("row-level security");
    await expect(insert(a.user, ws, island, null, "admin")).rejects.toThrow("row-level security");
    await expect(insert(a.user, ws, other.island)).rejects.toThrow("row-level security");
    await expect(insert(other.members[0].user, ws, island)).rejects.toThrow("row-level security");
  });

  it("limits what a plain member can update", async () => {
    const { ws, members: [, a, b] } = await workspace();
    const other = await workspace();
    const set = (assignment: string, id: string) =>
      as(a.user, `update members set ${assignment} where id = $1`, [id]);
    expect((await set("display_name = 'new', palette = '[\"#000\"]', hidden = true", a.id)).affectedRows).toBe(1);
    expect((await set("display_name = 'x'", b.id)).affectedRows).toBe(0);
    for (const bad of ["role = 'owner'", "deleted_at = now()", `workspace_id = '${other.ws}'`, "user_id = null", "email = 'a@b.c'"]) {
      await expect(set(bad, a.id), bad).rejects.toThrow("FORBIDDEN");
    }
    expect((await as(a.user, "update workspaces set name = 'x' where id = $1", [ws])).affectedRows).toBe(0);
  });

  it("lets owners and admins manage members and the workspace, within bounds", async () => {
    const { ws, members: [owner, admin, b] } = await workspace();
    const other = await workspace();
    const set = (user: string, assignment: string, id: string) =>
      as(user, `update members set ${assignment} where id = $1`, [id]);
    expect((await set(owner.user, "role = 'admin'", admin.id)).affectedRows).toBe(1);
    expect((await set(admin.user, "display_name = 'x', deleted_at = now()", b.id)).affectedRows).toBe(1);
    expect((await as(admin.user, "update workspaces set name = 'x' where id = $1", [ws])).affectedRows).toBe(1);
    await expect(set(admin.user, "role = 'owner'", admin.id)).rejects.toThrow("FORBIDDEN");
    await expect(set(admin.user, "role = 'member'", owner.id)).rejects.toThrow("FORBIDDEN");
    await expect(set(owner.user, `user_id = '${randomUUID()}'`, b.id)).rejects.toThrow("FORBIDDEN");
    await expect(set(owner.user, `island_id = '${other.island}'`, b.id)).rejects.toThrow("FORBIDDEN");
    expect((await set(other.members[0].user, "display_name = 'y'", b.id)).affectedRows).toBe(0);
  });
});

describe("create_workspace and join_workspace", () => {
  type Ws = { id: string; name: string; slug: string; invite_code: string; rules: object };
  const create = async (user: string, name = "Acme", displayName = "Ann") =>
    (await as<Ws>(user, "select * from create_workspace($1, $2)", [name, displayName])).rows[0];
  const join = async (user: string, code: string, displayName = "Bo") =>
    (await as<Ws>(user, "select * from join_workspace($1, $2)", [code, displayName])).rows[0];
  const membersOf = async (ws: string) =>
    (await db.query<Record<string, unknown>>(
      "select m.*, i.workspace_id as island_ws from members m join islands i on i.id = m.island_id where m.workspace_id = $1 order by m.created_at",
      [ws],
    )).rows;

  it("creates a workspace with default rules, one island and the caller as owner", async () => {
    const user = randomUUID();
    const ws = await create(user, "  Acme Team ", " Ann ");
    expect(ws).toMatchObject({
      name: "Acme Team",
      slug: "acme-team",
      rules: { maxReceivePerDay: 5, maxGivePerDay: 10, shoutsPerWeek: 2 },
    });
    expect(ws.invite_code).toMatch(/^[A-Za-z0-9_-]{16,}$/);
    expect((await db.query("select 1 from islands where workspace_id = $1", [ws.id])).rows).toHaveLength(1);
    const [me, ...rest] = await membersOf(ws.id);
    expect(rest).toEqual([]);
    expect(me).toMatchObject({ user_id: user, display_name: "Ann", role: "owner", island_ws: ws.id });
    expect((me.palette as string[]).length).toBeGreaterThan(0);
    expect((await as(user, "select invite_code from workspaces where id = $1", [ws.id])).rows).toEqual([
      { invite_code: ws.invite_code },
    ]);
  });

  it("makes unique, url-safe slugs that avoid app routes", async () => {
    const user = randomUUID();
    expect((await create(user, "Vườn Đẹp")).slug).toBe("vuon-dep");
    expect((await create(user, "Vườn Đẹp")).slug).toMatch(/^vuon-dep-[0-9a-f]{6}$/);
    expect((await create(user, "Join")).slug).toMatch(/^join-[0-9a-f]{6}$/);
    expect((await create(user, "🌸")).slug).toMatch(/^garden(-[0-9a-f]{6})?$/);
  });

  it("joins by code once, however often it is called", async () => {
    const owner = randomUUID();
    const guest = randomUUID();
    const ws = await create(owner);
    expect((await join(guest, ws.invite_code)).slug).toBe(ws.slug);
    expect((await join(guest, ws.invite_code, "Other")).slug).toBe(ws.slug);
    await join(owner, ws.invite_code);
    const members = await membersOf(ws.id);
    expect(members.map((m) => [m.user_id, m.display_name, m.role])).toEqual([
      [owner, "Ann", "owner"],
      [guest, "Bo", "member"],
    ]);
  });

  it("rejects unknown codes, blank names and anon", async () => {
    const user = randomUUID();
    await expect(join(user, "nope")).rejects.toThrow("INVALID_INVITE");
    await expect(create(user, " ", "Ann")).rejects.toThrow("INVALID_NAME");
    await expect(create(user, "Acme", " ")).rejects.toThrow("INVALID_NAME");
    const ws = await create(user);
    await expect(join(randomUUID(), ws.invite_code, "x".repeat(41))).rejects.toThrow("INVALID_NAME");
    for (const sql of ["select create_workspace('a', 'b')", "select join_workspace('a', 'b')"]) {
      await expect(as(null, sql, [], "anon")).rejects.toThrow("permission denied");
      await expect(as(null, sql)).rejects.toThrow("NOT_AUTHENTICATED");
    }
  });

  it("keeps other workspaces unreadable to non-members", async () => {
    const a = randomUUID();
    const mine = await create(a, "Mine");
    const theirs = await create(randomUUID(), "Theirs");
    expect((await as(a, "select id from workspaces where id = any($1)", [[mine.id, theirs.id]])).rows).toEqual([
      { id: mine.id },
    ]);
  });
});

describe("review hardening", () => {
  const violates = (promise: Promise<unknown>, constraint: string) =>
    expect(promise, constraint).rejects.toThrow(constraint);

  it("keeps slugs immutable for clients, not for the server", async () => {
    const { ws, members: [owner] } = await workspace();
    await expect(
      as(owner.user, "update workspaces set slug = 'elsewhere' where id = $1", [ws]),
    ).rejects.toThrow("FORBIDDEN");
    await expect(db.query("update workspaces set slug = $2 where id = $1", [ws, `s-${ws}`])).resolves.toBeDefined();
  });

  it("rejects slugs that are not url-safe", async () => {
    const { ws } = await workspace();
    for (const slug of ["/evil.example", "\\evil", "A", "a--b", "-a", "a-", ""]) {
      await violates(db.query("update workspaces set slug = $2 where id = $1", [ws, slug]), "workspaces_slug_format");
    }
  });

  it("bounds flowers, names and palettes", async () => {
    const { ws, island, members: [, a, b] } = await workspace();
    const flower = (value: string) =>
      as(a.user, "select create_kudos($1, $2, 'thanks', null, $3::text::jsonb)", [ws, b.id, value]);
    await violates(flower(JSON.stringify({ x: "y".repeat(2048) })), "kudos_flower_shape");
    await violates(flower("[]"), "kudos_flower_shape");
    const member = (column: string, value: string) =>
      db.query(`update members set ${column} = $2 where id = $1`, [a.id, value]);
    await violates(member("display_name", ""), "members_display_name_length");
    await violates(member("display_name", "x".repeat(41)), "members_display_name_length");
    await violates(member("palette", "{}"), "members_palette_shape");
    await violates(member("palette", JSON.stringify(Array(9).fill("#000"))), "members_palette_shape");
    for (const name of ["", "x".repeat(41)]) {
      await violates(db.query("update islands set name = $2 where id = $1", [island, name]), "islands_name_length");
    }
  });

  it("bounds workspace rules", async () => {
    const { ws } = await workspace();
    const set = (rules: string) => db.query("update workspaces set rules = $2::text::jsonb where id = $1", [ws, rules]);
    for (const rules of [
      "{}",
      '{"maxReceivePerDay":1,"maxGivePerDay":1,"shoutsPerWeek":0}',
      '{"maxReceivePerDay":10,"maxGivePerDay":20,"shoutsPerWeek":7}',
    ]) {
      await expect(set(rules), rules).resolves.toBeDefined();
    }
    for (const rules of [
      "[]",
      '{"maxReceivePerDay":0}',
      '{"maxReceivePerDay":11}',
      '{"maxGivePerDay":21}',
      '{"maxGivePerDay":1.5}',
      '{"maxGivePerDay":"5"}',
      '{"shoutsPerWeek":8}',
      '{"shoutsPerWeek":-1}',
      '{"shoutsPerWeek":null}',
    ]) {
      await violates(set(rules), "workspaces_rules_bounds");
    }
  });
});

describe("public default garden", () => {
  const garden = async () =>
    (await db.query<{ id: string; is_public: boolean }>("select id, is_public from workspaces where slug = 'garden'")).rows[0];
  const join = (user: string | null, name = "Vi", role = "authenticated") =>
    as(user, "select * from join_public_garden($1)", [name], role);
  const anon = (sql: string, params: unknown[] = []) => as(null, sql, params, "anon");

  it("is seeded once, public, with one island", async () => {
    const { id, is_public } = await garden();
    expect(is_public).toBe(true);
    expect((await db.query("select 1 from islands where workspace_id = $1", [id])).rows).toHaveLength(1);
  });

  it("adopts a garden that already exists instead of adding a second", async () => {
    const live = new PGlite();
    await supabaseStubs(live);
    const files = migrations();
    const at = files.findIndex((file) => file.startsWith("0004_"));
    await migrate(live, files.slice(0, at));
    await live.exec(`
      insert into workspaces (name, slug, rules) values ('Kudos Garden', 'garden', '{}');
      insert into islands (workspace_id, name, colour, position) select id, 'Main island', '#4f6a33', '{}' from workspaces;
    `);
    await migrate(live, files.slice(at));
    const { rows } = await live.query(
      "select w.slug, w.is_public from workspaces w join islands i on i.workspace_id = w.id",
    );
    expect(rows).toEqual([{ slug: "garden", is_public: true }]);
    await live.close();
  }, 60_000);

  it("is readable by anon and signed-in strangers, unlike private workspaces", async () => {
    const { id } = await garden();
    const [a, b] = [randomUUID(), randomUUID()];
    await join(a);
    await join(b);
    const { rows: [bee] } = await db.query<{ id: string }>("select id from members where user_id = $1", [b]);
    await give(a, id, bee.id);
    const hidden = await workspace();
    await give(hidden.members[0].user, hidden.ws, hidden.members[1].id);
    for (const [table, column] of [
      ["workspaces", "id"],
      ["islands", "workspace_id"],
      ["members", "workspace_id"],
      ["kudos", "workspace_id"],
    ]) {
      const sql = `select ${column} from ${table} where ${column} = $1`;
      expect((await anon(sql, [id])).rows.length, table).toBeGreaterThan(0);
      expect((await as(randomUUID(), sql, [id])).rows.length, table).toBeGreaterThan(0);
      expect((await anon(sql, [hidden.ws])).rows, table).toEqual([]);
      expect((await as(randomUUID(), sql, [hidden.ws])).rows, table).toEqual([]);
    }
  });

  it("never exposes user_id or email to clients", async () => {
    for (const column of ["user_id", "email", "*"]) {
      await expect(anon(`select ${column} from members`), column).rejects.toThrow("permission denied");
      await expect(as(randomUUID(), `select ${column} from members`), column).rejects.toThrow("permission denied");
    }
  });

  it("joins once, returns the caller's member id, and refuses anon", async () => {
    const { id } = await garden();
    const user = randomUUID();
    await join(user);
    await join(user, "Other");
    const { rows } = await db.query<{ id: string }>("select id from members where user_id = $1", [user]);
    expect(rows).toHaveLength(1);
    expect((await as(user, "select my_member_id($1) as me", [id])).rows).toEqual([{ me: rows[0].id }]);
    await expect(join(randomUUID(), " ")).rejects.toThrow("INVALID_NAME");
    await expect(join(null, "Vi", "anon")).rejects.toThrow("permission denied");
  });

  it("does not let a viewer who has not joined send kudos", async () => {
    const { id } = await garden();
    const user = randomUUID();
    await join(user);
    const { rows: [member] } = await db.query<{ id: string }>("select id from members where user_id = $1", [user]);
    await expect(give(randomUUID(), id, member.id)).rejects.toThrow("NOT_MEMBER");
  });

  it("cannot be published or unpublished by clients", async () => {
    const { ws, members: [owner] } = await workspace();
    await expect(as(owner.user, "update workspaces set is_public = true where id = $1", [ws])).rejects.toThrow("FORBIDDEN");
  });
});
