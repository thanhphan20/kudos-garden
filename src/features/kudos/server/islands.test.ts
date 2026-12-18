import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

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
  for (const file of readdirSync(dir).filter((file) => file.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(`${dir}/${file}`, "utf8"));
  }
}, 60_000);

afterAll(() => db.close());

function as<T = Record<string, unknown>>(
  user: string | null,
  sql: string,
  params: unknown[] = [],
) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? ""]);
    await tx.exec(user ? "set local role authenticated" : "set local role anon");
    return tx.query<T>(sql, params);
  });
}

async function workspace() {
  const ws = randomUUID();
  const main = randomUUID();
  await db.query("insert into workspaces (id, name, slug, rules) values ($1, 'w', $2, '{}')", [ws, ws]);
  await db.query(
    `insert into islands (id, workspace_id, name, colour, position, created_at)
     values ($1, $2, 'Main island', '#4f6a33', '{}', now() - interval '1 day')`,
    [main, ws],
  );
  const members = [];
  for (const role of ["owner", "admin", "member"]) {
    const member = { id: randomUUID(), user: randomUUID() };
    await db.query(
      `insert into members (id, workspace_id, user_id, display_name, role, island_id, palette)
       values ($1, $2, $3, 'Member', $4, $5, '[]')`,
      [member.id, ws, member.user, role, main],
    );
    members.push(member);
  }
  const [owner, admin, member] = members;
  return { ws, main, owner, admin, member };
}

async function addIsland(ws: string) {
  const id = randomUUID();
  await db.query(
    "insert into islands (id, workspace_id, name, colour, position) values ($1, $2, 'Team', '#4f6a33', '{}')",
    [id, ws],
  );
  return id;
}

const create = (user: string | null, ws: string, name: string, theme = "orchard") =>
  as<{ id: string; name: string; theme: string }>(
    user, "select id, name, theme from create_island($1, $2, $3, '#4f6a33')", [ws, name, theme],
  );
const choose = (user: string, island: string) =>
  as(user, "select choose_island($1)", [island]);
const readMember = (user: string, id: string) =>
  as<{ island_id: string; island_chosen_at: Date | null }>(
    user, "select island_id, island_chosen_at from members where id = $1", [id],
  );
const softDelete = (user: string, id: string) =>
  as(user, "update islands set deleted_at = now() where id = $1", [id]);

describe("team islands", () => {
  it("creates up to 8 islands and moves the creator", async () => {
    const { ws, main, member } = await workspace();
    expect((await readMember(member.user, member.id)).rows).toEqual([
      { island_id: main, island_chosen_at: null },
    ]);
    let lastIsland: string = main;
    for (let i = 2; i <= 8; i++) {
      const { rows } = await create(member.user, ws, ` Team ${i} `);
      expect(rows[0]).toMatchObject({ name: `Team ${i}`, theme: "orchard" });
      lastIsland = rows[0].id;
    }
    await expect(create(member.user, ws, "Team 9")).rejects.toThrow("ISLAND_LIMIT");
    expect((await readMember(member.user, member.id)).rows).toEqual([
      { island_id: lastIsland, island_chosen_at: expect.any(Date) },
    ]);
  });

  it("rejects a blocked-word island name", async () => {
    const { ws, member } = await workspace();
    await expect(create(member.user, ws, "Team f.u.c.k")).rejects.toThrow("BLOCKED_WORDS");
  });

  it("rejects a named colour when creating an island", async () => {
    const { ws, member } = await workspace();
    await expect(as(member.user, "select create_island($1, 'Team', 'orchard', 'red')", [ws]))
      .rejects.toThrow("islands_colour_hex");
  });

  it("stores all twelve themes and rejects an unknown theme", async () => {
    const { main } = await workspace();
    const { rows } = await db.query("select theme from islands where id = $1", [main]);
    expect(rows).toEqual([{ theme: "farm" }]);
    for (const theme of [
      "farm", "orchard", "fairy", "lake", "meadow", "camp",
      "zen", "tropical", "lighthouse", "greenhouse", "snow", "oasis",
    ]) {
      await expect(db.query("update islands set theme = $2 where id = $1", [main, theme]))
        .resolves.toMatchObject({ affectedRows: 1 });
    }
    await expect(db.query("update islands set theme = 'unknown' where id = $1", [main]))
      .rejects.toThrow("islands_theme_check");
    const publicIslands = await as(null, "select theme from islands");
    expect(publicIslands.rows).toEqual([{ theme: "farm" }]);
  });

  it("choose_island moves only the caller, only within the workspace", async () => {
    const { ws, main, owner, member } = await workspace();
    const target = await addIsland(ws);
    const other = await workspace();
    await expect(choose(member.user, other.main)).rejects.toThrow("FORBIDDEN");
    await choose(member.user, target);
    expect((await readMember(member.user, member.id)).rows).toEqual([
      { island_id: target, island_chosen_at: expect.any(Date) },
    ]);
    expect((await readMember(member.user, owner.id)).rows).toEqual([
      { island_id: main, island_chosen_at: null },
    ]);
  });

  it("rejects banned members and callers outside the workspace", async () => {
    const { ws, member } = await workspace();
    const target = await addIsland(ws);
    const outsider = randomUUID();
    await expect(create(outsider, ws, "Team")).rejects.toThrow("FORBIDDEN");
    await expect(create(null, ws, "Team")).rejects.toThrow("permission denied");
    await db.query("update members set banned_at = now() where id = $1", [member.id]);
    await expect(create(member.user, ws, "Team")).rejects.toThrow("BANNED");
    await expect(choose(member.user, target)).rejects.toThrow("BANNED");
  });

  it("a non-admin still cannot UPDATE island_id directly", async () => {
    const { ws, admin, member } = await workspace();
    const target = await addIsland(ws);
    const move = (user: string) =>
      as(user, "update members set island_id = $2 where id = $1", [member.id, target]);
    await expect(move(member.user)).rejects.toThrow("FORBIDDEN");
    await expect(move(admin.user)).resolves.toMatchObject({ affectedRows: 1 });
  });
});

describe("island administration", () => {
  it("allows only an admin of the workspace to rename and change the theme", async () => {
    const { admin, main, member } = await workspace();
    const other = await workspace();
    const edit = (user: string, name = "New team") =>
      as(user, "update islands set name = $2, theme = 'snow' where id = $1 returning name, theme", [main, name]);
    expect((await edit(member.user)).rows).toEqual([]);
    expect((await edit(other.admin.user)).rows).toEqual([]);
    await expect(edit(admin.user, "Team f.u.c.k")).rejects.toThrow("BLOCKED_WORDS");
    expect((await edit(admin.user)).rows).toEqual([{ name: "New team", theme: "snow" }]);
  });

  it("blocks soft-deleting an island until all its members are deleted", async () => {
    const { ws, admin, member } = await workspace();
    const team = (await create(member.user, ws, "Team")).rows[0].id;
    await db.query("update members set hidden = true, banned_at = now() where id = $1", [member.id]);
    await expect(softDelete(admin.user, team)).rejects.toThrow("ISLAND_HAS_MEMBERS");
    await db.query("update members set deleted_at = now() where id = $1", [member.id]);
    await expect(softDelete(admin.user, team)).resolves.toMatchObject({ affectedRows: 1 });
    await expect(choose(admin.user, team)).rejects.toThrow("FORBIDDEN");
    await expect(as(admin.user, "update members set deleted_at = null where id = $1", [member.id]))
      .rejects.toThrow("ISLAND_UNAVAILABLE");
  });

  it("frees a slot on soft deletion and enforces the limit on restore", async () => {
    const { ws, admin, member } = await workspace();
    const first = await addIsland(ws);
    for (let i = 0; i < 6; i++) {
      await addIsland(ws);
    }
    await expect(create(member.user, ws, "Team 9")).rejects.toThrow("ISLAND_LIMIT");
    await softDelete(admin.user, first);
    await expect(create(member.user, ws, "Replacement team")).resolves.toBeDefined();
    await expect(as(admin.user, "update islands set deleted_at = null where id = $1", [first]))
      .rejects.toThrow("ISLAND_LIMIT");
  });

  it("blocks deleting the oldest island even when empty, breaking ties by id", async () => {
    const { ws, main, admin } = await workspace();
    const tied = "ffffffff-ffff-ffff-ffff-ffffffffffff";
    await db.query(
      `insert into islands (id, workspace_id, name, colour, position, created_at)
       select $1, workspace_id, 'Team', '#4f6a33', '{}', created_at from islands where id = $2`,
      [tied, main],
    );
    await db.query("update members set island_id = $2 where workspace_id = $1", [ws, tied]);
    await expect(softDelete(admin.user, main)).rejects.toThrow("ISLAND_IS_MAIN");
    await expect(db.query("delete from islands where id = $1", [main])).rejects.toThrow("ISLAND_IS_MAIN");
  });
});
