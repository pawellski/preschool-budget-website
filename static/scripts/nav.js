// Burger menu: school-year pages, info pages and logout.

const BURGER_SVG = '<svg class="burger-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="line line-top" d="M4 7h16"/><path class="line line-mid" d="M4 12h16"/><path class="line line-bottom" d="M4 17h16"/></svg>';
const CHECK_SVG = '<svg class="menu-check" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function logout() {
    sessionStorage.removeItem("pass");
    window.location.replace("/");
}

function buildMenu(currentSlug) {
    const toggle = document.querySelector(".menu-toggle");
    const panel = document.querySelector(".menu-panel");
    if (!toggle || !panel) return;

    toggle.insertAdjacentHTML("beforeend", BURGER_SVG);

    const groupLabel = document.createElement("p");
    groupLabel.className = "menu-label";
    groupLabel.id = "menu-years-label";
    groupLabel.textContent = "Rok szkolny";

    const list = document.createElement("ul");
    list.className = "menu-years";
    list.setAttribute("aria-labelledby", "menu-years-label");

    SCHOOL_YEARS.forEach(year => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.className = "menu-link";
        link.href = yearPageUrl(year.slug);
        link.textContent = year.label;
        if (year.slug === currentSlug) {
            link.setAttribute("aria-current", "page");
            link.insertAdjacentHTML("beforeend", CHECK_SVG);
        }
        item.appendChild(link);
        list.appendChild(item);
    });

    const logoutButton = document.createElement("button");
    logoutButton.type = "button";
    logoutButton.className = "menu-logout";
    logoutButton.textContent = "Wyloguj";
    logoutButton.addEventListener("click", logout);

    const infoLabel = document.createElement("p");
    infoLabel.className = "menu-label";
    infoLabel.id = "menu-info-label";
    infoLabel.textContent = "Dla rodziców";

    const infoList = document.createElement("ul");
    infoList.className = "menu-years";
    infoList.setAttribute("aria-labelledby", "menu-info-label");

    INFO_PAGES.forEach(page => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.className = "menu-link";
        link.href = page.url;
        link.textContent = page.label;
        if (window.location.pathname === page.url) {
            link.setAttribute("aria-current", "page");
            link.insertAdjacentHTML("beforeend", CHECK_SVG);
        }
        item.appendChild(link);
        infoList.appendChild(item);
    });

    panel.append(groupLabel, list, infoLabel, infoList, logoutButton);

    function setOpen(open, { moveFocus = false } = {}) {
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Zamknij menu" : "Otwórz menu");
        panel.hidden = !open;
        if (open && moveFocus) {
            const target = panel.querySelector('[aria-current="page"]') || panel.querySelector("a, button");
            target?.focus();
        }
    }

    // event.detail is 0 when the button was activated from the keyboard:
    // only then move focus into the menu, so mouse users don't get a focus ring.
    toggle.addEventListener("click", event => {
        setOpen(toggle.getAttribute("aria-expanded") !== "true", { moveFocus: event.detail === 0 });
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !panel.hidden) {
            setOpen(false);
            toggle.focus();
        }
    });

    document.addEventListener("click", event => {
        if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) {
            setOpen(false);
        }
    });

    setOpen(false);
}

window.addEventListener("DOMContentLoaded", () => buildMenu(document.documentElement.dataset.year));
