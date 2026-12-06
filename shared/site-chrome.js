import { SITE_CONFIG } from "./site-data.js";
import { icon, renderIcons } from "./visuals.js";

export const NAV_ITEMS = Object.freeze([
    { id: "home", label: "หน้าแรก", path: "", hash: "" },
    { id: "news", label: "ข่าวประชาสัมพันธ์", path: "", hash: "#news" },
    { id: "documents", label: "เอกสาร", path: "", hash: "#documents" },
    { id: "stats", label: "สถิติ", path: "", hash: "#stats" },
    { id: "exam", label: "ตารางสอบปลายภาค", url: "https://watpolccc.github.io/examche/" }
]);

const HOME_SECTIONS = new Set(["home", "news", "documents", "stats"]);

const RIBBON_SVG = `<svg class="mourning-ribbon" viewBox="0 0 40 60" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M20 3C12.5 3 8.5 8.2 8.5 14.5c0 5 2.8 10.2 6 15.3L3.5 56l8.5 2.2L20 39.5l8 18.7 8.5-2.2-11-26.2c3.2-5.1 6-10.3 6-15.3C31.5 8.2 27.5 3 20 3zm0 6.5c3 0 5 2.1 5 5.2 0 3-2 7-5 11.3-3-4.3-5-8.3-5-11.3 0-3.1 2-5.2 5-5.2z"/></svg>`;

export function navHref(item, root, onHomePage) {
    if (item.url) return item.url;
    if (onHomePage && HOME_SECTIONS.has(item.id)) return item.hash || "./";
    return `${root}${item.path}${item.hash}`;
}

function navLinks(root, onHomePage, className) {
    return NAV_ITEMS.map(item => {
        const routed = onHomePage && HOME_SECTIONS.has(item.id);
        const external = item.url ? ` target="_blank" rel="noopener"` : "";
        return `<a class="${className}" href="${navHref(item, root, onHomePage)}" data-nav="${item.id}"${external}${routed ? ` data-target="${item.id}"` : ""}>${item.label}${item.url ? icon("external-link") : ""}</a>`;
    }).join("");
}

function mourningToggle() {
    return `
        <button type="button" class="mourning-toggle" role="switch" aria-checked="false" aria-label="โหมดไว้อาลัย">
            ${RIBBON_SVG}
            <span class="switch-track"><span class="switch-thumb"></span></span>
        </button>`;
}

function headerHtml(root, onHomePage) {
    return `
        <div class="container site-header__bar">
            <a class="site-brand" href="${onHomePage ? "./" : root}"${onHomePage ? ' data-target="home"' : ""}>
                ${RIBBON_SVG}
                <img class="site-brand__logo" src="${root}${SITE_CONFIG.emblemImage}" alt="" width="44" height="44">
                <span>
                    <span class="site-brand__name">งานวัดผลและประเมินผล</span>
                    <span class="site-brand__unit">ฝ่ายวิชาการ วิทยาลัยพณิชยการเชตุพน</span>
                </span>
            </a>
            <nav class="site-nav" aria-label="เมนูหลัก">${navLinks(root, onHomePage, "site-nav__link")}</nav>
            ${mourningToggle()}
            <button type="button" class="menu-button" aria-expanded="false" aria-controls="mobile-menu" aria-label="เปิดเมนู">${icon("menu")}</button>
        </div>
        <div class="mobile-menu" id="mobile-menu" hidden>
            <nav aria-label="เมนูหลัก (มือถือ)">${navLinks(root, onHomePage, "mobile-menu__link")}</nav>
            ${mourningToggle()}
        </div>`;
}

function footerHtml(root) {
    return `
        <div class="container site-footer__grid">
            <div class="site-footer__brand">
                <div class="site-footer__identity">
                    <img class="site-footer__logo" src="${root}${SITE_CONFIG.emblemImage}" alt="" width="52" height="52">
                    <div>
                        <p class="site-footer__name">งานวัดผลและประเมินผล</p>
                        <p class="site-footer__college">วิทยาลัยพณิชยการเชตุพน</p>
                    </div>
                </div>
                <button type="button" class="footer-toggle" aria-expanded="false" aria-controls="footer-more">
                    <span data-footer-toggle-label>เพิ่มเติม</span>${icon("chevron-down")}
                </button>
            </div>
            <div class="site-footer__more" id="footer-more">
                <h2 class="site-footer__heading">ลิงก์ที่เกี่ยวข้อง</h2>
                <ul class="site-footer__list">
                    <li><a href="https://chetupon.ac.th/" target="_blank" rel="noopener">เว็บไซต์วิทยาลัยพณิชยการเชตุพน</a></li>
                    <li><a href="https://www.facebook.com/chetupon2020" target="_blank" rel="noopener">งานศูนย์ดิจิทัลและสื่อสารองค์กร วิทยาลัยพณิชยการเชตุพน</a></li>
                    <li><a href="https://www.moe.go.th/" target="_blank" rel="noopener">กระทรวงศึกษาธิการ</a></li>
                </ul>
            </div>
            <div class="site-footer__more">
                <h2 class="site-footer__heading">ติดต่อหน่วยงาน</h2>
                <ul class="site-footer__list">
                    <li class="site-footer__contact">${icon("map-pin")}<span>126 ถ.ประชาอุทิศ แขวงราษฎร์บูรณะ เขตราษฎร์บูรณะ กรุงเทพมหานคร 10140</span></li>
                    <li class="site-footer__contact">${icon("phone")}<a href="tel:024273399">02 427 3399</a></li>
                    <li class="site-footer__contact">${icon("mail")}<a href="mailto:watpol.ccc@chetupon.ac.th">watpol.ccc@chetupon.ac.th</a></li>
                </ul>
            </div>
        </div>
        <div class="container site-footer__legal">งานวัดผลและประเมินผล ฝ่ายวิชาการ วิทยาลัยพณิชยการเชตุพน</div>`;
}

function syncMourningToggles() {
    const isOn = document.documentElement.classList.contains("mourning");
    document.querySelectorAll(".mourning-toggle").forEach(button => {
        button.setAttribute("aria-checked", String(isOn));
        button.title = isOn ? "ปิดโหมดไว้อาลัย" : "เปิดโหมดไว้อาลัย";
    });
}

function toggleMourning() {
    const isOn = document.documentElement.classList.toggle("mourning");
    try {
        localStorage.setItem("mourningMode", isOn ? "on" : "off");
    } catch {
    }
    syncMourningToggles();
}

export function setCurrentNav(pageId) {
    document.querySelectorAll("[data-nav]").forEach(link => {
        if (link.dataset.nav === pageId) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    });
}

export function closeMobileMenu() {
    const menu = document.getElementById("mobile-menu");
    const button = document.querySelector(".menu-button");
    if (menu) menu.hidden = true;
    button?.setAttribute("aria-expanded", "false");
}

export function mountSiteChrome({ root = "./", current = "home", onHomePage = false } = {}) {
    const header = document.querySelector("[data-site-header]");
    const footer = document.querySelector("[data-site-footer]");
    header.classList.add("site-header");
    header.innerHTML = headerHtml(root, onHomePage);
    footer.classList.add("site-footer");
    footer.dataset.collapsed = "true";
    footer.innerHTML = footerHtml(root);

    header.querySelector(".menu-button").addEventListener("click", event => {
        const menu = document.getElementById("mobile-menu");
        menu.hidden = !menu.hidden;
        event.currentTarget.setAttribute("aria-expanded", String(!menu.hidden));
    });
    header.querySelectorAll(".mobile-menu__link").forEach(link => link.addEventListener("click", closeMobileMenu));
    document.querySelectorAll(".mourning-toggle").forEach(button => button.addEventListener("click", toggleMourning));

    footer.querySelector(".footer-toggle").addEventListener("click", event => {
        const expanded = footer.dataset.collapsed === "true";
        footer.dataset.collapsed = String(!expanded);
        event.currentTarget.setAttribute("aria-expanded", String(expanded));
        footer.querySelector("[data-footer-toggle-label]").textContent = expanded ? "ซ่อน" : "เพิ่มเติม";
        if (expanded) footer.scrollIntoView({ behavior: "smooth", block: "end" });
    });

    syncMourningToggles();
    setCurrentNav(current);
    renderIcons(document);
}
