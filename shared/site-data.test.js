import { test } from "node:test";
import assert from "node:assert/strict";
import {
    escapeHtml, safeUrl, getDriveFileId, driveThumbnail, newsCategory, linkKind,
    parseThaiDate, formatThaiDate, formatThaiMonth, normalizeApiResponse, matchesQuery, documentFormats, fetchSiteData
} from "./site-data.js";

test("escapeHtml escapes markup characters", () => {
    assert.equal(escapeHtml(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
});

test("safeUrl allows http(s) only and resolves relative paths against a base", () => {
    assert.equal(safeUrl("javascript:alert(1)"), "");
    assert.equal(safeUrl("#"), "");
    assert.equal(safeUrl("assets/a.png"), "");
    assert.equal(safeUrl("assets/a.png", "http://localhost/site/"), "http://localhost/site/assets/a.png");
});

test("Drive ids are read from file, open and docs links", () => {
    assert.equal(getDriveFileId("https://drive.google.com/file/d/abc_123/view"), "abc_123");
    assert.equal(getDriveFileId("https://drive.google.com/open?id=XYZ"), "XYZ");
    assert.equal(getDriveFileId("https://docs.google.com/document/d/DOC1/edit"), "DOC1");
    assert.equal(driveThumbnail("https://example.com/a.pdf"), "");
    assert.match(driveThumbnail("https://drive.google.com/file/d/abc/view", 400), /thumbnail\?id=abc&sz=w400$/);
});

test("file-format types become the generic announcement category", () => {
    assert.equal(newsCategory("PDF"), "ประกาศ");
    assert.equal(newsCategory(""), "ประกาศ");
    assert.equal(newsCategory("ด่วน"), "ด่วน");
    assert.equal(linkKind("", "https://youtu.be/x"), "video");
    assert.equal(linkKind("", "https://drive.google.com/drive/folders/abc"), "folder");
});

test("Thai Buddhist-era dates parse and format", () => {
    const date = parseThaiDate("24/9/2569");
    assert.equal(date.toISOString(), "2026-09-24T00:00:00.000Z");
    assert.equal(parseThaiDate("31/2/2569"), null);
    assert.equal(formatThaiDate("24/9/2569"), "24 ก.ย. 2569");
    assert.equal(formatThaiMonth(date), "ก.ย. 69");
});

test("normalizeApiResponse reverses news and rejects error payloads", () => {
    const data = normalizeApiResponse({ status: "success", news: [{ title: "a" }, { title: "b" }, { title: "" }], documents: [{ name: "d" }] });
    assert.deepEqual(data.news.map(item => item.title), ["b", "a"]);
    assert.equal(data.documents[0].category, "แบบฟอร์ม");
    assert.equal(data.hasStats, false);
    assert.throws(() => normalizeApiResponse({ status: "error", message: "boom" }), /boom/);
});

test("matchesQuery requires every word", () => {
    assert.ok(matchesQuery("แบบคำร้อง ทอ.05 สอบแก้ตัว", "ทอ.05 แก้ตัว"));
    assert.ok(!matchesQuery("แบบคำร้อง ทอ.05", "ทอ.06"));
});

test("documentFormats drops missing links and defaults types", () => {
    const files = documentFormats({ link1: "https://a/1", type1: "", link2: "", type2: "" });
    assert.deepEqual(files, [{ link: "https://a/1", type: "PDF" }]);
});

test("fetchSiteData reports HTTP errors in Thai", async () => {
    const fetchImpl = async () => ({ ok: false, status: 500 });
    await assert.rejects(fetchSiteData({ apiUrl: "https://x", fetchImpl }), /500/);
});

const okResponse = body => ({ ok: true, status: 200, json: async () => body });
const sheetBody = { status: "success", news: [{ title: "จากชีต" }], documents: [], stats: [] };
const NOW = Date.parse("2026-12-06T10:00:00Z");

test("fetchSiteData serves fresh mirror data without calling Apps Script", async () => {
    const calls = [];
    const fetchImpl = async url => {
        calls.push(url);
        return okResponse({ ...sheetBody, news: [{ title: "จากสำเนา" }], syncedAt: "2026-12-06T09:58:00Z" });
    };
    const data = await fetchSiteData({ mirrorUrl: "https://m/data.json", apiUrl: "https://s", fetchImpl, now: NOW });
    assert.equal(data.source, "mirror");
    assert.equal(data.news[0].title, "จากสำเนา");
    assert.deepEqual(calls, ["https://m/data.json"]);
});

test("fetchSiteData falls back to Apps Script when the mirror is down", async () => {
    const fetchImpl = async url => {
        if (url.startsWith("https://m")) throw new TypeError("Failed to fetch");
        return okResponse(sheetBody);
    };
    const data = await fetchSiteData({ mirrorUrl: "https://m/data.json", apiUrl: "https://s", fetchImpl, now: NOW });
    assert.equal(data.source, "sheet");
    assert.equal(data.news[0].title, "จากชีต");
});

test("fetchSiteData falls back when the mirror stopped syncing", async () => {
    const fetchImpl = async url => okResponse(url.startsWith("https://m")
        ? { ...sheetBody, news: [{ title: "เก่า" }], syncedAt: "2026-12-05T07:00:00Z" }
        : sheetBody);
    const data = await fetchSiteData({ mirrorUrl: "https://m/data.json", apiUrl: "https://s", fetchImpl, now: NOW });
    assert.equal(data.source, "sheet");
});
