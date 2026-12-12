import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { migrateWorkspace, emptyWorkspace } from "../lib/domain.js";

test("SQL backfill matches runtime migration, preserves records and skips upgraded workspaces", async () => {
  const db = new PGlite();
  try {
    await db.exec("create table pebble_workspaces(owner_id text primary key,data jsonb,revision bigint,updated_at timestamptz)");
    const legacy = emptyWorkspace();
    delete legacy.applicationCounterVersion; delete legacy.dailyApplications; delete legacy.counterRequests;
    legacy.opportunities = [
      { id: "a", status: "Applied", application_date: "2026-12-11", history: [{ note: "Keep" }], resume_version: "v1" },
      { id: "b", status: "Rejected", application_date: "2026-12-11" },
      { id: "c", status: "Interviewing", application_date: "2026-12-12" },
      { id: "d", status: "Saved" },
    ];
    const upgraded = { ...emptyWorkspace(), dailyApplications: { "2026-12-12": 75 }, counterRequests: { kept: true } };
    await db.query("insert into pebble_workspaces values ('a',$1,88,now()),('b',$2,99,now())", [legacy, upgraded]);
    const sql = await readFile(new URL("../supabase/migrations/20261212154423_application_counter_backfill.sql", import.meta.url), "utf8");
    await db.exec(sql);
    const first = (await db.query("select * from pebble_workspaces order by owner_id")).rows;
    assert.deepEqual(first[0].data, migrateWorkspace(legacy));
    assert.equal(Number(first[0].revision), 89);
    assert.deepEqual(first[0].data.opportunities, legacy.opportunities);
    assert.deepEqual(first[1].data, upgraded);
    assert.equal(Number(first[1].revision), 99);
    await db.exec(sql);
    assert.deepEqual((await db.query("select * from pebble_workspaces order by owner_id")).rows, first);
  } finally { await db.close(); }
});
