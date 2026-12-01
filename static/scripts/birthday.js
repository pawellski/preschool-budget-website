// Birthday guide page (/birthday/): decrypts /static/data/birthday/guide.enc and renders it.
// Edit static/data/birthday/guide.json, then run: tools/encrypt-year.sh birthday

const GUIDE_FILE = "/static/data/birthday/guide.enc";

const DOWN_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 6 8 10.5 12.5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CHECK_ICON = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="9" fill="currentColor"/><path d="M5.8 10.4 8.8 13.3 14.3 7.2" fill="none" stroke="var(--surface)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CROSS_ICON = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="9" fill="currentColor"/><path d="M6.8 6.8 13.2 13.2M13.2 6.8 6.8 13.2" fill="none" stroke="var(--surface)" stroke-width="2" stroke-linecap="round"/></svg>';

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

// The emoji is decoration: hidden from screen readers so it doesn't join the section name.
function section(id, title, emoji) {
    const node = el("section", "guide-section");
    node.id = id;
    const heading = el("h2", null, title);
    if (emoji) {
        const mark = el("span", "heading-emoji", ` ${emoji}`);
        mark.setAttribute("aria-hidden", "true");
        heading.appendChild(mark);
    }
    heading.id = `${id}-title`;
    node.setAttribute("aria-labelledby", heading.id);
    node.appendChild(heading);
    return node;
}

// A text field is normally a string; an older data format used { lead, text }.
// Accept both so the page never prints "[object Object]".
function plainText(value) {
    if (typeof value === "string") return value;
    if (value && typeof value === "object") return [value.lead, value.text].filter(Boolean).join(" ");
    return "";
}

function bulletList(items, className) {
    const list = el("ul", className);
    items.forEach(text => list.appendChild(el("li", null, text)));
    return list;
}

// ---------- survey chart ----------

function tallySurvey(responses) {
    const tally = new Map();
    const count = (name, key) => {
        if (!tally.has(name)) tally.set(name, { name, recommended: 0, excluded: 0 });
        tally.get(name)[key]++;
    };
    responses.forEach(response => {
        (response.recommended || []).forEach(name => count(name, "recommended"));
        (response.excluded || []).forEach(name => count(name, "excluded"));
    });
    // Most recommended first, most excluded last.
    return [...tally.values()].sort((a, b) =>
        (b.recommended - b.excluded) - (a.recommended - a.excluded) || a.name.localeCompare(b.name, "pl"));
}

function answersWord(n) {
    return n === 1 ? "odpowiedź" : "odpowiedzi";
}

function createSurveyChart(responses) {
    const rows = tallySurvey(responses);
    const total = responses.length;
    const maxExcluded = Math.max(1, ...rows.map(row => row.excluded));
    const maxRecommended = Math.max(1, ...rows.map(row => row.recommended));

    const figure = el("figure", "survey");
    const caption = el("figcaption", "survey-title", "Jakie upominki rodzice rekomendują, a jakich nie?");
    figure.appendChild(caption);
    figure.appendChild(el("p", "survey-meta", `${total} ${answersWord(total)} · można było wskazać kilka rodzajów`));

    const chart = el("div", "survey-chart");
    // One shared scale: the two bar tracks are proportional to their maxima and
    // the value labels sit in fixed gutters outside them (see .survey-row in CSS).
    chart.style.setProperty("--survey-cols", `1.9rem ${maxExcluded}fr ${maxRecommended}fr 1.9rem`);

    const legend = el("div", "survey-row survey-legend");
    legend.setAttribute("aria-hidden", "true");
    const legendExcluded = el("span", "survey-key is-excluded");
    legendExcluded.append(el("span", "survey-swatch"), "Niezalecane");
    const legendRecommended = el("span", "survey-key is-recommended");
    legendRecommended.append(el("span", "survey-swatch"), "Polecane");
    legend.append(el("span", "survey-name"), legendExcluded, legendRecommended);
    chart.appendChild(legend);

    const tooltip = el("div", "survey-tooltip");
    tooltip.setAttribute("aria-hidden", "true"); // rows already carry the same text as aria-label
    tooltip.hidden = true;

    const list = el("ul", "survey-rows");
    rows.forEach(row => {
        const item = el("li", "survey-row");
        item.tabIndex = 0;
        const summary = `${row.name}: poleca ${row.recommended} z ${total}, nie zaleca ${row.excluded} z ${total}`;
        item.setAttribute("aria-label", summary);

        const excludedCell = el("span", "survey-cell is-excluded");
        if (row.excluded > 0) {
            excludedCell.append(el("span", "survey-value", String(row.excluded)));
            const bar = el("span", "survey-bar");
            bar.style.setProperty("--share", row.excluded / maxExcluded);
            excludedCell.appendChild(bar);
        }

        const recommendedCell = el("span", "survey-cell is-recommended");
        if (row.recommended > 0) {
            const bar = el("span", "survey-bar");
            bar.style.setProperty("--share", row.recommended / maxRecommended);
            recommendedCell.append(bar, el("span", "survey-value", String(row.recommended)));
        }

        item.append(el("span", "survey-name", row.name), excludedCell, recommendedCell);

        const show = () => {
            tooltip.replaceChildren(
                el("strong", null, row.name),
                el("span", null, `poleca ${row.recommended} z ${total} (${Math.round(row.recommended / total * 100)}%)`),
                el("span", null, `nie zaleca ${row.excluded} z ${total} (${Math.round(row.excluded / total * 100)}%)`)
            );
            tooltip.hidden = false;
            tooltip.style.top = `${item.offsetTop + item.offsetHeight + 4}px`;
        };
        const hide = () => { tooltip.hidden = true; };
        // Hover is for mice only: on touch it would flash while scrolling and stay pinned after a tap.
        item.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") show(); });
        item.addEventListener("pointerleave", hide);
        // Keyboard focus only: a tap also focuses the row and would pin the tooltip.
        item.addEventListener("focus", () => { if (item.matches(":focus-visible")) show(); });
        item.addEventListener("blur", hide);

        list.appendChild(item);
    });
    chart.append(list, tooltip);
    figure.appendChild(chart);

    // Table view: the same numbers without the chart.
    const details = el("details", "survey-table");
    details.appendChild(el("summary", null, "Pokaż wyniki jako tabelę"));
    const table = el("table");
    const head = el("tr");
    ["Rodzaj upominku", "Polecane", "Niepolecane"].forEach(text => {
        const th = el("th", null, text);
        th.scope = "col";
        head.appendChild(th);
    });
    const thead = el("thead");
    thead.appendChild(head);
    const tbody = el("tbody");
    rows.forEach(row => {
        const tr = el("tr");
        const name = el("th", null, row.name);
        name.scope = "row";
        tr.append(name, el("td", null, String(row.recommended)), el("td", null, String(row.excluded)));
        tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    details.appendChild(table);
    figure.appendChild(details);

    return figure;
}

// ---------- page ----------

function renderLead(guide) {
    const lead = document.querySelector(".guide-lead");
    lead.replaceChildren();
    lead.appendChild(el("p", "guide-intro", guide.intro));

    const forms = el("nav", "guide-forms");
    forms.setAttribute("aria-label", "Formy świętowania");
    forms.appendChild(el("p", "guide-forms-text", guide.forms));
    const list = el("ul");
    [["#treats", "Poczęstunek"], ["#gifts", "Upominki"], ["#memories", "Zdjęcia i albumy"]].forEach(([href, text]) => {
        const item = el("li");
        const link = el("a", null, text);
        link.href = href;
        link.insertAdjacentHTML("beforeend", DOWN_ICON);
        item.appendChild(link);
        list.appendChild(item);
    });
    forms.appendChild(list);
    lead.appendChild(forms);
    lead.hidden = false;
}

function renderGuide(guide) {
    renderLead(guide);
    const main = document.querySelector(".guide");
    main.replaceChildren();

    const organisation = section("organisation", "Organizacja urodzin", "📅");
    guide.organisation.forEach(text => organisation.appendChild(el("p", null, text)));

    const decorations = section("decorations", "Dekoracje urodzinowe", "🎈");
    decorations.appendChild(el("p", null, plainText(guide.decorations)));

    const treats = section("treats", "Poczęstunek", "🍉");
    const rules = el("div", "treat-rules");
    [["is-allowed", "Dozwolone", CHECK_ICON, guide.treats.allowed], ["is-not-allowed", "Niedozwolone", CROSS_ICON, guide.treats.notAllowed]].forEach(([cls, title, icon, items]) => {
        const block = el("div", `treat-block ${cls}`);
        const heading = el("h3");
        heading.insertAdjacentHTML("beforeend", icon);
        heading.append(title);
        block.append(heading, bulletList(items));
        rules.appendChild(block);
    });
    if (guide.treats.intro) treats.appendChild(el("p", null, guide.treats.intro));
    treats.append(rules, el("p", "guide-note", guide.treats.note));

    const gifts = section("gifts", "Upominki dla dzieci", "🎁");
    gifts.appendChild(el("p", null, guide.gifts.text));
    const group = guide.gifts.group;
    const groupLine = el("p", "guide-group");
    groupLine.append(
        "Aktualny skład grupy: ",
        el("strong", null, `${group.girls + group.boys} dzieci`),
        ` (${group.girls} dziewczynek i ${group.boys} chłopców).`
    );
    gifts.appendChild(groupLine);
    gifts.appendChild(el("p", null, guide.gifts.surveyText));
    if (guide.gifts.survey && guide.gifts.survey.length) {
        gifts.appendChild(createSurveyChart(guide.gifts.survey));
    }

    const memories = section("memories", "Urodzinowe wspomnienia – zdjęcia i albumy", "📸");
    memories.appendChild(el("p", null, guide.memories));

    main.append(organisation, decorations, treats, gifts, memories);
}

// Sections are rendered after the page loads, so a link like /birthday/#gifts
// needs a manual scroll once they exist.
function scrollToHashSection() {
    const id = window.location.hash.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (target) target.scrollIntoView({ behavior: "instant" });
}

function setStatus(message, { error = false, action = null } = {}) {
    const status = document.querySelector(".load-status");
    status.replaceChildren();
    status.hidden = message === null;
    status.classList.toggle("is-error", error);
    if (message === null) return;

    status.appendChild(el("p", "load-message", message));
    if (action) {
        const button = el("button", "load-action", action.label);
        button.type = "button";
        button.addEventListener("click", action.onClick);
        status.appendChild(button);
    }
}

function goToLogin() {
    sessionStorage.removeItem("pass");
    window.location.replace("/");
}

async function loadGuide() {
    const password = sessionStorage.getItem("pass");
    if (!password) {
        window.location.replace("/");
        return;
    }

    setStatus("Wczytywanie poradnika…");
    try {
        renderGuide(await loadAndDecryptFile(GUIDE_FILE, password));
        setStatus(null);
        scrollToHashSection();
    } catch (ex) {
        console.error("Cannot load birthday guide:", ex);
        const retry = { label: "Spróbuj ponownie", onClick: loadGuide };
        if (!(ex instanceof DataLoadError) || ex.kind === "network") {
            setStatus("Nie udało się pobrać poradnika. Sprawdź połączenie z internetem i spróbuj ponownie.", { error: true, action: retry });
        } else if (ex.kind === "missing") {
            setStatus("Poradnik nie został jeszcze opublikowany.");
        } else {
            setStatus("Nie udało się odczytać poradnika tym hasłem. Zaloguj się ponownie.", { error: true, action: { label: "Zaloguj ponownie", onClick: goToLogin } });
        }
    }
}

window.addEventListener("DOMContentLoaded", loadGuide);
