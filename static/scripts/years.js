// School years shown on the site, newest first.
// To add a year: put its entry at the top, create budget/<slug>/index.html
// (copy the previous year's page and change data-year and the titles)
// and add its data folder static/data/<slug>/.
const SCHOOL_YEARS = [
    { slug: "2026-27", label: "2026/2027" },
    { slug: "2025-26", label: "2025/2026" }
];

function yearPageUrl(slug) {
    return `/budget/${slug}/`;
}

function yearLabel(slug) {
    const year = SCHOOL_YEARS.find(y => y.slug === slug);
    return year ? year.label : slug;
}

function newestYearPageUrl() {
    return yearPageUrl(SCHOOL_YEARS[0].slug);
}

// Other pages behind the same login, shown in the burger menu under the years.
const INFO_PAGES = [
    { url: "/birthday/", label: "Urodziny" }
];
