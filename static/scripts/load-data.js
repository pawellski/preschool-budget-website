const KEY_LEN = 32;
const IV_LEN = 16;
const ITERATIONS = 10000;

async function deriveKeyAndInitializationVector(password, salt, keyLen = KEY_LEN, ivLen = IV_LEN, iterations = ITERATIONS) {
  const encoder = new TextEncoder();

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256"
    },
    keyMaterial,
    (keyLen + ivLen) * 8
  );

  const derived = new Uint8Array(derivedBits);

  return {
    key: derived.slice(0, keyLen),
    iv: derived.slice(keyLen, keyLen + ivLen)
  };
}

async function decrypt(encBase64, password) {
    const encBytes = Uint8Array.from(atob(encBase64), c => c.charCodeAt(0));

    const header = encBytes.slice(0, 8);
    const salt = encBytes.slice(8, 16);
    const data = encBytes.slice(16);

    const headerStr = new TextDecoder().decode(header);
    if (headerStr !== "Salted__") {
        throw new Error("Inproper cryptogram format.");
    }

    const { key, iv } = await deriveKeyAndInitializationVector(password, salt);

    const cryptoKey = await crypto.subtle.importKey(
        "raw",
        key,
        "AES-CBC",
        false,
        ["decrypt"]
    );

    const decrypted = await crypto.subtle.decrypt(
        { name: "AES-CBC", iv: iv },
        cryptoKey,
        data
    );

    return new TextDecoder().decode(decrypted);
}

// Each school-year page sets <html data-year="2025-26">; its data lives in /static/data/<year>/.
const SCHOOL_YEAR = document.documentElement.dataset.year || "";
const DATA_DIR = `/static/data/${SCHOOL_YEAR}/`;

class DataLoadError extends Error {
    constructor(kind, filePath, cause) {
        super(`${kind}: ${filePath}`);
        this.kind = kind; // "network" | "missing" | "decrypt"
        this.filePath = filePath;
        this.cause = cause;
    }
}

async function fetchEncrypted(filePath) {
    let response;
    try {
        response = await fetch(filePath, { cache: "no-cache" });
    } catch (ex) {
        throw new DataLoadError("network", filePath, ex);
    }
    if (!response.ok) {
        throw new DataLoadError("missing", filePath);
    }
    return response.text();
}

async function loadAndDecryptFile(filePath, password) {
    const encBase64Json = await fetchEncrypted(filePath);
    try {
        const decryptedText = await decrypt(encBase64Json.trim(), password);
        return JSON.parse(decryptedText);
    } catch (ex) {
        throw new DataLoadError("decrypt", filePath, ex);
    }
}

// ---------- formatting ----------

const NBSP = " ";

function formatPrice(value) {
    const number = Number(value);
    const sign = number < 0 ? "−" : "";
    const [intPart, decPart] = Math.abs(number).toFixed(2).split(".");
    const intGrouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
    return `${sign}${intGrouped},${decPart}${NBSP}zł`;
}

function parseIsoDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
    if (!match) return null;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(date.getTime()) ? null : date;
}

function formatLongDate(date) {
    return new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

// health 1 = green, 0.5 = amber, 0 = red. Interpolated in OKLCH between
// three stops so the middle reads as amber instead of muddy brown.
const BUDGET_COLOR_STOPS = [
    { at: 0.0, l: 0.55, c: 0.19, h: 28 },  // red
    { at: 0.5, l: 0.70, c: 0.16, h: 72 },  // amber
    { at: 1.0, l: 0.56, c: 0.15, h: 145 }  // green
];

function budgetColor(health) {
    const stops = BUDGET_COLOR_STOPS;
    const upperIndex = Math.max(1, stops.findIndex(stop => stop.at >= health));
    const a = stops[upperIndex - 1];
    const b = stops[upperIndex];
    const t = (health - a.at) / (b.at - a.at);
    const mix = key => a[key] + (b[key] - a[key]) * t;
    return `oklch(${mix("l").toFixed(3)} ${mix("c").toFixed(3)} ${mix("h").toFixed(1)})`;
}

// "2025_09.enc" -> { year: 2025, month: 9 }
function parsePeriod(fileName) {
    const match = /(\d{4})_(\d{2})/.exec(fileName);
    return match ? { year: Number(match[1]), month: Number(match[2]) } : null;
}

function comparePeriodToToday(period) {
    if (!period) return 0;
    const now = new Date();
    const current = now.getFullYear() * 12 + now.getMonth() + 1;
    return period.year * 12 + period.month - current;
}

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

const CHEVRON_SVG = '<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// ---------- rendering ----------

function createItemsTable(event) {
    const table = el("table", "items");
    table.setAttribute("aria-label", event.name);
    table.innerHTML = `
        <colgroup>
            <col class="col-product">
            <col class="col-qty">
            <col class="col-amount">
        </colgroup>
        <thead>
            <tr>
                <th scope="col" class="product">Produkt</th>
                <th scope="col" class="qty" aria-label="Liczba sztuk"><span class="qty-full">Liczba sztuk</span><span class="qty-short">Szt.</span></th>
                <th scope="col" class="amount">Kwota</th>
            </tr>
        </thead>
    `;

    const tbody = el("tbody");
    event.items.forEach(item => {
        const tr = el("tr");
        const quantity = String(item.numberOfItems).trim();
        tr.append(
            el("td", "product", item.product),
            el("td", "qty", quantity === "-" ? "–" : quantity),
            el("td", "amount", formatPrice(item.price))
        );
        tbody.appendChild(tr);
    });
    table.appendChild(tbody);

    const tfoot = el("tfoot");
    const sum = el("tr", "sum-row");
    const sumLabel = el("th", "product", "Suma wydatków");
    sumLabel.scope = "row";
    sumLabel.colSpan = 2;
    sum.append(sumLabel, el("td", "amount", formatPrice(event.totalPrice)));
    tfoot.appendChild(sum);
    table.appendChild(tfoot);

    return table;
}

function hasSpending(data) {
    return data.events.length > 0 && Number(data.totalPrice) !== 0;
}

// A month without spending has nothing to expand: render a plain row.
function createStaticMonthRow(labelText, statusText) {
    const row = el("section", "month is-empty is-static");
    const heading = el("h2", "month-heading");
    const line = el("div", "month-header");
    line.append(el("span", "month-name", labelText), el("span", "month-sum is-muted", statusText));
    heading.appendChild(line);
    row.appendChild(heading);
    return row;
}

function monthLabel(entry) {
    return entry.period ? `${entry.data.month} ${entry.period.year}` : entry.data.month;
}

function createMonthTile(entry, index) {
    const { data, period } = entry;
    const label = monthLabel(entry);

    if (!hasSpending(data)) {
        // Data is updated rarely, so an empty month (past or future) just says so.
        return createStaticMonthRow(label, "brak wydatków");
    }

    const contentId = `month-content-${index}`;
    const monthDiv = el("section", "month");
    if (comparePeriodToToday(period) === 0) monthDiv.classList.add("open");

    const heading = el("h2", "month-heading");
    const button = el("button", "month-header");
    button.type = "button";
    button.setAttribute("aria-controls", contentId);
    button.setAttribute("aria-expanded", "false");
    button.append(el("span", "month-name", label), el("span", "month-sum", formatPrice(data.totalPrice)));
    button.insertAdjacentHTML("beforeend", CHEVRON_SVG);
    heading.appendChild(button);
    monthDiv.appendChild(heading);

    const content = el("div", "month-content");
    content.id = contentId;
    const inner = el("div", "month-inner");

    data.events.forEach(event => {
        const eventDiv = el("div", "event");
        eventDiv.appendChild(el("h3", "event-title", event.name));
        eventDiv.appendChild(createItemsTable(event));
        inner.appendChild(eventDiv);
    });

    // With a single event its "Suma wydatków" already is the month total.
    if (data.events.length > 1) {
        const totalDiv = el("p", "month-total");
        totalDiv.append(el("span", null, "Razem"), el("span", "amount", formatPrice(data.totalPrice)));
        inner.appendChild(totalDiv);
    } else {
        inner.lastChild.classList.add("is-last");
    }

    content.appendChild(inner);
    monthDiv.appendChild(content);
    return monthDiv;
}

// Share of the school year that has passed, from the month files' periods:
// 0 before the first month starts, 1 after the last month ends.
function elapsedYearShare(entries) {
    const periods = entries.map(entry => entry.period);
    if (periods.length === 0 || periods.some(p => !p)) return null;

    const now = new Date();
    const index = periods.findIndex(p => p.year === now.getFullYear() && p.month === now.getMonth() + 1);
    if (index >= 0) {
        const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        return (index + now.getDate() / daysInMonth) / periods.length;
    }
    return comparePeriodToToday(periods[0]) > 0 ? 0 : 1;
}

// Bar colour follows spending pace: green while spending keeps up with the
// passing year, amber then red as it runs ahead (or the money runs out).
function paceHealth(spentShare, elapsedShare, remainingShare) {
    if (remainingShare <= 0) return 0;
    const ahead = spentShare - elapsedShare;
    if (ahead <= 0) return 1;
    return Math.max(0, 1 - ahead / 0.3);
}

function renderSummary(initialBudget, expenses, updatedAt, elapsedShare) {
    const summary = document.querySelector(".summary");
    summary.replaceChildren();

    const available = initialBudget - expenses;
    const remainingShare = initialBudget > 0 ? Math.min(Math.max(available / initialBudget, 0), 1) : 0;
    const spentShare = initialBudget > 0 ? expenses / initialBudget : 1;
    const remainingPercent = Math.round(remainingShare * 100);

    const label = el("p", "summary-label", "Dostępny budżet");
    label.id = "summary-label";

    const amount = el("p", "summary-amount", formatPrice(available));
    if (available < 0) amount.classList.add("is-negative");

    const bar = el("div", "summary-bar");
    bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", `Zostało ${remainingPercent}% początkowego budżetu`);
    const fill = el("span", "summary-bar-fill");
    fill.style.width = `${remainingShare * 100}%`;
    fill.style.background = budgetColor(paceHealth(spentShare, elapsedShare ?? 1, remainingShare));
    bar.appendChild(fill);

    const detail = el("p", "summary-detail");
    detail.append(
        "Wydano ",
        el("strong", null, formatPrice(expenses)),
        " z początkowego budżetu ",
        el("strong", null, formatPrice(initialBudget))
    );

    summary.append(label, amount, bar, detail);

    const date = parseIsoDate(updatedAt);
    if (date) summary.appendChild(el("p", "summary-date", `Dane na dzień ${formatLongDate(date)}`));

    summary.hidden = false;
}

// ---------- status ----------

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

function describeFile(filePath) {
    const period = parsePeriod(filePath);
    if (!period) return null;
    const date = new Date(period.year, period.month - 1, 1);
    return new Intl.DateTimeFormat("pl-PL", { month: "long", year: "numeric" }).format(date);
}

function showLoadError(error, isRoot) {
    const retry = { label: "Spróbuj ponownie", onClick: loadAllData };

    if (!(error instanceof DataLoadError) || error.kind === "network") {
        setStatus("Nie udało się pobrać danych. Sprawdź połączenie z internetem i spróbuj ponownie.", { error: true, action: retry });
        return;
    }

    if (error.kind === "missing" && isRoot) {
        const label = typeof yearLabel === "function" ? yearLabel(SCHOOL_YEAR) : SCHOOL_YEAR;
        const index = typeof SCHOOL_YEARS !== "undefined" ? SCHOOL_YEARS.findIndex(y => y.slug === SCHOOL_YEAR) : -1;
        const previous = index >= 0 ? SCHOOL_YEARS[index + 1] : undefined;
        const action = previous
            ? { label: `Zobacz rok ${previous.label}`, onClick: () => window.location.assign(yearPageUrl(previous.slug)) }
            : null;
        setStatus(`Dane za rok szkolny ${label} nie zostały jeszcze opublikowane.`, { action });
        return;
    }

    if (error.kind === "missing") {
        setStatus("Na serwerze brakuje części danych. Spróbuj ponownie za chwilę. Jeśli problem się powtarza, daj znać osobie prowadzącej budżet grupy.", { error: true, action: retry });
        return;
    }

    if (isRoot) {
        setStatus("Nie udało się odczytać danych tym hasłem. Zaloguj się ponownie.", { error: true, action: { label: "Zaloguj ponownie", onClick: goToLogin } });
        return;
    }

    const period = describeFile(error.filePath);
    const which = period ? ` za ${period}` : "";
    setStatus(`Nie udało się odczytać danych${which}. Daj znać osobie prowadzącej budżet grupy.`, { error: true, action: retry });
}

// ---------- main ----------

let loading = false;

async function loadAllData() {
    if (loading) return;

    const password = sessionStorage.getItem("pass");
    if (!password) {
        window.location.replace("/");
        return;
    }

    loading = true;
    setStatus("Wczytywanie danych…");

    let rootData;
    try {
        rootData = await loadAndDecryptFile(`${DATA_DIR}root_data.enc`, password);
    } catch (ex) {
        console.error("Cannot load root data:", ex);
        showLoadError(ex, true);
        loading = false;
        return;
    }

    let entries;
    try {
        entries = await Promise.all(rootData.files.map(async file => ({
            file,
            period: parsePeriod(file),
            data: await loadAndDecryptFile(`${DATA_DIR}${file}`, password)
        })));
    } catch (ex) {
        console.error("Cannot load month data:", ex);
        showLoadError(ex, false);
        loading = false;
        return;
    }

    const expenses = entries.reduce((sum, entry) => sum + Number(entry.data.totalPrice), 0);
    renderSummary(Number(rootData.initialBudget), expenses, rootData.updatedAt, elapsedYearShare(entries));

    const monthsContainer = document.querySelector(".months");
    monthsContainer.replaceChildren(...entries.map(createMonthTile));
    initMonthToggle();

    setStatus(null);
    loading = false;
}

window.addEventListener("DOMContentLoaded", loadAllData);
