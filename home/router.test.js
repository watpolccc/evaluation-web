import { test } from "node:test";
import assert from "node:assert/strict";
import { getPageFromHash, pageUrl, documentTitle, isPlainLeftClick, SITE_TITLE } from "./router.js";

test("hash maps to a known page or falls back to home", () => {
    assert.equal(getPageFromHash("#news"), "news");
    assert.equal(getPageFromHash("#/documents"), "documents");
    assert.equal(getPageFromHash("#unknown"), "home");
    assert.equal(getPageFromHash(""), "home");
});

test("home URL keeps path and query, other pages use a hash", () => {
    const location = { pathname: "/site/index.html", search: "?v=1" };
    assert.equal(pageUrl("home", location), "/site/index.html?v=1");
    assert.equal(pageUrl("stats", location), "#stats");
});

test("document titles", () => {
    assert.equal(documentTitle("home"), SITE_TITLE);
    assert.equal(documentTitle("news"), `ข่าวประชาสัมพันธ์ | ${SITE_TITLE}`);
});

test("modified clicks are left to the browser", () => {
    assert.ok(isPlainLeftClick({ button: 0 }));
    assert.ok(!isPlainLeftClick({ button: 0, ctrlKey: true }));
    assert.ok(!isPlainLeftClick({ button: 1 }));
});
