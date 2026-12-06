export const HOME_PAGES = Object.freeze(["home", "news", "documents", "stats"]);

export const PAGE_TITLES = Object.freeze({
    home: "",
    news: "ข่าวประชาสัมพันธ์",
    documents: "ทะเบียนเอกสารงานวัดผล",
    stats: "ข้อมูลสถิติทางการศึกษา"
});

export const SITE_TITLE = "งานวัดผลและประเมินผล วิทยาลัยพณิชยการเชตุพน";

export function getPageFromHash(hash) {
    const pageId = decodeURIComponent(String(hash || "").replace(/^#\/?/, ""));
    return HOME_PAGES.includes(pageId) ? pageId : "home";
}

export function pageUrl(pageId, location) {
    return pageId === "home" ? location.pathname + location.search : `#${pageId}`;
}

export function documentTitle(pageId) {
    return PAGE_TITLES[pageId] ? `${PAGE_TITLES[pageId]} | ${SITE_TITLE}` : SITE_TITLE;
}

export function isPlainLeftClick(event) {
    return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}
