import { escapeHtml, safeUrl } from "./site-data.js";

const FILE_VISUALS = {
    pdf: { icon: "file-text", label: "PDF", tone: "pdf" },
    word: { icon: "file-type-2", label: "Word", tone: "word" },
    excel: { icon: "file-spreadsheet", label: "Excel", tone: "excel" },
    image: { icon: "image", label: "รูปภาพ", tone: "other" },
    video: { icon: "play-circle", label: "วิดีโอ", tone: "other" },
    folder: { icon: "folder-open", label: "โฟลเดอร์", tone: "other" },
    web: { icon: "globe", label: "เว็บไซต์", tone: "other" },
    file: { icon: "file", label: "ไฟล์", tone: "other" }
};

export function fileKindFromFormat(format) {
    const value = String(format || "").toUpperCase();
    if (value.includes("PDF")) return "pdf";
    if (/XLS|EXCEL|CSV/.test(value)) return "excel";
    if (/DOC|WORD/.test(value)) return "word";
    return "file";
}

export function fileVisual(kind) {
    return FILE_VISUALS[kind] || FILE_VISUALS.file;
}

export function icon(name, extraClass = "") {
    return `<i data-lucide="${name}" class="icon ${extraClass}" aria-hidden="true"></i>`;
}

export function renderIcons(root = document) {
    if (window.lucide) window.lucide.createIcons({ root });
}

export function coverHtml({ src, alt = "", fallbackSrc = "", kind = "file", className = "", eager = false, position = "top" }) {
    let imageSrc = safeUrl(src, document.baseURI);
    const fallback = safeUrl(fallbackSrc, document.baseURI);
    let fit = position;
    if (!imageSrc && fallback) {
        imageSrc = fallback;
        fit = "center";
    }
    const onError = fallback && imageSrc !== fallback
        ? `this.onerror=function(){this.remove()};this.dataset.fit='center';this.src='${fallback}'`
        : "this.remove()";
    const visual = fileVisual(kind);
    return `
        <div class="cover cover--${visual.tone} ${className}">
            <span class="cover__placeholder">${icon(visual.icon)}</span>
            ${imageSrc ? `<img class="cover__img" src="${escapeHtml(imageSrc)}" alt="${escapeHtml(alt)}" data-fit="${fit}"
                loading="${eager ? "eager" : "lazy"}" referrerpolicy="no-referrer"
                onload="this.dataset.loaded='true'" onerror="${escapeHtml(onError)}">` : ""}
        </div>`;
}

export function emptyStateHtml(message, action = "") {
    return `
        <div class="empty-state">
            <svg class="empty-state__art" viewBox="0 0 160 110" aria-hidden="true">
                <rect x="30" y="22" width="64" height="78" rx="6" fill="var(--color-surface)" stroke="var(--color-line-strong)" stroke-width="2"/>
                <rect x="54" y="10" width="64" height="78" rx="6" fill="var(--color-lac-tint)" stroke="var(--color-lac)" stroke-width="2"/>
                <rect x="64" y="26" width="40" height="5" rx="2.5" fill="var(--color-lac)" opacity=".35"/>
                <rect x="64" y="38" width="30" height="5" rx="2.5" fill="var(--color-lac)" opacity=".35"/>
                <rect x="64" y="50" width="36" height="5" rx="2.5" fill="var(--color-lac)" opacity=".35"/>
                <circle cx="118" cy="82" r="14" fill="var(--color-gold)"/>
                <path d="M112 82h12M118 76v12" stroke="var(--color-surface)" stroke-width="3" stroke-linecap="round"/>
            </svg>
            <p class="empty-state__text">${escapeHtml(message)}</p>
            ${action}
        </div>`;
}
