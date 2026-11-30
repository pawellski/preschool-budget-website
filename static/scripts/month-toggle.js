function setMonthOpen(month, open) {
    const button = month.querySelector(".month-header");
    const content = month.querySelector(".month-content");

    month.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
    // Collapsed content stays out of the tab order and the accessibility tree.
    content.inert = !open;
}

function initMonthToggle() {
    document.querySelectorAll(".month:not(.is-static)").forEach(month => {
        setMonthOpen(month, month.classList.contains("open"));

        month.querySelector(".month-header").addEventListener("click", () => {
            setMonthOpen(month, !month.classList.contains("open"));
        });
    });
}
