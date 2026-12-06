import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

export const MAX_SOURCE_CHARS = 5_000_000;
export const HEARTBEAT_MS = 23 * 60 * 60 * 1000;
const SHEET_KEYS = ["news", "documents", "stats"];
const VOLATILE_KEYS = ["generatedAt", "syncedAt"];

export function validatePayload(payload) {
    if (!payload || payload.status !== "success") {
        throw new Error(`source returned ${payload?.status ?? "nothing"}${payload?.message ? `: ${payload.message}` : ""}`);
    }
    const missing = SHEET_KEYS.filter(key => !Array.isArray(payload[key]));
    if (missing.length) throw new Error(`source is missing ${missing.join(", ")}`);
    return payload;
}

export async function fetchSource(url, { fetchImpl = fetch, timeoutMs = 60_000 } = {}) {
    const response = await fetchImpl(url, { redirect: "follow", signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) throw new Error(`source answered HTTP ${response.status}`);
    const text = await response.text();
    if (text.length > MAX_SOURCE_CHARS) throw new Error(`source is too large (${text.length} chars)`);
    return validatePayload(JSON.parse(text));
}

function contentKey(payload) {
    return JSON.stringify(Object.entries(payload).filter(([key]) => !VOLATILE_KEYS.includes(key)));
}

export function shouldWrite(previous, next, nowMs) {
    if (!previous || contentKey(previous) !== contentKey(next)) return true;
    const lastSync = Date.parse(previous.syncedAt);
    return !Number.isFinite(lastSync) || nowMs - lastSync >= HEARTBEAT_MS;
}

async function readPrevious(path) {
    try {
        return JSON.parse(await readFile(path, "utf8"));
    } catch {
        return null;
    }
}

async function writeAtomically(path, text) {
    await mkdir(dirname(path), { recursive: true });
    const temporaryPath = `${path}.tmp`;
    await writeFile(temporaryPath, text, "utf8");
    await rename(temporaryPath, path);
}

export async function syncOnce({ sourceUrl, outputPath, fetchImpl = fetch, clock = () => new Date() }) {
    const payload = await fetchSource(sourceUrl, { fetchImpl });
    const now = clock();
    const counts = { news: payload.news.length, documents: payload.documents.length, stats: payload.stats.length };
    if (!shouldWrite(await readPrevious(outputPath), payload, now.getTime())) return { written: false, ...counts };
    await writeAtomically(outputPath, `${JSON.stringify({ ...payload, syncedAt: now.toISOString() }, null, 2)}\n`);
    return { written: true, ...counts };
}

async function main() {
    const sourceUrl = process.env.WATPOL_SOURCE_URL;
    const outputPath = process.env.WATPOL_OUTPUT;
    if (!sourceUrl || !outputPath) throw new Error("WATPOL_SOURCE_URL and WATPOL_OUTPUT must be set");
    const result = await syncOnce({ sourceUrl, outputPath });
    console.log(`${result.written ? "updated" : "unchanged"} news=${result.news} documents=${result.documents} stats=${result.stats}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch(error => {
        console.error(`sync failed, keeping previous data: ${error.message}`);
        process.exitCode = 1;
    });
}
