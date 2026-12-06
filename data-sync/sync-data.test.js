import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { validatePayload, syncOnce, shouldWrite, HEARTBEAT_MS } from "./sync-data.mjs";
import { SITE_CONFIG } from "../shared/site-data.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const textResponse = (body, status = 200) => ({ ok: status < 400, status, text: async () => body });
const payload = (title = "a", generatedAt = "g1") => ({ status: "success", news: [{ title }], documents: [], stats: [], generatedAt });
const freshOutput = () => join(mkdtempSync(join(tmpdir(), "watpol-")), "data", "site-data.json");
const sync = (outputPath, body, clock = () => new Date("2026-12-06T10:00:00Z")) =>
    syncOnce({ sourceUrl: "https://s", outputPath, fetchImpl: async () => textResponse(JSON.stringify(body)), clock });

test("validatePayload rejects Apps Script errors and missing sheets", () => {
    assert.throws(() => validatePayload({ status: "error", message: "ไม่พบชีตชื่อ News" }), /ไม่พบชีตชื่อ News/);
    assert.throws(() => validatePayload({ status: "success", news: [], documents: [] }), /stats/);
    assert.throws(() => validatePayload(null), /nothing/);
});

test("first sync creates the data file with syncedAt", async () => {
    const output = freshOutput();
    const result = await sync(output, payload());
    const written = JSON.parse(readFileSync(output, "utf8"));
    assert.equal(result.written, true);
    assert.equal(written.syncedAt, "2026-12-06T10:00:00.000Z");
    assert.equal(written.news[0].title, "a");
    assert.equal(existsSync(`${output}.tmp`), false);
});

test("unchanged data is not rewritten, so the workflow makes no commit", async () => {
    const output = freshOutput();
    await sync(output, payload("a", "g1"));
    const before = readFileSync(output, "utf8");
    const result = await sync(output, payload("a", "g2"), () => new Date("2026-12-06T10:15:00Z"));
    assert.equal(result.written, false);
    assert.equal(readFileSync(output, "utf8"), before);
});

test("changed data is written immediately", async () => {
    const output = freshOutput();
    await sync(output, payload("a"));
    const result = await sync(output, payload("b"), () => new Date("2026-12-06T10:15:00Z"));
    assert.equal(result.written, true);
    assert.equal(JSON.parse(readFileSync(output, "utf8")).news[0].title, "b");
});

test("unchanged data is still rewritten once a day so the site knows the sync is alive", () => {
    const previous = { ...payload(), syncedAt: "2026-12-05T10:00:00Z" };
    const lastSync = Date.parse(previous.syncedAt);
    assert.equal(shouldWrite(previous, payload(), lastSync + HEARTBEAT_MS - 1), false);
    assert.equal(shouldWrite(previous, payload(), lastSync + HEARTBEAT_MS), true);
    assert.ok(SITE_CONFIG.mirrorMaxAgeMs > HEARTBEAT_MS + 60 * 60 * 1000, "site tolerates a late daily heartbeat");
});

test("a failed sync keeps the previous data file untouched", async () => {
    const output = freshOutput();
    await sync(output, payload());
    const before = readFileSync(output, "utf8");
    const failures = [
        async () => textResponse("", 500),
        async () => textResponse("<html>quota</html>"),
        async () => textResponse(JSON.stringify({ status: "error", message: "boom" })),
        async () => { throw new TypeError("fetch failed"); }
    ];
    for (const fetchImpl of failures) {
        await assert.rejects(syncOnce({ sourceUrl: "https://s", outputPath: output, fetchImpl }));
        assert.equal(readFileSync(output, "utf8"), before);
    }
});

test("workflow, script and website agree on paths and source", () => {
    const workflow = readFileSync(join(ROOT, ".github/workflows/sync-data.yml"), "utf8");
    assert.ok(workflow.includes(`WATPOL_SOURCE_URL: ${SITE_CONFIG.apiUrl}\n`));
    assert.match(workflow, /WATPOL_OUTPUT: data\/site-data\.json\n/);
    assert.match(workflow, /run: node data-sync\/sync-data\.mjs\n/);
    assert.match(workflow, /contents: write/);
    assert.match(workflow, /workflow_dispatch:/);
    assert.ok(SITE_CONFIG.mirrorUrl.endsWith("/data/site-data.json"));
    assert.ok(existsSync(join(ROOT, "data-sync/sync-data.mjs")));
    assert.doesNotMatch(workflow, /\r/);
});
