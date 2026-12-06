export const SITE_CONFIG = Object.freeze({
    apiUrl: "https://script.google.com/macros/s/AKfycbwxsIujAMe2DEQw9F9gqObNK171XoKD71qUfCyg2LikJoiPQvHX31CUA3ES_FhxlCbR/exec",
    requestTimeoutMs: 15000,
    mirrorUrl: new URL("../data/site-data.json", import.meta.url).href,
    mirrorTimeoutMs: 2500,
    mirrorMaxAgeMs: 26 * 60 * 60 * 1000,
    heroImage: "assets/img/hero-campus.jpg",
    emblemImage: "assets/img/college-emblem.png"
});

export function asText(value) {
    return value == null ? "" : String(value).trim();
}

const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(value) {
    return asText(value).replace(/[&<>"']/g, ch => HTML_ESCAPES[ch]);
}

export function safeUrl(value, base) {
    const url = asText(value);
    if (!url || url === "#") return "";
    try {
        const parsed = base ? new URL(url, base) : new URL(url);
        return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
    } catch {
        return "";
    }
}

const DRIVE_FILE_PATTERNS = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/,
    /drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/,
    /docs\.google\.com\/(?:document|spreadsheets|presentation)\/d\/(?!e\/)([a-zA-Z0-9_-]+)/
];

export function getDriveFileId(url) {
    const text = asText(url);
    for (const pattern of DRIVE_FILE_PATTERNS) {
        const match = text.match(pattern);
        if (match) return match[1];
    }
    return "";
}

export function isDriveFolder(url) {
    return /drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\//.test(asText(url));
}

export function driveThumbnail(url, width = 800) {
    const fileId = getDriveFileId(url);
    return fileId ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w${width}` : "";
}

export function normalizeImageUrl(value, width = 1200) {
    const imageUrl = asText(value);
    if (!imageUrl || imageUrl === "#") return "";
    return driveThumbnail(imageUrl, width) || safeUrl(imageUrl);
}

const FILE_FORMAT_TYPES = /^(pdf|docx?|xlsx?|word|excel|jpe?g|png|gif|web|website|video|link|ไฟล์.*|ลิงก์.*)$/i;

export function newsCategory(type) {
    const value = asText(type);
    return !value || FILE_FORMAT_TYPES.test(value) ? "ประกาศ" : value;
}

export function linkKind(type, link) {
    const format = asText(type).toUpperCase();
    const url = asText(link);
    if (format.includes("VIDEO") || /youtu\.?be/.test(url)) return "video";
    if (isDriveFolder(url)) return "folder";
    if (/JPE?G|PNG|GIF|IMAGE/.test(format)) return "image";
    if (format.includes("PDF")) return "pdf";
    if (/XLS|EXCEL|CSV/.test(format)) return "excel";
    if (/DOC|WORD/.test(format)) return "word";
    if (url && !getDriveFileId(url)) return "web";
    return "file";
}

export function parseThaiDate(value) {
    const match = asText(value).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!match) return null;
    const day = Number(match[1]);
    const month = Number(match[2]);
    let year = Number(match[3]);
    if (year > 2400) year -= 543;
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : null;
}

const THAI_MONTHS_SHORT = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

export function formatThaiDate(value) {
    const date = value instanceof Date ? value : parseThaiDate(value);
    if (!date) return asText(value);
    return `${date.getUTCDate()} ${THAI_MONTHS_SHORT[date.getUTCMonth()]} ${date.getUTCFullYear() + 543}`;
}

export function formatThaiMonth(date) {
    return `${THAI_MONTHS_SHORT[date.getUTCMonth()]} ${String(date.getUTCFullYear() + 543).slice(-2)}`;
}

export function normalizeNewsItem(item = {}) {
    const link = asText(item.link);
    const imageUrl = normalizeImageUrl(item.imageUrl || item.imageURL || item.image);
    return {
        title: asText(item.title),
        date: asText(item.date),
        parsedDate: parseThaiDate(item.date),
        type: asText(item.type),
        category: newsCategory(item.type),
        kind: linkKind(item.type, link),
        link,
        cover: imageUrl || driveThumbnail(link)
    };
}

export function normalizeDocumentItem(item = {}) {
    const link1 = asText(item.link1);
    const link2 = asText(item.link2);
    const thumbnail = normalizeImageUrl(item.thumbnail || item.imageUrl || item.image);
    return {
        name: asText(item.name),
        category: asText(item.category) || "แบบฟอร์ม",
        link1,
        type1: asText(item.type1),
        link2,
        type2: asText(item.type2),
        cover: thumbnail || driveThumbnail(link1, 800) || driveThumbnail(link2, 800)
    };
}

export function normalizeStatsItem(item = {}) {
    return {
        title: asText(item.title),
        description: asText(item.description),
        link: asText(item.link),
        imageUrl: normalizeImageUrl(item.imageUrl || item.imageURL || item.image)
    };
}

export function normalizeApiResponse(result) {
    if (!result || result.status !== "success") {
        throw new Error(result?.message || "ระบบข้อมูลส่งคำตอบที่อ่านไม่ได้");
    }
    const list = (value, normalize, key) => Array.isArray(value) ? value.map(normalize).filter(item => item[key]) : [];
    return {
        news: list(result.news, normalizeNewsItem, "title").reverse(),
        documents: list(result.documents, normalizeDocumentItem, "name"),
        stats: list(result.stats, normalizeStatsItem, "title"),
        generatedAt: asText(result.generatedAt),
        hasStats: Array.isArray(result.stats)
    };
}

export function matchesQuery(text, query) {
    const needle = asText(query).toLowerCase().replace(/\s+/g, " ");
    if (!needle) return true;
    const haystack = asText(text).toLowerCase().replace(/\s+/g, " ");
    return needle.split(" ").every(part => haystack.includes(part));
}

export function documentFormats(doc) {
    return [
        { link: doc.link1, type: doc.type1 || "PDF" },
        { link: doc.link2, type: doc.type2 || "Word" }
    ].filter(file => safeUrl(file.link));
}

async function fetchJson(url, timeoutMs, fetchImpl) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetchImpl(url, { method: "GET", signal: controller.signal });
        if (!response.ok) throw new Error(`ระบบข้อมูลตอบกลับด้วยรหัส ${response.status}`);
        return await response.json();
    } catch (error) {
        if (error.name === "AbortError") throw new Error("ระบบข้อมูลตอบช้าเกินไป ลองโหลดหน้าใหม่อีกครั้ง");
        throw error;
    } finally {
        clearTimeout(timeoutId);
    }
}

export function isFreshMirror(result, now, maxAgeMs) {
    const syncedAt = Date.parse(result?.syncedAt);
    return Number.isFinite(syncedAt) && now - syncedAt <= maxAgeMs;
}

async function fetchFromMirror({ mirrorUrl, mirrorTimeoutMs, mirrorMaxAgeMs, fetchImpl, now }) {
    const result = await fetchJson(mirrorUrl, mirrorTimeoutMs, fetchImpl);
    if (!isFreshMirror(result, now, mirrorMaxAgeMs)) throw new Error("mirror data is stale");
    return { ...normalizeApiResponse(result), source: "mirror" };
}

export async function fetchSiteData({
    mirrorUrl = SITE_CONFIG.mirrorUrl,
    mirrorTimeoutMs = SITE_CONFIG.mirrorTimeoutMs,
    mirrorMaxAgeMs = SITE_CONFIG.mirrorMaxAgeMs,
    apiUrl = SITE_CONFIG.apiUrl,
    timeoutMs = SITE_CONFIG.requestTimeoutMs,
    fetchImpl = fetch,
    now = Date.now()
} = {}) {
    const mirrored = mirrorUrl
        ? await fetchFromMirror({ mirrorUrl, mirrorTimeoutMs, mirrorMaxAgeMs, fetchImpl, now }).catch(() => null)
        : null;
    if (mirrored) return mirrored;
    return { ...normalizeApiResponse(await fetchJson(apiUrl, timeoutMs, fetchImpl)), source: "sheet" };
}
