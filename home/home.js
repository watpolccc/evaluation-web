import { SITE_CONFIG, escapeHtml, safeUrl, fetchSiteData, matchesQuery, documentFormats, formatThaiDate } from "../shared/site-data.js";
import { coverHtml, emptyStateHtml, fileKindFromFormat, fileVisual, icon, renderIcons } from "../shared/visuals.js";
import { mountSiteChrome, setCurrentNav, closeMobileMenu } from "../shared/site-chrome.js";
import { HOME_PAGES, getPageFromHash, pageUrl, documentTitle, isPlainLeftClick } from "./router.js";

const NEWS_PER_PAGE = 9;
const DOCS_PER_PAGE = 12;
const FINDER_LIMIT = 6;

const state = {
    data: { news: [], documents: [], stats: [] },
    currentPage: null,
    newsQuery: "",
    newsPage: 1,
    docQuery: "",
    docCategory: "",
    docPage: 1
};

const $ = selector => document.querySelector(selector);

function categoryBadge(category) {
    const tone = category === "ด่วน" ? "badge--danger" : category === "ข่าวสาร" ? "badge--success" : "badge--lac";
    return `<span class="badge ${tone}">${escapeHtml(category)}</span>`;
}

function newsDate(item) {
    return item.date ? `<time class="meta">${icon("calendar")}${escapeHtml(formatThaiDate(item.date))}</time>` : "";
}

function newsCover(item, options = {}) {
    return coverHtml({ src: item.cover, alt: "", fallbackSrc: SITE_CONFIG.emblemImage, kind: item.kind, ...options });
}

function linkAttrs(url) {
    return url ? `href="${escapeHtml(url)}" target="_blank" rel="noopener"` : "";
}

function featuredNewsHtml(item) {
    const url = safeUrl(item.link);
    const tag = url ? "a" : "div";
    return `
        <${tag} class="news-feature" ${linkAttrs(url)}>
            ${newsCover(item, { className: "news-feature__cover", eager: true })}
            <div class="news-feature__body">
                <div class="news-meta">${categoryBadge(item.category)}${newsDate(item)}</div>
                <h3 class="news-feature__title">${escapeHtml(item.title)}</h3>
                ${url ? `<span class="text-link">อ่านประกาศ${icon("external-link")}</span>` : ""}
            </div>
        </${tag}>`;
}

function newsCardHtml(item) {
    const url = safeUrl(item.link);
    const tag = url ? "a" : "article";
    return `
        <${tag} class="news-card" ${linkAttrs(url)}>
            ${newsCover(item, { className: "news-card__cover" })}
            <div class="news-card__body">
                <div class="news-meta">${categoryBadge(item.category)}${newsDate(item)}</div>
                <h3 class="news-card__title">${escapeHtml(item.title)}</h3>
            </div>
        </${tag}>`;
}

function downloadButtons(doc, compact) {
    const files = documentFormats(doc);
    if (!files.length) return `<span class="register__none">ยังไม่มีไฟล์</span>`;
    return files.map(file => {
        const visual = fileVisual(fileKindFromFormat(file.type));
        const label = visual.label === "ไฟล์" ? file.type : visual.label;
        return `<a class="file-button file-button--${visual.tone}" ${linkAttrs(safeUrl(file.link))} aria-label="ดาวน์โหลด ${escapeHtml(doc.name)} (${escapeHtml(label)})">
            ${icon(compact ? "download" : visual.icon)}<span${compact ? ' class="visually-hidden"' : ""}>${escapeHtml(label)}</span></a>`;
    }).join("");
}

function registerRowHtml(doc, { compact = false } = {}) {
    const kind = fileKindFromFormat(doc.type1 || doc.type2);
    const preview = safeUrl(doc.link1 || doc.link2);
    const cover = coverHtml({ src: doc.cover, alt: "", kind, className: "register__thumb" });
    return `
        <li class="register__row">
            ${preview ? `<a class="register__thumb-link" ${linkAttrs(preview)} tabindex="-1" aria-hidden="true">${cover}</a>` : cover}
            <div class="register__info">
                <p class="register__name">${escapeHtml(doc.name)}</p>
                <p class="register__category">${escapeHtml(doc.category)}</p>
            </div>
            <div class="register__actions">${downloadButtons(doc, compact)}</div>
        </li>`;
}

function documentCardHtml(doc) {
    const kind = fileKindFromFormat(doc.type1 || doc.type2);
    const preview = safeUrl(doc.link1 || doc.link2);
    const cover = coverHtml({ src: doc.cover, alt: `ตัวอย่างหน้าแรกของ ${doc.name}`, kind, className: "report-card__cover report-card__cover--document" });
    return `
        <li>
            <article class="report-card">
                ${preview ? `<a class="report-card__link" ${linkAttrs(preview)} tabindex="-1" aria-hidden="true">${cover}</a>` : cover}
                <div class="report-card__body report-card__body--document">
                    <span class="badge badge--lac">${escapeHtml(doc.category)}</span>
                    <h2 class="report-card__title">${escapeHtml(doc.name)}</h2>
                    <div class="report-card__actions">${downloadButtons(doc, false)}</div>
                </div>
            </article>
        </li>`;
}

function skeletonCards(count) {
    return Array.from({ length: count }, () => `
        <li aria-hidden="true"><div class="report-card"><div class="report-card__cover skeleton"></div>
            <div class="report-card__body"><div class="skeleton skeleton-line"></div><div class="skeleton skeleton-line skeleton-line--short"></div></div></div></li>`).join("");
}

function skeletonRows(count) {
    return Array.from({ length: count }, () => `
        <li class="register__row" aria-hidden="true">
            <div class="register__thumb skeleton"></div>
            <div class="register__info"><div class="skeleton skeleton-line"></div><div class="skeleton skeleton-line skeleton-line--short"></div></div>
        </li>`).join("");
}

function renderLoading() {
    $("[data-home-news]").innerHTML = `<div class="news-feature skeleton skeleton-block" aria-hidden="true"></div>`;
    $("[data-home-docs]").innerHTML = skeletonRows(4);
    $("[data-documents-list]").innerHTML = skeletonCards(6);
    $("[data-news-grid]").innerHTML = Array.from({ length: 3 }, () => `<div class="news-card skeleton skeleton-block" aria-hidden="true"></div>`).join("");
}

function renderHomeSection() {
    const [featured, ...rest] = state.data.news;
    $("[data-home-news]").innerHTML = featured
        ? featuredNewsHtml(featured) + `<div class="home-news__more">${rest.slice(0, 2).map(newsCardHtml).join("")}</div>`
        : emptyStateHtml("ยังไม่มีประกาศในตอนนี้");

    const latestDocs = state.data.documents.slice(0, 5);
    $("[data-home-docs]").innerHTML = latestDocs.length
        ? latestDocs.map(doc => registerRowHtml(doc, { compact: true })).join("")
        : `<li>${emptyStateHtml("ยังไม่มีเอกสาร")}</li>`;

    const categories = documentCategories();
    $("[data-hero-categories]").innerHTML = categories.map(category =>
        `<a class="hero__shortcut" href="#documents" data-category="${escapeHtml(category)}">${escapeHtml(category)}</a>`).join("");
}

function documentCategories() {
    return [...new Set(state.data.documents.map(doc => doc.category))];
}

function paginate(items, page, perPage) {
    const totalPages = Math.max(1, Math.ceil(items.length / perPage));
    const current = Math.min(Math.max(1, page), totalPages);
    return { current, totalPages, items: items.slice((current - 1) * perPage, current * perPage) };
}

function renderPagination(container, current, totalPages, onSelect) {
    if (totalPages <= 1) {
        container.innerHTML = "";
        return;
    }
    const buttons = [];
    buttons.push(`<button type="button" class="page-button" data-page-number="${current - 1}" ${current === 1 ? "disabled" : ""} aria-label="หน้าก่อนหน้า">${icon("chevron-left")}</button>`);
    for (let page = 1; page <= totalPages; page++) {
        buttons.push(`<button type="button" class="page-button" data-page-number="${page}" ${page === current ? 'aria-current="page"' : ""}>${page}</button>`);
    }
    buttons.push(`<button type="button" class="page-button" data-page-number="${current + 1}" ${current === totalPages ? "disabled" : ""} aria-label="หน้าถัดไป">${icon("chevron-right")}</button>`);
    container.innerHTML = buttons.join("");
    container.onclick = event => {
        const button = event.target.closest("[data-page-number]");
        if (button && !button.disabled) onSelect(Number(button.dataset.pageNumber));
    };
}

function scrollToPageTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderNewsPage() {
    const matches = state.data.news.filter(item => matchesQuery(item.title, state.newsQuery));
    const { current, totalPages, items } = paginate(matches, state.newsPage, NEWS_PER_PAGE);
    state.newsPage = current;
    $("[data-news-grid]").innerHTML = items.length
        ? items.map(newsCardHtml).join("")
        : emptyStateHtml(state.newsQuery ? `ไม่พบประกาศที่มีคำว่า "${state.newsQuery}" ลองใช้คำที่สั้นลง` : "ยังไม่มีประกาศในตอนนี้");
    renderPagination($("[data-news-pagination]"), current, totalPages, page => {
        state.newsPage = page;
        renderNewsPage();
        scrollToPageTop();
    });
    renderIcons($("[data-page='news']"));
}

function filteredDocuments() {
    return state.data.documents.filter(doc =>
        (!state.docCategory || doc.category === state.docCategory) &&
        matchesQuery(`${doc.name} ${doc.category}`, state.docQuery));
}

function renderDocumentCategories() {
    const chips = [["", "ทุกหมวด"], ...documentCategories().map(category => [category, category])];
    $("[data-document-categories]").innerHTML = chips.map(([value, label]) =>
        `<button type="button" class="chip" data-category="${escapeHtml(value)}" aria-pressed="${state.docCategory === value}">${escapeHtml(label)}</button>`).join("");
}

function renderDocumentsPage() {
    const matches = filteredDocuments();
    const { current, totalPages, items } = paginate(matches, state.docPage, DOCS_PER_PAGE);
    state.docPage = current;
    $("[data-documents-count]").textContent = state.data.documents.length ? `พบ ${matches.length} รายการ` : "";
    $("[data-documents-list]").innerHTML = items.length
        ? items.map(documentCardHtml).join("")
        : `<li class="report-grid__full">${emptyStateHtml("ไม่พบเอกสารที่ตรงกับคำค้นหรือหมวดที่เลือก ลองล้างคำค้นแล้วเลือก \"ทุกหมวด\"")}</li>`;
    renderDocumentCategories();
    renderPagination($("[data-documents-pagination]"), current, totalPages, page => {
        state.docPage = page;
        renderDocumentsPage();
        scrollToPageTop();
    });
    renderIcons($("[data-page='documents']"));
}

function renderStatsPage() {
    const stats = state.data.stats;
    $("[data-stats-grid]").innerHTML = stats.length ? stats.map(stat => {
        const url = safeUrl(stat.link);
        return `
            <article class="report-card">
                ${coverHtml({ src: stat.imageUrl, alt: "", kind: "file", className: "report-card__cover", position: "center" })}
                <div class="report-card__body">
                    <h2 class="report-card__title">${escapeHtml(stat.title)}</h2>
                    <p class="report-card__text">${escapeHtml(stat.description || "ไม่มีคำอธิบายเพิ่มเติม")}</p>
                    ${url ? `<a class="btn btn--secondary btn--sm" ${linkAttrs(url)}>${icon("folder-open")}เปิดรายงาน</a>` : ""}
                </div>
            </article>`;
    }).join("") : emptyStateHtml("ยังไม่มีรายงานสถิติในตอนนี้");
    renderIcons($("[data-page='stats']"));
}

function renderAll() {
    renderHomeSection();
    renderNewsPage();
    renderDocumentsPage();
    renderStatsPage();
    renderIcons(document);
}

function finderMatches(query) {
    return state.data.documents.filter(doc => matchesQuery(`${doc.name} ${doc.category}`, query));
}

function renderFinder() {
    const input = $("#finder-input");
    const panel = $("[data-finder-results]");
    const query = input.value.trim();
    if (!query) {
        panel.hidden = true;
        $("#finder-count").textContent = "";
        return;
    }
    const matches = finderMatches(query);
    $("#finder-count").textContent = `พบ ${matches.length} เอกสาร`;
    panel.innerHTML = matches.length
        ? `<ul class="register register--finder">${matches.slice(0, FINDER_LIMIT).map(doc => registerRowHtml(doc, { compact: true })).join("")}</ul>
           <a class="finder__all" href="#documents" data-finder-all>ดูผลทั้งหมด ${matches.length} รายการในทะเบียนเอกสาร</a>`
        : `<p class="finder__empty">ไม่พบเอกสารที่ตรงกับ "${escapeHtml(query)}" ลองพิมพ์คำที่สั้นลง เช่น "ทอ" หรือ "ระเบียบ"</p>`;
    panel.hidden = false;
    renderIcons(panel);
}

function openDocuments({ query = "", category = "" } = {}) {
    state.docQuery = query;
    state.docCategory = category;
    state.docPage = 1;
    $("[data-documents-search]").value = query;
    renderDocumentsPage();
    navigate("documents");
}

function setupFinder() {
    const form = $("[data-finder]");
    const input = $("#finder-input");
    const panel = $("[data-finder-results]");
    input.addEventListener("input", renderFinder);
    form.addEventListener("submit", event => {
        event.preventDefault();
        openDocuments({ query: input.value.trim() });
    });
    input.addEventListener("keydown", event => {
        if (event.key === "ArrowDown") {
            const first = panel.querySelector("a.file-button, a.finder__all");
            if (first) {
                event.preventDefault();
                first.focus();
            }
        }
        if (event.key === "Escape") panel.hidden = true;
    });
    panel.addEventListener("keydown", event => {
        const links = [...panel.querySelectorAll("a.file-button, a.finder__all")];
        const index = links.indexOf(document.activeElement);
        if (event.key === "ArrowDown" && index < links.length - 1) {
            event.preventDefault();
            links[index + 1].focus();
        }
        if (event.key === "ArrowUp") {
            event.preventDefault();
            (index > 0 ? links[index - 1] : input).focus();
        }
        if (event.key === "Escape") {
            panel.hidden = true;
            input.focus();
        }
    });
    panel.addEventListener("click", event => {
        if (event.target.closest("[data-finder-all]") && isPlainLeftClick(event)) {
            event.preventDefault();
            openDocuments({ query: input.value.trim() });
        }
    });
    document.addEventListener("click", event => {
        if (!form.contains(event.target)) panel.hidden = true;
    });
}

function showPage(pageId, { smooth = true } = {}) {
    state.currentPage = pageId;
    document.querySelectorAll("[data-page]").forEach(section => {
        section.hidden = section.dataset.page !== pageId;
    });
    document.title = documentTitle(pageId);
    setCurrentNav(pageId);
    closeMobileMenu();
    window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
}

function navigate(pageId) {
    if (!HOME_PAGES.includes(pageId)) pageId = "home";
    if (getPageFromHash(location.hash) !== pageId) history.pushState({ page: pageId }, "", pageUrl(pageId, location));
    showPage(pageId);
}

function handleLocationChange() {
    const pageId = getPageFromHash(location.hash);
    if (pageId !== state.currentPage) showPage(pageId);
}

function setupRouting() {
    window.addEventListener("popstate", handleLocationChange);
    window.addEventListener("hashchange", handleLocationChange);
    document.addEventListener("click", event => {
        const categoryLink = event.target.closest("[data-category]");
        if (categoryLink && isPlainLeftClick(event)) {
            event.preventDefault();
            if (categoryLink.closest("[data-document-categories]")) {
                state.docCategory = categoryLink.dataset.category;
                state.docPage = 1;
                renderDocumentsPage();
            } else {
                openDocuments({ category: categoryLink.dataset.category });
            }
            return;
        }
        const trigger = event.target.closest("[data-target]");
        if (!trigger || !HOME_PAGES.includes(trigger.dataset.target) || !isPlainLeftClick(event)) return;
        event.preventDefault();
        navigate(trigger.dataset.target);
    });
}

function setupFilters() {
    $("[data-news-search]").addEventListener("input", event => {
        state.newsQuery = event.target.value;
        state.newsPage = 1;
        renderNewsPage();
    });
    $("[data-documents-search]").addEventListener("input", event => {
        state.docQuery = event.target.value;
        state.docPage = 1;
        renderDocumentsPage();
    });
}

function setupStickyShadow() {
    const update = () => {
        document.querySelectorAll(".page-head").forEach(head => {
            if (head.offsetParent === null) return;
            const stickyTop = parseFloat(getComputedStyle(head).top) || 0;
            head.classList.toggle("is-stuck", window.scrollY > 0 && head.getBoundingClientRect().top <= stickyTop + 1);
        });
    };
    window.addEventListener("scroll", update, { passive: true });
}

function setStatus(message, tone) {
    const status = $("[data-load-status]");
    status.className = `notice notice--${tone} load-status`;
    status.textContent = message;
    status.hidden = !message;
}

async function loadData() {
    renderLoading();
    try {
        state.data = await fetchSiteData();
        setStatus(state.data.hasStats ? "" : "ระบบข้อมูลยังไม่ส่งรายงานสถิติ ตรวจสอบชีต Stats และ Deploy เวอร์ชันล่าสุด", "warning");
    } catch (error) {
        state.data = { news: [], documents: [], stats: [] };
        setStatus(`โหลดข้อมูลไม่สำเร็จ: ${error.message}`, "error");
    }
    renderAll();
    if (state.currentPage === "home" && $("#finder-input").value) renderFinder();
}

mountSiteChrome({ root: "./", current: getPageFromHash(location.hash), onHomePage: true });
setupRouting();
setupFilters();
setupFinder();
setupStickyShadow();
showPage(getPageFromHash(location.hash), { smooth: false });
loadData();
