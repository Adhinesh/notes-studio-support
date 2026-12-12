(() => {
  // Optional: set your support email (e.g. "support@yourdomain.com") or form endpoint
  // (e.g. "https://formspree.io/f/your-id") to deliver customer requests directly.
  const SUPPORT_EMAIL = "";
  const SUPPORT_FORM_ENDPOINT = "";

  // Single polite live region for dynamic error and status announcements.
  const announcer = document.createElement("div");
  announcer.setAttribute("aria-live", "polite");
  announcer.classList.add("visually-hidden");
  document.body.append(announcer);

  let announceTimer;
  let announcedField;

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((el) => el.remove());
    copy
      .querySelectorAll('[role="img"][aria-label]')
      .forEach((el) => el.replaceWith(`${el.getAttribute("aria-label")}: `));
    return copy.textContent.replace(/\s+/g, " ").trim();
  };

  // Link the error message in aria-describedby only while the field is invalid.
  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
    else el.removeAttribute("aria-describedby");
  };

  const announceError = (el) => {
    const error = document.getElementById(el.dataset.error);
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : "";
    clearTimeout(announceTimer);
    announcer.textContent = "";
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 500);
  };

  // Fallback tracking for browsers without :user-invalid support.
  const supportsUserInvalid = CSS.supports("selector(:user-invalid)");
  const fallbackDirty = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();

  const isElementUserInvalid = (el) => {
    if (supportsUserInvalid) return el.matches(":user-invalid");
    const state = fallbackDirty.get(el);
    return Boolean(state?.hasInteracted && state?.hasBlurred && !el.validity.valid);
  };

  const syncAria = (el, announce = false) => {
    if (!el.matches?.("input, select, textarea")) return;

    if (!supportsUserInvalid) {
      const state = fallbackDirty.get(el);
      if (state?.hasInteracted && state?.hasBlurred) {
        el.classList.toggle("user-invalid-fallback", !el.validity.valid);
        el.classList.toggle("user-valid-fallback", el.validity.valid);
      }
    }

    const invalid = isElementUserInvalid(el);
    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute("aria-invalid", "true");
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
      el.setAttribute("aria-invalid", "false");
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = "";
      }
    }
  };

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

  // --- Support Form Validation & Submission ---
  const form = document.getElementById("support-form");
  if (!form) return;

  const feedback = document.getElementById("form-feedback");
  const copyBtn = document.getElementById("copy-summary-btn");
  const submitBtn = form.querySelector('button[type="submit"]');

  const controls = form.querySelectorAll("input, select, textarea");
  controls.forEach((el) => el.setAttribute("aria-invalid", "false"));

  form.addEventListener(
    "blur",
    (event) => {
      const el = event.target;
      if (!supportsUserInvalid && el.matches?.("input, select, textarea")) {
        const state = fallbackDirty.get(el) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        fallbackDirty.set(el, state);
      }
      syncAria(el, true);
    },
    true
  );

  form.addEventListener("input", (event) => {
    const el = event.target;
    if (!supportsUserInvalid && el.matches?.("input, select, textarea")) {
      const state = fallbackDirty.get(el) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      fallbackDirty.set(el, state);
    }
    if (el.hasAttribute("aria-invalid")) syncAria(el);
  });

  form.addEventListener(
    "change",
    (event) => {
      const el = event.target;
      if (!supportsUserInvalid && el.matches?.("input, select, textarea")) {
        const state = fallbackDirty.get(el) || { hasInteracted: false, hasBlurred: false };
        state.hasInteracted = true;
        state.hasBlurred = true;
        fallbackDirty.set(el, state);
      }
      syncAria(el, true);
    },
    true
  );

  form.addEventListener(
    "invalid",
    (event) => {
      const el = event.target;
      if (!supportsUserInvalid) {
        fallbackDirty.set(el, { hasInteracted: true, hasBlurred: true });
      }
      announced.add(el);
      syncAria(el);
    },
    true
  );

  form.addEventListener(
    "reset",
    () => {
      setTimeout(() => {
        controls.forEach((el) => {
          fallbackDirty.delete(el);
          el.classList.remove("user-invalid-fallback", "user-valid-fallback");
          syncAria(el);
        });
        if (feedback) feedback.textContent = "";
      });
    },
    true
  );

  const validateAndFocusFirst = () => {
    if (form.checkValidity()) return true;
    for (const el of controls) {
      if (!el.validity.valid) {
        if (!supportsUserInvalid) {
          fallbackDirty.set(el, { hasInteracted: true, hasBlurred: true });
        }
        announced.add(el);
        syncAria(el);
      }
    }
    const firstInvalid = form.querySelector(":invalid");
    firstInvalid?.focus();
    return false;
  };

  const buildPayload = () => {
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const topic = String(data.get("topic") || "").trim();
    const macos = String(data.get("macos") || "").trim();
    const subject = String(data.get("subject") || "").trim();
    const details = String(data.get("details") || "").trim();

    const bodyLines = [
      `Topic: ${topic}`,
      macos ? `macOS Version: ${macos}` : null,
      name ? `Name: ${name}` : null,
      email ? `Reply Email: ${email}` : null,
      "",
      "Details:",
      details,
    ].filter((line) => line !== null);

    return {
      name,
      email,
      topic,
      macos,
      subject,
      details,
      body: bodyLines.join("\n"),
    };
  };

  const setStatus = (message) => {
    if (feedback) feedback.textContent = message;
    announcer.textContent = message;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validateAndFocusFirst()) return;

    const payload = buildPayload();

    if (SUPPORT_FORM_ENDPOINT) {
      if (submitBtn) submitBtn.disabled = true;
      try {
        const response = await fetch(SUPPORT_FORM_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw new Error("Request failed");
        form.reset();
        setStatus("Thank you! Your support request has been sent.");
      } catch {
        setStatus("We could not send your request right now. Use Copy Summary and email us directly.");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
      return;
    }

    if (SUPPORT_EMAIL) {
      const mailto = `mailto:${encodeURIComponent(SUPPORT_EMAIL)}?subject=${encodeURIComponent(`[Notes Studio Support] ${payload.subject}`)}&body=${encodeURIComponent(payload.body)}`;
      window.location.href = mailto;
      setStatus("Opened your email app with your support request.");
      return;
    }

    try {
      await navigator.clipboard.writeText(`${payload.subject}\n\n${payload.body}`);
      setStatus("Your support request has been prepared and copied to your clipboard.");
    } catch {
      setStatus("Your support request is ready. Select and copy your details above to send.");
    }
  });

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      if (!validateAndFocusFirst()) return;
      const payload = buildPayload();
      const text = `${payload.subject}\n\n${payload.body}`;
      try {
        await navigator.clipboard.writeText(text);
        setStatus("Support summary copied to your clipboard.");
      } catch {
        setStatus("Could not access the clipboard automatically.");
      }
    });
  }
})();
