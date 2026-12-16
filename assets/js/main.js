
/* =========================================================
   SHAMMAS QAZI - SECURITY PORTFOLIO
   MAIN JAVASCRIPT
========================================================= */

"use strict";


/* =========================================================
   01 - GLOBAL CONFIGURATION
========================================================= */

const CONFIG = {
    typingSpeed: 30,
    lineDelay: 280,
    vaultTypingSpeed: 24,
    vaultLineDelay: 320,
    mobileBreakpoint: 768,
    revealThreshold: 0.08
};


/* =========================================================
   02 - ACCESSIBILITY SETTINGS
========================================================= */

const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
);


/* =========================================================
   03 - HERO TERMINAL CONTENT
========================================================= */

const heroTerminalLines = [

    "$ whoami",

    "Shammas Qazi",

    "Security Engineer | Offensive Security | Automation | Research",

    "",

    "$ cat mission.txt",

    "Building secure systems.",

    "Breaking insecure ones.",

    "Automating security workflows.",

    "Documenting the journey.",

    "",

    "$ echo $MINDSET",

    "Stay Curious. Keep Learning. Never Stop Exploring."

];


/* =========================================================
   04 - UTILITY FUNCTIONS
========================================================= */

function sleep(milliseconds) {

    return new Promise((resolve) => {
        setTimeout(resolve, milliseconds);
    });

}


/* CREATE TERMINAL LINE */

function createTerminalLine(container, text) {

    const line = document.createElement("div");

    line.classList.add("terminal-line");

    if (text.startsWith("$")) {
        line.classList.add("terminal-command");
    }

    container.appendChild(line);

    return line;

}


/* =========================================================
   05 - TERMINAL TYPING ENGINE
========================================================= */

async function typeTerminalLine(
    container,
    text,
    speed = CONFIG.typingSpeed
) {

    const line = createTerminalLine(container, text);


    /* EMPTY TERMINAL LINE */

    if (text === "") {

        line.textContent = "\u00A0";

        return;

    }


    /* REDUCED MOTION MODE */

    if (prefersReducedMotion.matches) {

        line.textContent = text;

        return;

    }


    /* CHARACTER-BY-CHARACTER TYPING */

    for (const character of text) {

        line.textContent += character;

        await sleep(speed);

    }

}


/* =========================================================
   06 - TERMINAL CURSOR
========================================================= */

function appendTerminalCursor(container) {

    const existingCursor = container.querySelector(
        ".terminal-cursor"
    );

    if (existingCursor) {
        existingCursor.remove();
    }

    const cursor = document.createElement("span");

    cursor.classList.add("terminal-cursor");

    cursor.textContent = "█";

    cursor.setAttribute("aria-hidden", "true");

    container.appendChild(cursor);

}


/* =========================================================
   07 - HERO TERMINAL INITIALIZATION
========================================================= */

async function initializeHeroTerminal() {

    const terminal = document.querySelector(
        ".terminal-flow"
    );


    /* SAFETY CHECK */

    if (!terminal) {
        return;
    }


    /* CLEAR EXISTING TERMINAL CONTENT */

    terminal.replaceChildren();


    /* DISPLAY TERMINAL INTRODUCTION */

    for (const line of heroTerminalLines) {

        await typeTerminalLine(
            terminal,
            line,
            CONFIG.typingSpeed
        );

        if (!prefersReducedMotion.matches) {
            await sleep(CONFIG.lineDelay);
        }

    }


    /* ADD BLINKING CURSOR */

    appendTerminalCursor(terminal);

}


/* =========================================================
   08 - MOBILE NAVIGATION
========================================================= */

function initializeMobileNavigation() {

    const menuToggle = document.getElementById(
        "menu-toggle"
    );

    const navLinks = document.getElementById(
        "nav-links"
    );


    /* SAFETY CHECK */

    if (!menuToggle || !navLinks) {
        return;
    }


    /* OPEN MOBILE MENU */

    function openMenu() {

        navLinks.classList.add("active");

        menuToggle.setAttribute(
            "aria-expanded",
            "true"
        );

        menuToggle.textContent = "✕";

    }


    /* CLOSE MOBILE MENU */

    function closeMenu() {

        navLinks.classList.remove("active");

        menuToggle.setAttribute(
            "aria-expanded",
            "false"
        );

        menuToggle.textContent = "☰";

    }


    /* TOGGLE MOBILE MENU */

    menuToggle.addEventListener("click", () => {

        const isOpen = navLinks.classList.contains(
            "active"
        );

        if (isOpen) {

            closeMenu();

        } else {

            openMenu();

        }

    });


    /* CLOSE MENU AFTER SELECTING A LINK */

    navLinks.querySelectorAll("a").forEach((link) => {

        link.addEventListener("click", closeMenu);

    });


    /* CLOSE MENU WHEN ESCAPE IS PRESSED */

    document.addEventListener("keydown", (event) => {

        if (
            event.key === "Escape" &&
            navLinks.classList.contains("active")
        ) {

            closeMenu();

            menuToggle.focus();

        }

    });


    /* CLOSE MENU WHEN CLICKING OUTSIDE */

    document.addEventListener("click", (event) => {

        const clickedInsideMenu = navLinks.contains(
            event.target
        );

        const clickedToggle = menuToggle.contains(
            event.target
        );

        if (!clickedInsideMenu && !clickedToggle) {
            closeMenu();
        }

    });


    /* RESET MENU ON DESKTOP */

    window.addEventListener("resize", () => {

        if (window.innerWidth > CONFIG.mobileBreakpoint) {
            closeMenu();
        }

    });

}


/* =========================================================
   09 - VAULT TERMINAL MESSAGES
========================================================= */

function getVaultMessages(vaultName) {

    return [

        `$ access ${vaultName}`,

        "[*] Establishing secure session...",

        "[*] Verifying archive integrity...",

        "[*] Loading requested directory...",

        "[+] Access granted.",

        "[+] Archive unlocked successfully."

    ];

}


/* =========================================================
   10 - VAULT TERMINAL ANIMATION
========================================================= */

async function runVaultTerminal(
    terminal,
    vaultName
) {

    terminal.replaceChildren();

    terminal.hidden = false;


    /* GET TERMINAL OUTPUT */

    const messages = getVaultMessages(vaultName);


    /* DISPLAY EACH TERMINAL MESSAGE */

    for (const message of messages) {

        await typeTerminalLine(
            terminal,
            message,
            CONFIG.vaultTypingSpeed
        );

        if (!prefersReducedMotion.matches) {
            await sleep(CONFIG.vaultLineDelay);
        }

    }


    /* ADD TERMINAL CURSOR */

    appendTerminalCursor(terminal);

}


/* =========================================================
   11 - INTERACTIVE VAULT SYSTEM

   LOCKED SECTIONS:
       01 - PASSIONS
       02 - WRITEUPS
       03 - FUTURE ROADMAP

   ALWAYS VISIBLE:
       ABOUT ME
       PORTFOLIO
       CERTIFICATIONS
       CONTACT

   NOTE:
       Vaults are visual interactions, not real encryption.
========================================================= */

function initializeVaultSystem() {

    const vaultButtons = document.querySelectorAll(

        "#passions .vault-toggle, " +

        "#writeups .vault-toggle, " +

        "#future .vault-toggle"

    );


    vaultButtons.forEach((button) => {


        /* READ VAULT CONFIGURATION */

        const targetId = button.dataset.target;

        const terminalId = button.dataset.terminal;

        const vaultName = button.dataset.name;

        const openLabel = button.dataset.open;

        const closeLabel = button.dataset.close;


        /* FIND ASSOCIATED ELEMENTS */

        const content = document.getElementById(
            targetId
        );

        const terminal = document.getElementById(
            terminalId
        );


        /* SAFETY CHECK */

        if (!content || !terminal) {
            return;
        }


        /* INITIAL LOCKED STATE */

        content.hidden = true;

        terminal.hidden = true;

        content.classList.remove("show");

        button.setAttribute(
            "aria-expanded",
            "false"
        );

        button.textContent = openLabel;


        /* VAULT CLICK HANDLER */

        button.addEventListener("click", async () => {


            /* PREVENT MULTIPLE SIMULTANEOUS EXECUTIONS */

            if (button.disabled) {
                return;
            }


            /* CHECK CURRENT VAULT STATE */

            const isOpen = button.getAttribute(
                "aria-expanded"
            ) === "true";


            /* ==========================================
               LOCK EXISTING VAULT
            ========================================== */

            if (isOpen) {

                content.hidden = true;

                terminal.hidden = true;

                content.classList.remove("show");

                terminal.replaceChildren();

                button.textContent = openLabel;

                button.setAttribute(
                    "aria-expanded",
                    "false"
                );

                return;

            }


            /* ==========================================
               UNLOCK VAULT
            ========================================== */

            button.disabled = true;

            button.textContent = "[ accessing archive... ]";

            button.setAttribute("aria-busy", "true");


            try {


                /* RUN TERMINAL ANIMATION */

                await runVaultTerminal(
                    terminal,
                    vaultName
                );


                /* REVEAL VAULT CONTENT */

                content.hidden = false;

                content.classList.add("show");


                /* UPDATE BUTTON STATE */

                button.textContent = closeLabel;

                button.setAttribute(
                    "aria-expanded",
                    "true"
                );


            } catch (error) {


                /* FALLBACK IF ANIMATION FAILS */

                console.error(
                    "Vault animation failed:",
                    error
                );

                terminal.hidden = true;

                content.hidden = false;

                content.classList.add("show");

                button.textContent = closeLabel;

                button.setAttribute(
                    "aria-expanded",
                    "true"
                );


            } finally {


                /* RESTORE BUTTON INTERACTION */

                button.disabled = false;

                button.removeAttribute("aria-busy");

            }

        });

    });

}


/* =========================================================
   12 - CERTIFICATE VISIBILITY

   CERTIFICATES:
       01 - CPTS
       02 - CWES
       03 - ISO/IEC 27001:2022 Associate
       04 - Mythical
       05 - Puppet

   CERTIFICATES MUST NEVER DEPEND ON SCROLL ANIMATIONS.
========================================================= */

function initializeCertificates() {

    const certificateCards = document.querySelectorAll(
        "#certs .cert-card"
    );


    /* ENSURE ALL CERTIFICATE CARDS REMAIN VISIBLE */

    certificateCards.forEach((card) => {

        card.classList.remove("reveal");

        card.classList.remove("active");

        card.hidden = false;

    });


    /* CERTIFICATE IMAGE VALIDATION */

    const certificateImages = document.querySelectorAll(
        "#certs .cert-card img"
    );

    certificateImages.forEach((image) => {

        function reportImageError() {

            console.error(
                "[!] Certificate image failed to load:",
                image.getAttribute("src")
            );

        }

        image.addEventListener(
            "error",
            reportImageError
        );

        if (image.complete && image.naturalWidth === 0) {

            reportImageError();

        }

    });


    /* REPORT DETECTED CERTIFICATE CARDS */

    console.log(

        `%c[+] Certificate cards detected: ${certificateCards.length}`,

        "color: #00ff88; font-weight: bold;"

    );

    if (certificateCards.length < 5) {

        console.warn(

            "[!] Expected at least 5 certificate cards. " +

            "Check index.html and the deployed version."

        );

    }

}


/* =========================================================
   13 - SCROLL REVEAL ANIMATIONS

   INCLUDED:
       PORTFOLIO CARDS
       TERMINAL WINDOW
       PROFILE CARD

   EXCLUDED:
       ALL CERTIFICATE CARDS
========================================================= */

function initializeScrollReveal() {

    const revealElements = document.querySelectorAll(

        "#portfolio .card, " +

        ".terminal-window, " +

        ".profile-card"

    );


    /* SAFETY CHECK */

    if (revealElements.length === 0) {
        return;
    }


    /* ACCESSIBILITY & BROWSER FALLBACK */

    if (
        prefersReducedMotion.matches ||
        !("IntersectionObserver" in window)
    ) {

        revealElements.forEach((element) => {

            element.classList.remove("reveal");

            element.classList.add("active");

        });

        return;

    }


    /* CREATE INTERSECTION OBSERVER */

    try {

        const observer = new IntersectionObserver(

            (entries, currentObserver) => {

                entries.forEach((entry) => {

                    if (entry.isIntersecting) {

                        entry.target.classList.add("active");

                        currentObserver.unobserve(
                            entry.target
                        );

                    }

                });

            },

            {

                threshold: CONFIG.revealThreshold,

                rootMargin: "0px 0px -20px 0px"

            }

        );


        /* REGISTER PORTFOLIO AND HERO ELEMENTS */

        revealElements.forEach((element) => {

            element.classList.add("reveal");

            observer.observe(element);

        });


    } catch (error) {


        /* FALLBACK IF SCROLL ANIMATION FAILS */

        console.warn(
            "Scroll reveal initialization failed:",
            error
        );

        revealElements.forEach((element) => {

            element.classList.remove("reveal");

            element.classList.add("active");

        });

    }

}


/* =========================================================
   14 - SMOOTH INTERNAL NAVIGATION
========================================================= */

function initializeSmoothScrolling() {

    const internalLinks = document.querySelectorAll(
        'a[href^="#"]'
    );


    internalLinks.forEach((link) => {

        link.addEventListener("click", (event) => {

            const targetId = link.getAttribute("href");


            /* IGNORE EMPTY ANCHORS */

            if (!targetId || targetId === "#") {
                return;
            }


            /* FIND DESTINATION SECTION */

            const target = document.getElementById(
                targetId.slice(1)
            );


            /* SAFETY CHECK */

            if (!target) {
                return;
            }


            /* PREVENT DEFAULT NAVIGATION */

            event.preventDefault();


            /* SCROLL TO SECTION */

            target.scrollIntoView({

                behavior: prefersReducedMotion.matches
                    ? "auto"
                    : "smooth",

                block: "start"

            });


            /* UPDATE URL HASH */

            try {

                window.history.replaceState(
                    null,
                    "",
                    targetId
                );

            } catch (error) {

                console.warn(
                    "Unable to update URL hash:",
                    error
                );

            }

        });

    });

}


/* =========================================================
   15 - DYNAMIC FOOTER YEAR
========================================================= */

function initializeFooterYear() {

    const footerParagraphs = document.querySelectorAll(
        ".footer p"
    );

    const copyright = footerParagraphs[1];


    /* SAFETY CHECK */

    if (!copyright) {
        return;
    }


    /* UPDATE COPYRIGHT YEAR AUTOMATICALLY */

    const currentYear = new Date().getFullYear();

    copyright.textContent = copyright.textContent.replace(

        /©\s*\d{4}/,

        `© ${currentYear}`

    );

}


/* =========================================================
   16 - PORTFOLIO INITIALIZATION
========================================================= */

function initializePortfolio() {


    /* INITIALIZE CERTIFICATES FIRST */

    initializeCertificates();


    /* INITIALIZE MOBILE NAVIGATION */

    initializeMobileNavigation();


    /* INITIALIZE INTERACTIVE VAULTS */

    initializeVaultSystem();


    /* INITIALIZE SCROLL ANIMATIONS */

    initializeScrollReveal();


    /* INITIALIZE SMOOTH NAVIGATION */

    initializeSmoothScrolling();


    /* UPDATE FOOTER YEAR */

    initializeFooterYear();


    /* START HERO TERMINAL */

    initializeHeroTerminal().catch((error) => {

        console.error(
            "Hero terminal initialization failed:",
            error
        );

        const terminal = document.querySelector(
            ".terminal-flow"
        );

        if (terminal) {

            terminal.replaceChildren();

            heroTerminalLines.forEach((text) => {

                const line = createTerminalLine(
                    terminal,
                    text
                );

                line.textContent = text || "\u00A0";

            });

        }

    });


    /* DEVELOPMENT CONSOLE MESSAGES */

    console.log(

        "%c[+] Portfolio initialized successfully.",

        "color: #00ff88; font-weight: bold;"

    );

    console.log(

        "%c[+] Certificate visibility safeguards initialized.",

        "color: #00ff88;"

    );

    console.log(

        "%c[+] All security modules operational.",

        "color: #00ff88;"

    );

}


/* =========================================================
   17 - DOM READY
========================================================= */

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializePortfolio,

        { once: true }

    );

} else {

    initializePortfolio();

}


/* =========================================================
   END OF MAIN JAVASCRIPT

   Stay Curious.
   Keep Learning.
   Never Stop Exploring.
========================================================= */
