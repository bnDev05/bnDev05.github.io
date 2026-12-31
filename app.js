(function () {
  "use strict";

  const state = {
    lang: localStorage.getItem("bn_lang") || "en",
    theme: document.documentElement.getAttribute("data-theme") || "light",
    activeFilter: "all",
    metricsAnimated: false,
  };

  // DOM References
  const htmlEl = document.documentElement;
  const headerEl = document.getElementById("siteHeader");
  const scrollProgressEl = document.getElementById("scrollProgress");
  const themeToggleBtn = document.getElementById("themeToggle");
  const langToggleBtn = document.getElementById("langToggle");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileNavEl = document.getElementById("mobileNav");

  const iridescentCanvas = document.getElementById("iridescentCanvas");
  const ambientSheen = document.getElementById("ambientSheen");

  const metricsGrid = document.getElementById("metricsGrid");
  const marqueeRow1 = document.getElementById("marqueeRow1");
  const marqueeRow2 = document.getElementById("marqueeRow2");
  const experienceList = document.getElementById("experienceList");
  const educationCard = document.getElementById("educationCard");
  const languagesCard = document.getElementById("languagesCard");
  const filterTabs = document.getElementById("filterTabs");
  const appsGrid = document.getElementById("appsGrid");
  const appsSeeAllBtn = document.getElementById("appsSeeAll");
  const skillsGrid = document.getElementById("skillsGrid");
  const contactMethods = document.getElementById("contactMethods");
  const detailModal = document.getElementById("detailModal");
  const modalBackdrop = document.getElementById("modalBackdrop");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const modalKicker = document.getElementById("modalKicker");
  const modalTitle = document.getElementById("modalTitle");
  const modalSubtitle = document.getElementById("modalSubtitle");
  const modalBody = document.getElementById("modalBody");

  let revealObserver = null;
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function t(key) {
    return PORTFOLIO_DATA.i18n[state.lang]?.[key] || PORTFOLIO_DATA.i18n.en[key] || key;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Theme Management
  function applyTheme(theme) {
    state.theme = theme;
    htmlEl.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("bn_theme", theme);
    } catch (e) {}
    triggerIridescentPulse(1.0);
  }

  themeToggleBtn.addEventListener("click", () => {
    requestTiltAccess();
    applyTheme(state.theme === "dark" ? "light" : "dark");
  });

  // Language Management
  function applyLanguage(lang) {
    state.lang = lang;
    htmlEl.setAttribute("lang", lang);
    try {
      localStorage.setItem("bn_lang", lang);
    } catch (e) {}

    langToggleBtn.querySelectorAll(".lang-label").forEach((el) => {
      el.classList.toggle("active", el.dataset.lang === lang);
    });

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      el.textContent = t(key);
    });

    renderAll();
  }

  const LANG_ORDER = ["en", "ru", "uz"];

  langToggleBtn.addEventListener("click", () => {
    const nextIdx = (LANG_ORDER.indexOf(state.lang) + 1) % LANG_ORDER.length;
    applyLanguage(LANG_ORDER[nextIdx]);
    triggerIridescentPulse(0.75);
  });

  // Mobile Menu
  function closeMobileMenu() {
    mobileMenuBtn.setAttribute("aria-expanded", "false");
    mobileNavEl.classList.remove("open");
    mobileNavEl.setAttribute("aria-hidden", "true");
  }

  mobileMenuBtn.addEventListener("click", () => {
    const isOpen = mobileMenuBtn.getAttribute("aria-expanded") === "true";
    mobileMenuBtn.setAttribute("aria-expanded", String(!isOpen));
    mobileNavEl.classList.toggle("open", !isOpen);
    mobileNavEl.setAttribute("aria-hidden", String(isOpen));
  });

  mobileNavEl.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMobileMenu);
  });

  // Smooth Metric Count-Up
  function animateMetrics() {
    if (state.metricsAnimated || prefersReducedMotion) return;
    state.metricsAnimated = true;

    metricsGrid.querySelectorAll(".metric-value").forEach((el) => {
      const raw = el.dataset.target || el.textContent;
      const match = raw.match(/^(\d+)(.*)$/);
      if (!match) return;

      const target = parseInt(match[1], 10);
      const suffix = match[2] || "";
      const duration = 900;
      const start = performance.now();

      function tick(now) {
        const elapsed = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - elapsed, 3);
        const current = Math.round(eased * target);
        el.textContent = `${current}${suffix}`;
        if (elapsed < 1) {
          requestAnimationFrame(tick);
        } else {
          el.textContent = raw;
        }
      }

      requestAnimationFrame(tick);
    });
  }

  // Render Functions
  function renderMetrics() {
    metricsGrid.innerHTML = PORTFOLIO_DATA.metrics
      .map(
        (m) => `
        <div class="metric-item">
          <div class="metric-value" data-target="${escapeHtml(m.value)}">${escapeHtml(m.value)}</div>
          <div class="metric-label">${escapeHtml(m.label[state.lang])}</div>
        </div>
      `
      )
      .join("");

    animateMetrics();
  }

  function buildMarqueePill(app) {
    const initials = app.name
      .split(/\s+/)
      .filter((w) => /[A-Za-z0-9]/.test(w))
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");
    const primaryTech = app.stack[1] || app.stack[0] || "iOS";

    return `
      <a href="${escapeHtml(app.url)}" target="_blank" rel="noopener noreferrer" class="marquee-pill">
        <span class="marquee-icon" aria-hidden="true">${escapeHtml(initials)}</span>
        <span class="marquee-name">${escapeHtml(app.name)}</span>
        <span class="marquee-meta">${escapeHtml(primaryTech)}</span>
      </a>
    `;
  }

  function renderMarquee() {
    if (!marqueeRow1 || !marqueeRow2) return;
    const apps = PORTFOLIO_DATA.apps;
    const mid = Math.ceil(apps.length / 2);
    const firstHalf = apps.slice(0, mid);
    const secondHalf = apps.slice(mid);

    fillMarqueeRow(marqueeRow1, firstHalf.map(buildMarqueePill).join(""), 52);
    fillMarqueeRow(marqueeRow2, secondHalf.map(buildMarqueePill).join(""), 64);
  }

  // Repeat a row until half of it covers the screen, so the -50% loop never shows a gap
  function fillMarqueeRow(row, html, baseSeconds) {
    row.innerHTML = html;
    const originalCount = row.children.length;
    const setWidth = row.scrollWidth || 1;
    const copies = Math.max(1, Math.ceil((window.innerWidth + 100) / setWidth));

    row.innerHTML = html.repeat(copies * 2);
    row.style.animationDuration = `${baseSeconds * copies}s`;

    // Only the first set is announced and focusable
    Array.from(row.children)
      .slice(originalCount)
      .forEach((pill) => {
        pill.setAttribute("aria-hidden", "true");
        pill.tabIndex = -1;
      });
  }

  function renderExperience() {
    experienceList.innerHTML = PORTFOLIO_DATA.experience
      .map((item, idx) => {
        const companyHtml = item.url
          ? `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.company)}</a>`
          : escapeHtml(item.company);

        const highlightsHtml = item.highlights[state.lang]
          .map((h) => `<li>${escapeHtml(h)}</li>`)
          .join("");

        const tagsHtml = item.tags
          .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
          .join("");

        return `
          <article
            class="timeline-item reveal"
            style="--reveal-delay: ${idx * 70}ms"
            data-interactive="true"
            data-exp-index="${idx}"
            tabindex="0"
            role="button"
            aria-label="${escapeHtml(item.company)} — ${escapeHtml(t("tapDetails"))}"
          >
            <div class="timeline-top">
              <h3 class="timeline-company">${companyHtml}</h3>
              <span class="timeline-period">${escapeHtml(item.period[state.lang])}</span>
            </div>
            <p class="timeline-meta">${escapeHtml(item.role[state.lang])} · ${escapeHtml(item.location[state.lang])}</p>
            <ul class="timeline-highlights">${highlightsHtml}</ul>
            <div class="tag-row">${tagsHtml}</div>
            <div class="card-expand-hint">${escapeHtml(t("tapDetails"))}</div>
          </article>
        `;
      })
      .join("");

    experienceList.querySelectorAll(".timeline-item").forEach((card) => {
      const idx = parseInt(card.dataset.expIndex, 10);
      card.addEventListener("click", (e) => {
        if (e.target.closest("a")) return;
        openWorkplaceModal(idx);
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openWorkplaceModal(idx);
        }
      });
    });
  }

  function renderBackgroundCards() {
    const edu = PORTFOLIO_DATA.education;
    educationCard.innerHTML = `
      <h3 class="info-card-title">${escapeHtml(edu.title[state.lang])}</h3>
      <div class="edu-list">
        ${edu.items
          .map(
            (item) => `
          <div class="edu-item">
            <div class="edu-heading">${escapeHtml(item.heading[state.lang])}</div>
            <div class="edu-detail">${escapeHtml(item.detail[state.lang])}</div>
          </div>
        `
          )
          .join("")}
      </div>
    `;

    const langs = PORTFOLIO_DATA.languages;
    languagesCard.innerHTML = `
      <h3 class="info-card-title">${escapeHtml(langs.title[state.lang])}</h3>
      <div class="lang-list">
        ${langs.items
          .map(
            (l) => `
          <div class="lang-row">
            <span class="lang-name">${escapeHtml(l.name[state.lang])}</span>
            <span class="lang-level">${escapeHtml(l.level[state.lang])}</span>
          </div>
        `
          )
          .join("")}
      </div>
    `;
  }

  // Sliding Pill Indicator for Filter Tabs
  function updateFilterIndicator() {
    const indicator = filterTabs.querySelector(".filter-indicator");
    const activeBtn = filterTabs.querySelector(".filter-tab.active");
    if (!indicator || !activeBtn) return;

    indicator.style.width = `${activeBtn.offsetWidth}px`;
    indicator.style.height = `${activeBtn.offsetHeight}px`;
    indicator.style.transform = `translate3d(${activeBtn.offsetLeft - 4}px, ${activeBtn.offsetTop - 4}px, 0)`;
  }

  function renderFilterTabs() {
    const tabsHtml = PORTFOLIO_DATA.filterTabs
      .map(
        (tab) => `
        <button
          type="button"
          class="filter-tab ${state.activeFilter === tab.id ? "active" : ""}"
          data-filter="${escapeHtml(tab.id)}"
          role="tab"
          aria-selected="${state.activeFilter === tab.id}"
        >
          ${escapeHtml(tab.label[state.lang])}
        </button>
      `
      )
      .join("");

    filterTabs.innerHTML = `<span class="filter-indicator" aria-hidden="true"></span>${tabsHtml}`;

    filterTabs.querySelectorAll(".filter-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextFilter = btn.dataset.filter;
        if (nextFilter === state.activeFilter) return;
        state.activeFilter = nextFilter;

        filterTabs.querySelectorAll(".filter-tab").forEach((tabEl) => {
          const isSelected = tabEl.dataset.filter === nextFilter;
          tabEl.classList.toggle("active", isSelected);
          tabEl.setAttribute("aria-selected", String(isSelected));
        });

        updateFilterIndicator();
        renderApps(true);
        triggerIridescentPulse(0.65);
      });
    });

    requestAnimationFrame(updateFilterIndicator);
  }

  // Phones show this many apps in the page; the rest open in the full-screen list.
  // Keep in sync with the .apps-grid rule in styles.css
  const PHONE_APPS_LIMIT = 4;

  function getFilteredApps() {
    return state.activeFilter === "all"
      ? PORTFOLIO_DATA.apps
      : PORTFOLIO_DATA.apps.filter((app) => app.category === state.activeFilter);
  }

  function renderApps(animate = false) {
    const filtered = getFilteredApps();

    if (appsSeeAllBtn) {
      appsSeeAllBtn.hidden = filtered.length <= PHONE_APPS_LIMIT;
      appsSeeAllBtn.textContent = `${t("seeAllApps")} (${filtered.length})`;
    }

    appsGrid.innerHTML = filtered
      .map((app, index) => {
        const linkText = app.linkType === "repo" ? t("viewRepo") : t("viewApp");
        const stackHtml = app.stack.map((s) => `<span>${escapeHtml(s)}</span>`).join("");
        const staggerMs = Math.min(index * 45, 300);
        const animAttr = animate
          ? `style="animation-delay: ${staggerMs}ms"`
          : `style="--reveal-delay: ${staggerMs}ms"`;
        const animClass = animate ? "filtering-in" : "reveal";

        return `
          <a
            href="${escapeHtml(app.url)}"
            target="_blank"
            rel="noopener noreferrer"
            class="app-card ${animClass}"
            ${animAttr}
          >
            <div>
              <div class="app-card-top">
                <span class="app-badge">${escapeHtml(app.badge[state.lang])}</span>
                <svg class="app-ext-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M7 17 17 7"></path>
                  <path d="M7 7h10v10"></path>
                </svg>
              </div>
              <h3 class="app-name">${escapeHtml(app.name)}</h3>
              <p class="app-desc">${escapeHtml(app.description[state.lang])}</p>
            </div>
            <div class="app-footer">
              <div class="app-stack">${stackHtml}</div>
              <span class="app-link-label">${escapeHtml(linkText)}</span>
            </div>
          </a>
        `;
      })
      .join("");

    if (!animate) {
      observeReveals();
    }
  }

  function renderSkills() {
    skillsGrid.innerHTML = PORTFOLIO_DATA.skills
      .map(
        (group, idx) => `
        <div
          class="skill-card reveal"
          style="--reveal-delay: ${idx * 60}ms"
          data-interactive="true"
          data-skill-index="${idx}"
          tabindex="0"
          role="button"
          aria-label="${escapeHtml(group.title[state.lang])} — ${escapeHtml(t("tapDetails"))}"
        >
          <h3 class="skill-card-title">${escapeHtml(group.title[state.lang])}</h3>
          <div class="skill-tags">
            ${group.items.map((item) => `<span class="skill-tag">${escapeHtml(item)}</span>`).join("")}
          </div>
          <div class="card-expand-hint">${escapeHtml(t("tapDetails"))}</div>
        </div>
      `
      )
      .join("");

    skillsGrid.querySelectorAll(".skill-card").forEach((card) => {
      const idx = parseInt(card.dataset.skillIndex, 10);
      card.addEventListener("click", () => openSkillModal(idx));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openSkillModal(idx);
        }
      });
    });
  }

  // Full-Screen Detail Modal (Workplace & Technical Stack)
  function showModal() {
    if (!detailModal) return;
    modalBody.scrollTop = 0;
    detailModal.classList.add("open");
    detailModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    triggerIridescentPulse(0.65);
  }

  function closeModal() {
    if (!detailModal || !detailModal.classList.contains("open")) return;
    detailModal.classList.remove("open");
    detailModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    triggerIridescentPulse(0.45);
  }

  function openWorkplaceModal(index) {
    const item = PORTFOLIO_DATA.experience[index];
    if (!item) return;

    modalKicker.textContent = t("modal.workplace");
    modalTitle.textContent = item.company;
    modalSubtitle.textContent = `${item.role[state.lang]} · ${item.period[state.lang]} · ${item.location[state.lang]}`;

    const overviewText = item.overview?.[state.lang] || "";
    const highlightsHtml = item.highlights[state.lang].map((h) => `<li>${escapeHtml(h)}</li>`).join("");
    const tagsHtml = item.tags.map((tag) => `<span class="skill-tag">${escapeHtml(tag)}</span>`).join("");

    const matchedApps = (item.relatedApps || [])
      .map((name) => PORTFOLIO_DATA.apps.find((a) => a.name === name))
      .filter(Boolean);

    const appsSectionHtml = matchedApps.length
      ? `
        <div>
          <div class="modal-section-label">${escapeHtml(t("modal.shippedApps"))}</div>
          <div class="modal-related-apps">
            ${matchedApps
              .map(
                (app) => `
              <a href="${escapeHtml(app.url)}" target="_blank" rel="noopener noreferrer" class="modal-app-link">
                <span>${escapeHtml(app.name)}</span>
                <span>${escapeHtml(app.linkType === "repo" ? t("viewRepo") : t("viewApp"))} ↗</span>
              </a>
            `
              )
              .join("")}
          </div>
        </div>
      `
      : "";

    modalBody.innerHTML = `
      ${
        overviewText
          ? `<div>
              <div class="modal-section-label">${escapeHtml(t("modal.overview"))}</div>
              <p class="modal-overview">${escapeHtml(overviewText)}</p>
            </div>`
          : ""
      }
      <div>
        <div class="modal-section-label">${escapeHtml(t("modal.responsibilities"))}</div>
        <ul class="modal-list">${highlightsHtml}</ul>
      </div>
      ${appsSectionHtml}
      <div>
        <div class="modal-section-label">${escapeHtml(t("modal.technologies"))}</div>
        <div class="skill-tags">${tagsHtml}</div>
      </div>
    `;

    showModal();
  }

  function openSkillModal(index) {
    const group = PORTFOLIO_DATA.skills[index];
    if (!group) return;

    modalKicker.textContent = t("modal.stack");
    modalTitle.textContent = group.title[state.lang];
    modalSubtitle.textContent = `${group.items.length} ${state.lang === "ru" ? "технологий и инструментов" : state.lang === "uz" ? "texnologiya va vositalar" : "technologies & tools"}`;

    const overviewText = group.overview?.[state.lang] || "";
    const tagsHtml = group.items.map((item) => `<span class="skill-tag">${escapeHtml(item)}</span>`).join("");

    modalBody.innerHTML = `
      ${
        overviewText
          ? `<div>
              <div class="modal-section-label">${escapeHtml(t("modal.overview"))}</div>
              <p class="modal-overview">${escapeHtml(overviewText)}</p>
            </div>`
          : ""
      }
      <div>
        <div class="modal-section-label">${escapeHtml(t("modal.technologies"))}</div>
        <div class="skill-tags">${tagsHtml}</div>
      </div>
    `;

    showModal();
  }

  function openAppsModal() {
    const apps = getFilteredApps();
    const activeTab = PORTFOLIO_DATA.filterTabs.find((tab) => tab.id === state.activeFilter);

    modalKicker.textContent = t("apps.kicker");
    modalTitle.textContent =
      state.activeFilter === "all" ? t("apps.title") : activeTab.label[state.lang];
    modalSubtitle.textContent = `${t("modal.total")}: ${apps.length}`;

    modalBody.innerHTML = `
      <div class="modal-app-list">
        ${apps
          .map(
            (app) => `
          <a href="${escapeHtml(app.url)}" target="_blank" rel="noopener noreferrer" class="modal-app-row">
            <span class="modal-app-row-top">
              <span class="modal-app-row-name">${escapeHtml(app.name)}</span>
              <span class="modal-app-row-link">${escapeHtml(app.linkType === "repo" ? t("viewRepo") : t("viewApp"))} ↗</span>
            </span>
            <span class="modal-app-row-desc">${escapeHtml(app.description[state.lang])}</span>
            <span class="modal-app-row-stack">${escapeHtml(app.stack.join(" · "))}</span>
          </a>
        `
          )
          .join("")}
      </div>
    `;

    showModal();
  }

  if (appsSeeAllBtn) appsSeeAllBtn.addEventListener("click", openAppsModal);
  if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeModal);
  if (modalBackdrop) modalBackdrop.addEventListener("click", closeModal);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  function renderContacts() {
    contactMethods.innerHTML = PORTFOLIO_DATA.contacts
      .map(
        (c) => `
        <div class="contact-row">
          <div class="contact-row-info">
            <span class="contact-row-label">${escapeHtml(c.label[state.lang])}</span>
            <span class="contact-row-value">${escapeHtml(c.value)}</span>
          </div>
          <div class="contact-row-actions">
            ${
              c.copyable
                ? `<button type="button" class="mini-btn copy-btn" data-copy="${escapeHtml(c.value)}">${escapeHtml(t("copy"))}</button>`
                : ""
            }
            <a href="${escapeHtml(c.href)}" target="_blank" rel="noopener noreferrer" class="mini-btn">${escapeHtml(t("openLink"))}</a>
          </div>
        </div>
      `
      )
      .join("");

    contactMethods.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const text = btn.dataset.copy;
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = t("copied");
          btn.classList.add("copied");
          setTimeout(() => {
            btn.textContent = t("copy");
            btn.classList.remove("copied");
          }, 1800);
        } catch (e) {}
      });
    });
  }

  // Cursor-Reactive Spotlight on Cards
  document.addEventListener(
    "pointermove",
    (e) => {
      if (prefersReducedMotion) return;
      const card = e.target.closest(".spotlight-card, .metric-item, .timeline-item, .app-card, .skill-card");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
      card.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
    },
    { passive: true }
  );

  // Smooth Scroll Reveal Observer
  function observeReveals() {
    if (revealObserver) {
      revealObserver.disconnect();
    }

    const targets = document.querySelectorAll(".reveal");
    const viewportH = window.innerHeight || document.documentElement.clientHeight;

    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < viewportH + 80) {
        el.classList.add("is-visible");
      }
    });

    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.01,
        rootMargin: "80px 0px 80px 0px",
      }
    );

    targets.forEach((el) => {
      if (!el.classList.contains("is-visible")) {
        revealObserver.observe(el);
      }
    });
  }

  // ==========================================================================
  // Apple-Cash-Inspired Interactive Liquid Iridescent Background
  // Reacts smoothly to pointer tilt, mobile gyroscope, scroll, and UI actions
  // ==========================================================================
  let targetScroll = 0;
  let currentScroll = 0;
  let targetTiltX = 0;
  let targetTiltY = 0;
  let currentTiltX = 0;
  let currentTiltY = 0;
  let pulseIntensity = 0;

  function triggerIridescentPulse(amount = 0.8) {
    pulseIntensity = Math.min(1.2, Math.max(pulseIntensity, amount));
  }

  // Pointer & Device Tilt listeners
  window.addEventListener(
    "pointermove",
    (e) => {
      if (prefersReducedMotion) return;
      targetTiltX = (e.clientX / window.innerWidth) * 2 - 1;
      targetTiltY = (e.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true }
  );

  // iOS only sends tilt data after the visitor agrees, and only asks from a tap
  let tiltRequested = false;
  function requestTiltAccess() {
    if (tiltRequested || prefersReducedMotion) return;
    tiltRequested = true;
    const OrientationEvent = window.DeviceOrientationEvent;
    if (OrientationEvent && typeof OrientationEvent.requestPermission === "function") {
      OrientationEvent.requestPermission().catch(() => {});
    }
  }

  if (window.DeviceOrientationEvent) {
    window.addEventListener(
      "deviceorientation",
      (e) => {
        if (prefersReducedMotion || e.gamma == null || e.beta == null) return;
        targetTiltX = Math.max(-1, Math.min(1, e.gamma / 35));
        targetTiltY = Math.max(-1, Math.min(1, (e.beta - 35) / 35));
      },
      { passive: true }
    );
  }

  function startIridescentLoop() {
    if (!iridescentCanvas) return;
    const ctx = iridescentCanvas.getContext("2d");
    if (!ctx) return;

    const W = 320;
    const H = 220;
    iridescentCanvas.width = W;
    iridescentCanvas.height = H;

    const lightPalette = [
      [218, 229, 246], // Cool silver-blue
      [238, 228, 214], // Warm champagne pearl
      [223, 224, 244], // Soft iris-lavender
      [214, 234, 228], // Pale sage mist
      [235, 221, 230], // Subtle rose-quartz
    ];

    const darkPalette = [
      [22, 36, 68],   // Muted midnight navy
      [30, 34, 56],   // Deep slate indigo
      [18, 42, 54],   // Charcoal teal-slate
      [34, 30, 48],   // Subtle obsidian plum
      [26, 44, 72],   // Classic steel blue
    ];

    let time = 0;

    function renderFrame() {
      time += 0.008;

      // Smooth spring-like interpolation
      currentScroll += (targetScroll - currentScroll) * 0.07;
      currentTiltX += (targetTiltX - currentTiltX) * 0.06;
      currentTiltY += (targetTiltY - currentTiltY) * 0.06;
      pulseIntensity *= 0.94;
      if (pulseIntensity < 0.002) pulseIntensity = 0;

      const isDark = state.theme === "dark";
      const palette = isDark ? darkPalette : lightPalette;

      // Base fill
      ctx.fillStyle = isDark ? "#090a0d" : "#f7f6f2";
      ctx.fillRect(0, 0, W, H);

      ctx.globalCompositeOperation = isDark ? "screen" : "multiply";

      // 5 fluid iridescent nodes that respond to scroll, tilt, time, and pulse
      for (let i = 0; i < palette.length; i++) {
        const phase = time * (0.7 + i * 0.14) + i * 1.35 + currentScroll * (2.6 + i * 0.45);
        const tiltFactor = 1 + pulseIntensity * 0.55;

        const cx =
          W * (0.5 + 0.36 * Math.sin(phase + currentTiltX * 0.75 * tiltFactor)) +
          currentTiltX * (18 + i * 5);
        const cy =
          H * (0.5 + 0.36 * Math.cos(phase * 0.85 + currentTiltY * 0.75 * tiltFactor)) +
          currentTiltY * (14 + i * 4);

        const radius = W * (0.46 + 0.08 * Math.sin(phase * 1.2) + pulseIntensity * 0.08);
        const [r, g, b] = palette[i];
        const alpha = (isDark ? 0.34 : 0.6) + pulseIntensity * (isDark ? 0.07 : 0.14);

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`);
        grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${alpha * 0.42})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.globalCompositeOperation = "source-over";

      // Update specular sheen band (like tilting Apple Cash card)
      if (ambientSheen) {
        const sheenX = currentTiltX * 16 + (currentScroll - 0.5) * 22;
        const sheenY = currentTiltY * 12 - (currentScroll - 0.5) * 14;
        const sheenRot = 115 + currentTiltX * 14 + currentScroll * 24;
        ambientSheen.style.transform = `translate3d(${sheenX}%, ${sheenY}%, 0) rotate(${sheenRot - 115}deg)`;
        const baseSheenOpacity = isDark ? 0.42 : 0.65;
        ambientSheen.style.opacity = String(baseSheenOpacity + pulseIntensity * 0.2);
      }

      if (!prefersReducedMotion) {
        requestAnimationFrame(renderFrame);
      }
    }

    renderFrame();
  }

  function onScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    targetScroll = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;

    scrollProgressEl.style.transform = `scaleX(${targetScroll})`;
    headerEl.classList.toggle("scrolled", scrollTop > 12);

    // Highlight active section in desktop nav
    const sections = document.querySelectorAll("main section[id]");
    let currentId = "";
    sections.forEach((sec) => {
      const top = sec.offsetTop - 150;
      if (scrollTop >= top) {
        currentId = sec.getAttribute("id");
      }
    });

    document.querySelectorAll(".nav-link").forEach((link) => {
      const href = link.getAttribute("href").slice(1);
      link.classList.toggle("active", href === currentId);
    });
  }

  function renderAll() {
    renderMetrics();
    renderMarquee();
    renderExperience();
    renderBackgroundCards();
    renderFilterTabs();
    renderApps(false);
    renderSkills();
    renderContacts();
    observeReveals();
  }

  // Initialize
  window.addEventListener("scroll", onScroll, { passive: true });
  let lastWidth = window.innerWidth;
  window.addEventListener(
    "resize",
    () => {
      requestAnimationFrame(updateFilterIndicator);
      if (window.innerWidth > lastWidth) {
        lastWidth = window.innerWidth;
        renderMarquee();
      }
    },
    { passive: true }
  );
  applyLanguage(state.lang);
  onScroll();
  startIridescentLoop();
})();
