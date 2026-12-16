
/* =========================================================
   SHAMMAS QAZI - RESEARCH ARCHIVE
   MAIN BLOG JAVASCRIPT
========================================================= */

"use strict";


/* =========================================================
   01 - GLOBAL CONFIGURATION
========================================================= */

const CONFIG = {

    registry: "articles.json",

    siteName: "Shammas Qazi",

    archiveTitle: "Research Logs | Shammas Qazi",

    copyFeedbackDuration: 2000

};


/* =========================================================
   02 - APPLICATION STATE
========================================================= */

const STATE = {

    articles: [],

    activeCategory: "all",

    searchQuery: "",

    currentArticle: null

};


/* =========================================================
   03 - DOM UTILITIES
========================================================= */

function getElement(id) {

    return document.getElementById(id);

}


function createElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {

        element.className = className;

    }

    if (text !== undefined) {

        element.textContent = text;

    }

    return element;

}


/* =========================================================
   04 - ARTICLE VALIDATION
========================================================= */

function isValidArticle(article) {

    return (

        article !== null &&

        typeof article === "object" &&

        typeof article.id === "string" &&

        /^[a-z0-9][a-z0-9-]*$/.test(article.id) &&

        typeof article.title === "string" &&

        article.title.trim().length > 0 &&

        typeof article.description === "string" &&

        typeof article.category === "string" &&

        typeof article.date === "string" &&

        /^\d{4}-\d{2}-\d{2}$/.test(article.date) &&

        Array.isArray(article.tags) &&

        article.tags.every(

            (tag) => typeof tag === "string"

        ) &&

        typeof article.file === "string" &&

        /^articles\/[a-z0-9-]+\.md$/.test(article.file)

    );

}


/* =========================================================
   05 - DATE FORMATTING
========================================================= */

function formatDate(date) {

    const parsedDate = new Date(

        `${date}T00:00:00Z`

    );

    if (Number.isNaN(parsedDate.getTime())) {

        return date;

    }

    return parsedDate.toLocaleDateString(

        "en-GB",

        {

            day: "2-digit",

            month: "short",

            year: "numeric",

            timeZone: "UTC"

        }

    ).toUpperCase();

}


/* =========================================================
   06 - ARTICLE URL GENERATOR
========================================================= */

function getArticleUrl(articleId) {

    const url = new URL(

        "./",

        document.baseURI

    );

    url.searchParams.set(

        "article",

        articleId

    );

    return url.href;

}


/* =========================================================
   07 - STATUS MESSAGES
========================================================= */

function showStatus(container, message, className) {

    if (!container) {

        return;

    }

    const status = createElement(

        "p",

        className,

        message

    );

    container.replaceChildren(status);

}


/* =========================================================
   08 - ARTICLE REGISTRY LOADER

   SINGLE SOURCE OF TRUTH:
       blog/articles.json
========================================================= */

async function loadArticleRegistry() {

    const response = await fetch(

        CONFIG.registry,

        {

            cache: "no-cache"

        }

    );

    if (!response.ok) {

        throw new Error(

            `Article registry returned HTTP ${response.status}`

        );

    }

    const registry = await response.json();

    if (!Array.isArray(registry)) {

        throw new Error(

            "Invalid article registry format."

        );

    }


    /* VALIDATE ARTICLES */

    const validArticles = registry.filter(

        isValidArticle

    );


    /* REPORT INVALID ENTRIES */

    if (validArticles.length !== registry.length) {

        console.warn(

            "[!] Invalid article entries were skipped."

        );

    }


    /* REMOVE DUPLICATE ARTICLE IDS */

    const uniqueArticles = new Map();

    validArticles.forEach((article) => {

        if (!uniqueArticles.has(article.id)) {

            uniqueArticles.set(

                article.id,

                article

            );

        }

    });


    /* SORT NEWEST ARTICLES FIRST */

    STATE.articles = Array.from(

        uniqueArticles.values()

    ).sort(

        (first, second) =>

            second.date.localeCompare(first.date)

    );

}


/* =========================================================
   09 - ARTICLE COUNTER
========================================================= */

function updateArticleCounter() {

    const counter = getElement(

        "article-count"

    );

    if (!counter) {

        return;

    }

    counter.textContent = String(

        STATE.articles.length

    ).padStart(2, "0");

}


/* =========================================================
   10 - ARTICLE METADATA GENERATOR
========================================================= */

function createArticleMetadata(article) {

    const metadata = createElement(

        "div",

        "article-meta"

    );


    /* ARTICLE CATEGORY */

    const category = createElement(

        "span",

        "article-category",

        article.category.toUpperCase()

    );


    /* PUBLICATION DATE */

    const date = createElement(

        "time",

        "article-date",

        formatDate(article.date)

    );

    date.dateTime = article.date;


    /* ASSEMBLE METADATA */

    metadata.append(

        category,

        date

    );

    return metadata;

}


/* =========================================================
   11 - ARTICLE TAG GENERATOR
========================================================= */

function createArticleTags(article) {

    const tags = createElement(

        "div",

        "article-tags"

    );

    article.tags.forEach((tag) => {

        const tagElement = createElement(

            "span",

            "article-tag",

            tag

        );

        tags.appendChild(tagElement);

    });

    return tags;

}


/* =========================================================
   12 - ARTICLE CARD GENERATOR
========================================================= */

function createArticleCard(article) {


    /* ARTICLE CARD */

    const card = createElement(

        "article",

        "article-card"

    );


    /* ARTICLE METADATA */

    const metadata = createArticleMetadata(

        article

    );


    /* ARTICLE TITLE */

    const title = createElement(

        "h2"

    );

    const titleLink = createElement(

        "a",

        "",

        article.title

    );

    titleLink.href = getArticleUrl(

        article.id

    );

    title.appendChild(titleLink);


    /* ARTICLE DESCRIPTION */

    const description = createElement(

        "p",

        "",

        article.description

    );


    /* ARTICLE TAGS */

    const tags = createArticleTags(

        article

    );


    /* READ ARTICLE LINK */

    const readLink = createElement(

        "a",

        "read-link",

        "[ read research log ] →"

    );

    readLink.href = getArticleUrl(

        article.id

    );

    readLink.setAttribute(

        "aria-label",

        `Read research log: ${article.title}`

    );


    /* ASSEMBLE ARTICLE CARD */

    card.append(

        metadata,

        title,

        description

    );

    if (article.tags.length > 0) {

        card.appendChild(tags);

    }

    card.appendChild(readLink);

    return card;

}


/* =========================================================
   13 - CATEGORY FILTER GENERATOR

   CATEGORIES ARE AUTOMATICALLY EXTRACTED
   FROM THE ARTICLE REGISTRY.
========================================================= */

function renderCategoryFilters() {

    const container = getElement(

        "blog-filters"

    );

    if (!container) {

        return;

    }


    /* EXTRACT UNIQUE CATEGORIES */

    const categories = Array.from(

        new Set(

            STATE.articles.map(

                (article) => article.category

            )

        )

    ).sort(

        (first, second) =>

            first.localeCompare(second)

    );


    /* ADD DEFAULT ALL CATEGORY */

    const filters = [

        {

            value: "all",

            label: "All"

        },

        ...categories.map((category) => ({

            value: `category:${category}`,

            label: category

        }))

    ];


    /* CREATE FILTER BUTTONS */

    const fragment = document.createDocumentFragment();

    filters.forEach((filter) => {

        const button = createElement(

            "button",

            "filter-btn",

            filter.label

        );

        button.type = "button";

        button.dataset.category = filter.value;


        /* ACTIVE FILTER STATE */

        const isActive =

            STATE.activeCategory === filter.value;

        button.classList.toggle(

            "active",

            isActive

        );

        button.setAttribute(

            "aria-pressed",

            String(isActive)

        );


        /* FILTER CLICK HANDLER */

        button.addEventListener("click", () => {

            STATE.activeCategory = filter.value;

            updateActiveFilter();

            renderArticles();

        });

        fragment.appendChild(button);

    });

    container.replaceChildren(fragment);

}


/* =========================================================
   14 - ACTIVE CATEGORY STATE
========================================================= */

function updateActiveFilter() {

    const buttons = document.querySelectorAll(

        "#blog-filters .filter-btn"

    );

    buttons.forEach((button) => {

        const isActive =

            button.dataset.category ===

            STATE.activeCategory;

        button.classList.toggle(

            "active",

            isActive

        );

        button.setAttribute(

            "aria-pressed",

            String(isActive)

        );

    });

}


/* =========================================================
   15 - ARTICLE SEARCH AND FILTER ENGINE
========================================================= */

function getFilteredArticles() {

    const query = STATE.searchQuery

        .trim()

        .toLowerCase();


    /* SPLIT SEARCH INTO INDIVIDUAL TERMS */

    const searchTerms = query

        .split(/\s+/)

        .filter(Boolean);


    return STATE.articles.filter((article) => {


        /* CATEGORY FILTER */

        const matchesCategory =

            STATE.activeCategory === "all" ||

            `category:${article.category}` ===

                STATE.activeCategory;


        /* SEARCHABLE ARTICLE CONTENT */

        const searchableContent = [

            article.title,

            article.description,

            article.category,

            article.date,

            ...article.tags

        ].join(" ").toLowerCase();


        /* ALL SEARCH TERMS MUST MATCH */

        const matchesSearch = searchTerms.every(

            (term) => searchableContent.includes(term)

        );

        return matchesCategory && matchesSearch;

    });

}


/* =========================================================
   16 - ARTICLE RESULT COUNTER
========================================================= */

function updateResultCounter(count) {

    const counter = getElement(

        "result-count"

    );

    if (!counter) {

        return;

    }

    const label = count === 1

        ? "research log"

        : "research logs";

    counter.textContent =

        `[*] Showing ${count} of ${STATE.articles.length} ${label}`;

}


/* =========================================================
   17 - RENDER ARTICLE GRID
========================================================= */

function renderArticles() {

    const container = getElement(

        "article-list"

    );

    if (!container) {

        return;

    }


    /* GET FILTERED ARTICLES */

    const articles = getFilteredArticles();


    /* UPDATE RESULT COUNTER */

    updateResultCounter(

        articles.length

    );


    /* HANDLE EMPTY RESULTS */

    if (articles.length === 0) {

        const message = STATE.articles.length === 0

            ? "[*] No research logs published yet."

            : "[!] No research logs match your search.";

        showStatus(

            container,

            message,

            "blog-empty"

        );

        container.setAttribute(

            "aria-busy",

            "false"

        );

        return;

    }


    /* CREATE ARTICLE CARDS */

    const fragment = document.createDocumentFragment();

    articles.forEach((article) => {

        fragment.appendChild(

            createArticleCard(article)

        );

    });


    /* UPDATE ARTICLE GRID */

    container.replaceChildren(fragment);

    container.setAttribute(

        "aria-busy",

        "false"

    );

}


/* =========================================================
   18 - SEARCH INITIALIZATION
========================================================= */

function initializeSearch() {

    const input = getElement(

        "article-search"

    );

    if (!input) {

        return;

    }

    STATE.searchQuery = input.value;


    /* LIVE ARTICLE SEARCH */

    input.addEventListener("input", () => {

        STATE.searchQuery = input.value;

        renderArticles();

    });


    /* CLEAR SEARCH USING ESCAPE */

    input.addEventListener("keydown", (event) => {

        if (event.key === "Escape") {

            input.value = "";

            STATE.searchQuery = "";

            renderArticles();

        }

    });

}


/* =========================================================
   19 - BLOG VIEW MANAGEMENT
========================================================= */

function showArchiveView() {

    const hero = getElement(

        "blog-hero"

    );

    const list = getElement(

        "blog-list-view"

    );

    const reader = getElement(

        "blog-article-view"

    );

    if (hero) {

        hero.hidden = false;

    }

    if (list) {

        list.hidden = false;

    }

    if (reader) {

        reader.hidden = true;

    }

    STATE.currentArticle = null;

    document.title = CONFIG.archiveTitle;

}


function showArticleView() {

    const hero = getElement(

        "blog-hero"

    );

    const list = getElement(

        "blog-list-view"

    );

    const reader = getElement(

        "blog-article-view"

    );

    if (hero) {

        hero.hidden = true;

    }

    if (list) {

        list.hidden = true;

    }

    if (reader) {

        reader.hidden = false;

    }

}


/* =========================================================
   20 - ARTICLE HEADER GENERATOR
========================================================= */

function renderArticleHeader(article) {

    const header = getElement(

        "article-header"

    );

    if (!header) {

        return;

    }


    /* ARTICLE METADATA */

    const metadata = createArticleMetadata(

        article

    );


    /* ARTICLE TITLE */

    const title = createElement(

        "h1",

        "",

        article.title

    );


    /* ARTICLE DESCRIPTION */

    const description = createElement(

        "p",

        "",

        article.description

    );


    /* ARTICLE AUTHOR */

    const author = createElement(

        "div",

        "article-meta",

        `AUTHOR: ${CONFIG.siteName.toUpperCase()}`

    );


    /* ARTICLE TAGS */

    const tags = createArticleTags(

        article

    );


    /* ASSEMBLE ARTICLE HEADER */

    header.replaceChildren(

        metadata,

        title,

        description,

        author

    );

    if (article.tags.length > 0) {

        header.appendChild(tags);

    }

}


/* =========================================================
   21 - MARKDOWN DEPENDENCY VALIDATION
========================================================= */

function validateMarkdownDependencies() {

    if (

        typeof window.marked === "undefined" ||

        typeof window.marked.parse !== "function"

    ) {

        throw new Error(

            "Marked Markdown parser failed to load."

        );

    }

    if (

        typeof window.DOMPurify === "undefined" ||

        typeof window.DOMPurify.sanitize !== "function" ||

        !window.DOMPurify.isSupported

    ) {

        throw new Error(

            "DOMPurify sanitization library is unavailable."

        );

    }

}


/* =========================================================
   22 - MARKDOWN RENDERING

   MARKDOWN -> HTML -> SANITIZATION -> DOM

   NEVER INSERT UNSANITIZED MARKDOWN HTML.
========================================================= */

function renderMarkdown(markdown, container) {

    validateMarkdownDependencies();


    /* CONVERT MARKDOWN TO HTML */

    const renderedHtml = window.marked.parse(

        markdown,

        {

            gfm: true,

            breaks: false,

            async: false

        }

    );


    /* SANITIZE RENDERED HTML */

    const sanitizedContent = window.DOMPurify.sanitize(

        renderedHtml,

        {

            USE_PROFILES: {

                html: true

            },

            FORBID_TAGS: [

                "script",

                "iframe",

                "object",

                "embed",

                "form",

                "style",

                "link",

                "meta",

                "base",

                "video",

                "audio"

            ],

            FORBID_ATTR: [

                "style",

                "srcset",

                "formaction",

                "ping",

                "autofocus"

            ],

            ALLOW_DATA_ATTR: false,

            SANITIZE_NAMED_PROPS: true,

            RETURN_DOM_FRAGMENT: true

        }

    );


    /* INSERT SANITIZED CONTENT */

    container.replaceChildren(

        sanitizedContent

    );

}


/* =========================================================
   23 - ARTICLE LINK SECURITY
========================================================= */

function secureArticleLinks(container) {

    container.querySelectorAll("a").forEach((link) => {

        const href = link.getAttribute(

            "href"

        );

        if (!href) {

            return;

        }

        try {

            const url = new URL(

                href,

                document.baseURI

            );


            /* ALLOW ONLY APPROVED URL PROTOCOLS */

            const allowedProtocols = [

                "http:",

                "https:",

                "mailto:"

            ];

            if (!allowedProtocols.includes(url.protocol)) {

                link.removeAttribute("href");

                return;

            }


            /* EXTERNAL LINKS OPEN IN A NEW TAB */

            if (

                url.protocol !== "mailto:" &&

                url.origin !== window.location.origin

            ) {

                link.target = "_blank";

                link.rel = "noopener noreferrer";

            } else {

                link.removeAttribute("target");

            }

        } catch (error) {

            link.removeAttribute("href");

        }

    });

}


/* =========================================================
   24 - ARTICLE HEADING ANCHORS

   GENERATES SHAREABLE SECTION LINKS.
========================================================= */

function initializeHeadingAnchors(container) {

    const headings = container.querySelectorAll(

        "h1, h2, h3, h4, h5, h6"

    );

    const usedIds = new Set();

    headings.forEach((heading) => {


        /* GENERATE URL-FRIENDLY HEADING ID */

        const baseId = heading.textContent

            .toLowerCase()

            .trim()

            .replace(/[^a-z0-9\s-]/g, "")

            .replace(/\s+/g, "-")

            .replace(/-+/g, "-")

            .replace(/^-|-$/g, "") ||

            "section";


        /* PREVENT DUPLICATE IDS */

        let headingId = `log-${baseId}`;

        let suffix = 2;

        while (

            usedIds.has(headingId) ||

            document.getElementById(headingId)

        ) {

            headingId = `log-${baseId}-${suffix}`;

            suffix++;

        }

        usedIds.add(headingId);

        heading.id = headingId;

    });

}


/* =========================================================
   25 - COPY TEXT TO CLIPBOARD
========================================================= */

async function copyText(text) {

    if (

        navigator.clipboard &&

        window.isSecureContext

    ) {

        await navigator.clipboard.writeText(text);

        return;

    }


    /* FALLBACK FOR OLDER BROWSERS */

    const textarea = document.createElement(

        "textarea"

    );

    textarea.value = text;

    textarea.setAttribute(

        "readonly",

        ""

    );

    textarea.style.position = "fixed";

    textarea.style.left = "-9999px";

    document.body.appendChild(textarea);

    textarea.select();

    try {

        const copied = document.execCommand(

            "copy"

        );

        if (!copied) {

            throw new Error(

                "Clipboard copy failed."

            );

        }

    } finally {

        textarea.remove();

    }

}


/* =========================================================
   26 - CODE BLOCK TOOLBARS

   FEATURES:
       LANGUAGE LABEL
       COPY CODE BUTTON
       COPY SUCCESS FEEDBACK
========================================================= */

function initializeCodeBlocks(container) {

    const codeBlocks = container.querySelectorAll(

        "pre"

    );

    codeBlocks.forEach((pre) => {

        if (pre.closest(".code-block-wrapper")) {

            return;

        }

        const code = pre.querySelector(

            "code"

        );

        if (!code) {

            return;

        }


        /* DETECT CODE LANGUAGE */

        const languageClass = Array.from(

            code.classList

        ).find(

            (className) =>

                className.startsWith("language-")

        );

        const language = languageClass

            ? languageClass.replace("language-", "")

            : "terminal";


        /* CREATE CODE BLOCK WRAPPER */

        const wrapper = createElement(

            "div",

            "code-block-wrapper"

        );


        /* CREATE TOOLBAR */

        const toolbar = createElement(

            "div",

            "code-toolbar"

        );


        /* CREATE LANGUAGE LABEL */

        const languageLabel = createElement(

            "span",

            "code-language",

            language

        );


        /* CREATE COPY BUTTON */

        const copyButton = createElement(

            "button",

            "copy-code-btn",

            "[ copy ]"

        );

        copyButton.type = "button";

        copyButton.setAttribute(

            "aria-label",

            "Copy code to clipboard"

        );

        copyButton.setAttribute(

            "aria-live",

            "polite"

        );


        /* COPY BUTTON EVENT HANDLER */

        let feedbackTimer;

        copyButton.addEventListener("click", async () => {

            clearTimeout(feedbackTimer);

            copyButton.disabled = true;

            try {

                await copyText(

                    code.textContent

                );

                copyButton.textContent =

                    "[ copied ✓ ]";

                copyButton.classList.add(

                    "copied"

                );

            } catch (error) {

                console.error(

                    "Unable to copy code:",

                    error

                );

                copyButton.textContent =

                    "[ copy failed ]";

            } finally {

                copyButton.disabled = false;

                feedbackTimer = setTimeout(() => {

                    copyButton.textContent =

                        "[ copy ]";

                    copyButton.classList.remove(

                        "copied"

                    );

                }, CONFIG.copyFeedbackDuration);

            }

        });


        /* ASSEMBLE TOOLBAR */

        toolbar.append(

            languageLabel,

            copyButton

        );


        /* WRAP EXISTING CODE BLOCK */

        pre.parentNode.insertBefore(

            wrapper,

            pre

        );

        wrapper.append(

            toolbar,

            pre

        );

    });

}


/* =========================================================
   27 - RESPONSIVE ARTICLE TABLES
========================================================= */

function initializeTables(container) {

    const tables = container.querySelectorAll(

        "table"

    );

    tables.forEach((table) => {

        if (table.closest(".table-wrapper")) {

            return;

        }

        const wrapper = createElement(

            "div",

            "table-wrapper"

        );

        wrapper.tabIndex = 0;

        wrapper.setAttribute(

            "role",

            "region"

        );

        wrapper.setAttribute(

            "aria-label",

            "Scrollable article table"

        );

        table.parentNode.insertBefore(

            wrapper,

            table

        );

        wrapper.appendChild(table);

    });

}


/* =========================================================
   28 - IMAGE LIGHTBOX

   CLICK OR PRESS ENTER TO ENLARGE SCREENSHOTS.
========================================================= */

let previousImageFocus = null;


function openImageLightbox(image) {

    const dialog = getElement(

        "image-lightbox"

    );

    const lightboxImage = getElement(

        "lightbox-image"

    );

    const caption = getElement(

        "lightbox-caption"

    );

    if (

        !dialog ||

        !lightboxImage ||

        typeof dialog.showModal !== "function"

    ) {

        return;

    }

    previousImageFocus = image;

    lightboxImage.src =

        image.currentSrc || image.src;

    lightboxImage.alt =

        image.alt || "Research screenshot";

    if (caption) {

        caption.textContent =

            image.alt || "";

        caption.hidden = !image.alt;

    }

    if (!dialog.open) {

        dialog.showModal();

    }

}


function initializeLightbox() {

    const dialog = getElement(

        "image-lightbox"

    );

    const closeButton = getElement(

        "lightbox-close"

    );

    const image = getElement(

        "lightbox-image"

    );

    if (

        !dialog ||

        typeof dialog.close !== "function"

    ) {

        return;

    }


    /* CLOSE BUTTON */

    if (closeButton) {

        closeButton.addEventListener("click", () => {

            dialog.close();

        });

    }


    /* CLOSE WHEN CLICKING OUTSIDE IMAGE CONTAINER */

    dialog.addEventListener("click", (event) => {

        if (event.target === dialog) {

            dialog.close();

        }

    });


    /* CLEAN UP WHEN CLOSED */

    dialog.addEventListener("close", () => {

        if (image) {

            image.removeAttribute("src");

        }

        if (

            previousImageFocus &&

            previousImageFocus.isConnected

        ) {

            previousImageFocus.focus();

        }

        previousImageFocus = null;

    });

}


/* =========================================================
   29 - ARTICLE SCREENSHOT INITIALIZATION

   IMAGE PATH EXAMPLE:
       images/puppet/enumeration.png
========================================================= */

function initializeArticleImages(container) {

    const images = container.querySelectorAll(

        "img"

    );

    const dialog = getElement(

        "image-lightbox"

    );

    const supportsLightbox =

        dialog &&

        typeof dialog.showModal === "function";

    images.forEach((image) => {

        const source = image.getAttribute(

            "src"

        );

        if (!source) {

            image.remove();

            return;

        }


        /* RESTRICT IMAGES TO THE LOCAL BLOG DIRECTORY */

        try {

            const url = new URL(

                source,

                document.baseURI

            );

            const imageDirectory = new URL(

                "images/",

                document.baseURI

            );

            if (

                url.origin !== imageDirectory.origin ||

                !url.pathname.startsWith(

                    imageDirectory.pathname

                )

            ) {

                image.replaceWith(

                    createElement(

                        "p",

                        "image-caption",

                        "[!] External or invalid image omitted."

                    )

                );

                return;

            }

            image.src = url.href;

        } catch (error) {

            image.remove();

            return;

        }


        /* IMAGE PERFORMANCE */

        image.loading = "lazy";

        image.decoding = "async";

        image.referrerPolicy = "no-referrer";


        /* HANDLE FAILED IMAGE LOADS */

        function handleImageError() {

            const message = createElement(

                "p",

                "image-caption",

                `[!] Screenshot unavailable: ${image.alt || "image"}`

            );

            image.replaceWith(message);

        }

        image.addEventListener(

            "error",

            handleImageError,

            { once: true }

        );

        if (

            image.complete &&

            image.naturalWidth === 0

        ) {

            handleImageError();

            return;

        }


        /* ADD IMAGE ZOOM FUNCTIONALITY */

        if (supportsLightbox) {

            image.classList.add(

                "zoomable-image"

            );

            image.tabIndex = 0;

            image.setAttribute(

                "role",

                "button"

            );

            image.setAttribute(

                "aria-label",

                `Enlarge screenshot: ${image.alt || "Research image"}`

            );

            image.setAttribute(

                "aria-haspopup",

                "dialog"

            );

            image.addEventListener("click", (event) => {

                event.preventDefault();

                openImageLightbox(image);

            });

            image.addEventListener("keydown", (event) => {

                if (

                    event.key === "Enter" ||

                    event.key === " "

                ) {

                    event.preventDefault();

                    openImageLightbox(image);

                }

            });

        }

    });

}


/* =========================================================
   30 - ARTICLE CONTENT ENHANCEMENTS
========================================================= */

function enhanceArticleContent(container) {

    secureArticleLinks(container);

    initializeHeadingAnchors(container);

    initializeCodeBlocks(container);

    initializeTables(container);

    initializeArticleImages(container);

}


/* =========================================================
   31 - SCROLL TO ARTICLE SECTION
========================================================= */

function scrollToArticleSection() {

    if (!window.location.hash) {

        window.scrollTo({

            top: 0,

            behavior: "instant"

        });

        return;

    }

    try {

        const sectionId = decodeURIComponent(

            window.location.hash.slice(1)

        );

        const section = getElement(

            sectionId

        );

        if (section) {

            section.scrollIntoView({

                behavior: "auto",

                block: "start"

            });

        }

    } catch (error) {

        console.warn(

            "Unable to navigate to article section:",

            error

        );

    }

}


/* =========================================================
   32 - ARTICLE NOT FOUND HANDLER
========================================================= */

function showArticleNotFound() {

    showArticleView();

    const header = getElement(

        "article-header"

    );

    const content = getElement(

        "article-content"

    );

    if (header) {

        header.replaceChildren(

            createElement(

                "h1",

                "",

                "404 // Research Log Not Found"

            )

        );

    }

    if (content) {

        showStatus(

            content,

            "[!] The requested research log does not exist or has been removed.",

            "blog-error"

        );

        content.setAttribute(

            "aria-busy",

            "false"

        );

    }

    document.title =

        `Research Log Not Found | ${CONFIG.siteName}`;

}


/* =========================================================
   33 - INDIVIDUAL ARTICLE LOADER

   EXAMPLE:
       /blog/?article=puppet
========================================================= */

async function openArticle(articleId) {


    /* FIND REQUESTED ARTICLE */

    const article = STATE.articles.find(

        (entry) => entry.id === articleId

    );


    /* HANDLE INVALID ARTICLE ID */

    if (!article) {

        showArticleNotFound();

        return;

    }


    /* UPDATE APPLICATION STATE */

    STATE.currentArticle = article;


    /* DISPLAY ARTICLE READER */

    showArticleView();


    /* RENDER ARTICLE HEADER */

    renderArticleHeader(article);


    /* UPDATE BROWSER TITLE */

    document.title =

        `${article.title} | ${CONFIG.siteName}`;


    /* FIND ARTICLE CONTENT CONTAINER */

    const container = getElement(

        "article-content"

    );

    if (!container) {

        return;

    }


    /* DISPLAY LOADING STATE */

    container.setAttribute(

        "aria-busy",

        "true"

    );

    showStatus(

        container,

        "[*] Loading research log...",

        "blog-loading"

    );


    try {


        /* FETCH MARKDOWN ARTICLE */

        const response = await fetch(

            article.file,

            {

                cache: "no-cache",

                redirect: "error"

            }

        );

        if (!response.ok) {

            throw new Error(

                `Article returned HTTP ${response.status}`

            );

        }


        /* READ MARKDOWN CONTENT */

        const markdown = await response.text();

        if (!markdown.trim()) {

            throw new Error(

                "Research article is empty."

            );

        }


        /* RENDER SANITIZED MARKDOWN */

        renderMarkdown(

            markdown,

            container

        );


        /* ENHANCE ARTICLE CONTENT */

        enhanceArticleContent(container);


        /* NAVIGATE TO REQUESTED SECTION */

        scrollToArticleSection();


        /* REPORT SUCCESS */

        console.log(

            `%c[+] Research log loaded: ${article.id}`,

            "color: #00ff88; font-weight: bold;"

        );

    } catch (error) {

        console.error(

            "[!] Research log failed to load:",

            error

        );

        showStatus(

            container,

            "[!] Unable to load this research log. Please refresh the page and try again.",

            "blog-error"

        );

    } finally {

        container.setAttribute(

            "aria-busy",

            "false"

        );

    }

}


/* =========================================================
   34 - DYNAMIC FOOTER COPYRIGHT YEAR
========================================================= */

function initializeFooterYear() {

    const paragraphs = document.querySelectorAll(

        ".blog-footer p"

    );

    const currentYear = new Date().getFullYear();

    paragraphs.forEach((paragraph) => {

        if (/©\s*\d{4}/.test(paragraph.textContent)) {

            paragraph.textContent =

                paragraph.textContent.replace(

                    /©\s*\d{4}/,

                    `© ${currentYear}`

                );

        }

    });

}


/* =========================================================
   35 - RESEARCH ARCHIVE INITIALIZATION
========================================================= */

async function initializeBlog() {


    /* INITIALIZE FOOTER */

    initializeFooterYear();


    /* INITIALIZE IMAGE LIGHTBOX */

    initializeLightbox();


    /* FIND ARTICLE GRID */

    const container = getElement(

        "article-list"

    );


    try {


        /* LOAD ARTICLE REGISTRY */

        await loadArticleRegistry();


        /* UPDATE ARTICLE COUNTER */

        updateArticleCounter();


        /* READ REQUESTED ARTICLE FROM URL */

        const parameters = new URLSearchParams(

            window.location.search

        );

        const articleId = parameters.get(

            "article"

        );


        /* LOAD INDIVIDUAL ARTICLE */

        if (articleId !== null) {

            await openArticle(articleId);

            return;

        }


        /* DISPLAY RESEARCH ARCHIVE */

        showArchiveView();


        /* INITIALIZE SEARCH */

        initializeSearch();


        /* GENERATE CATEGORY FILTERS */

        renderCategoryFilters();


        /* RENDER ARTICLE CARDS */

        renderArticles();


        /* REPORT SUCCESS */

        console.log(

            `%c[+] Research archive initialized: ${STATE.articles.length} article(s)`,

            "color: #00ff88; font-weight: bold;"

        );

    } catch (error) {


        /* HANDLE INITIALIZATION ERRORS */

        console.error(

            "[!] Research archive initialization failed:",

            error

        );

        showArchiveView();

        showStatus(

            container,

            "[!] Research archive temporarily unavailable. Please try again later.",

            "blog-error"

        );


        /* UPDATE RESULT COUNTER */

        const resultCounter = getElement(

            "result-count"

        );

        if (resultCounter) {

            resultCounter.textContent =

                "[!] Archive initialization failed.";

        }


        /* UPDATE ARTICLE COUNTER */

        const articleCounter = getElement(

            "article-count"

        );

        if (articleCounter) {

            articleCounter.textContent = "--";

        }

    } finally {

        if (container) {

            container.setAttribute(

                "aria-busy",

                "false"

            );

        }

    }

}


/* =========================================================
   36 - APPLICATION ENTRY POINT
========================================================= */

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializeBlog,

        { once: true }

    );

} else {

    initializeBlog();

}


/* =========================================================
   END OF RESEARCH ARCHIVE JAVASCRIPT

   STAY CURIOUS.
   KEEP LEARNING.
   NEVER STOP EXPLORING.
========================================================= */
