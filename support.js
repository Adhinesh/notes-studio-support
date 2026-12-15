(() => {
  // --- FAQ Expand/Collapse All + Search Filter ---
  const faqAccordion = document.getElementById("faq-accordion");
  const toggleAllBtn = document.querySelector('[command="--toggle-all"]');

  const setAllFaqOpen = (expand) => {
    if (!faqAccordion) return;
    for (const details of faqAccordion.querySelectorAll(":scope > details:not([hidden])")) {
      details.open = expand;
    }
  };

  const syncToggleAllButton = () => {
    if (!faqAccordion || !toggleAllBtn) return;
    const visible = [...faqAccordion.querySelectorAll(":scope > details:not([hidden])")];
    const allOpen = visible.length > 0 && visible.every((details) => details.open);
    toggleAllBtn.setAttribute("aria-expanded", String(allOpen));
  };

  if (faqAccordion && toggleAllBtn) {
    if (Object.hasOwn(HTMLButtonElement.prototype, "commandForElement")) {
      document.addEventListener(
        "command",
        (event) => {
          if (event.command !== "--toggle-all" || event.target !== faqAccordion) return;
          const expand = event.source.getAttribute("aria-expanded") !== "true";
          setAllFaqOpen(expand);
        },
        { capture: true }
      );
    } else {
      toggleAllBtn.addEventListener("click", () => {
        const expand = toggleAllBtn.getAttribute("aria-expanded") !== "true";
        setAllFaqOpen(expand);
        syncToggleAllButton();
      });
    }

    document.addEventListener(
      "toggle",
      (event) => {
        if (!event.target.matches("#faq-accordion > details")) return;
        syncToggleAllButton();
      },
      { capture: true }
    );
  }

  const faqFilter = document.getElementById("faq-filter");
  const faqStatus = document.getElementById("faq-filter-status");
  if (faqFilter && faqAccordion && faqStatus) {
    const items = [...faqAccordion.querySelectorAll(":scope > details")];
    faqFilter.addEventListener("input", () => {
      const query = faqFilter.value.trim().toLowerCase();
      let matches = 0;
      for (const item of items) {
        const text = item.textContent.toLowerCase();
        const visible = !query || text.includes(query);
        item.hidden = !visible;
        if (visible) matches += 1;
      }
      faqStatus.textContent = query
        ? `${matches} ${matches === 1 ? "topic" : "topics"} shown`
        : `${items.length} topics`;
      syncToggleAllButton();
    });
  }
})();
