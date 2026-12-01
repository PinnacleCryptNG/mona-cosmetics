(() => {
  "use strict";

  const reels = Array.isArray(window.PORTFOLIO_REELS) ? window.PORTFOLIO_REELS : [];
  let activeFilter = "all";
  let currentTheaterIndex = 0;

  /* --------------------------------------------------------------------------
     Custom SVG Icon Snippets (Zero Lucide, Zero Emojis)
     -------------------------------------------------------------------------- */
  const ICONS = {
    play: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 5.4c0-1.1 1.2-1.8 2.15-1.22l10.2 6.6c.88.57.88 1.87 0 2.44l-10.2 6.6C8.7 20.4 7.5 19.7 7.5 18.6V5.4Z"/></svg>`,
    expand: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4.5H19.5V9.5M9.5 19.5H4.5V14.5M19.5 4.5L13.5 10.5M4.5 19.5L10.5 13.5"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg>`,
    arrow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12H19.5M14 6.5L19.5 12L14 17.5"/></svg>`,
    reel: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.8" width="12" height="18.4" rx="3.2"/><path d="M10.4 9.5L14.8 12L10.4 14.5V9.5Z" fill="currentColor" stroke="none"/></svg>`,
  };

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* --------------------------------------------------------------------------
     Video URL Resolver — TikTok Player v1, Instagram Reels, Direct MP4/WebM
     -------------------------------------------------------------------------- */
  function buildEmbedMarkup(item, autoplay = true) {
    const url = (item.videoUrl || "").trim();

    const tiktokMatch =
      item.tiktokId ||
      (url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/i) || [])[1] ||
      (url.match(/tiktok\.com\/player\/v1\/(\d+)/i) || [])[1];

    if (tiktokMatch) {
      const params = new URLSearchParams({
        music_info: "1",
        description: "0",
        rel: "0",
        autoplay: autoplay ? "1" : "0",
        loop: "1",
      });
      const src = `https://www.tiktok.com/player/v1/${tiktokMatch}?${params.toString()}`;
      return `<iframe src="${src}" title="${escapeHtml(item.title)} — Amira Hassan" allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
    }

    const igMatch = url.match(/instagram\.com\/(?:reel|p)\/([A-Za-z0-9_-]+)/i);
    if (igMatch) {
      const src = `https://www.instagram.com/reel/${igMatch[1]}/embed/captioned/`;
      return `<iframe src="${src}" title="${escapeHtml(item.title)} — Amira Hassan" allow="autoplay; encrypted-media; fullscreen" allowfullscreen loading="lazy"></iframe>`;
    }

    if (/\.(mp4|webm|mov)(\?.*)?$/i.test(url)) {
      return `<video src="${escapeHtml(url)}" poster="${escapeHtml(item.poster)}" controls playsinline ${autoplay ? "autoplay" : ""} loop></video>`;
    }

    return `<img src="${escapeHtml(item.poster)}" alt="${escapeHtml(item.posterAlt)}" style="width:100%;height:100%;object-fit:cover;">`;
  }

  /* --------------------------------------------------------------------------
     Render Portfolio Reel Cards
     -------------------------------------------------------------------------- */
  const reelGrid = document.getElementById("reel-grid");

  function renderReels() {
    if (!reelGrid) return;
    const filtered =
      activeFilter === "all"
        ? reels
        : reels.filter((item) => item.category === activeFilter);

    reelGrid.innerHTML = filtered
      .map((item, idx) => {
        const globalIndex = reels.findIndex((r) => r.id === item.id);
        return `
          <article class="reel-card reveal" data-reel-id="${escapeHtml(item.id)}" data-index="${globalIndex}" style="transition-delay:${idx * 65}ms">
            <div class="reel-stage">
              <div class="reel-poster" data-action="play-inline" data-index="${globalIndex}">
                <img src="${escapeHtml(item.poster)}" alt="${escapeHtml(item.posterAlt)}" loading="lazy" />
                <div class="reel-poster__scrim"></div>
                <div class="reel-top-row">
                  <span class="reel-pill">${ICONS.reel} ${escapeHtml(item.format)}</span>
                  <button class="reel-expand-btn" type="button" data-action="theater" data-index="${globalIndex}" aria-label="Open ${escapeHtml(item.title)} in Theater Mode" title="Watch in Theater Mode">
                    ${ICONS.expand}
                  </button>
                </div>
                <button class="reel-play-btn" type="button" data-action="play-inline" data-index="${globalIndex}" aria-label="Play ${escapeHtml(item.title)} inline">
                  ${ICONS.play}
                </button>
                <div class="reel-bottom-hint">
                  <span>Tap to preview inline</span>
                  <span>${escapeHtml(item.platform)}</span>
                </div>
              </div>
              <div class="reel-embed-host" style="display:none;" aria-live="polite"></div>
            </div>
            <div class="reel-body">
              <div class="reel-category">${escapeHtml(item.categoryLabel)}</div>
              <h3 class="reel-title">${escapeHtml(item.title)}</h3>
              <p class="reel-summary">${escapeHtml(item.summary)}</p>
              <div class="reel-footer">
                <button class="reel-action-link" type="button" data-action="theater" data-index="${globalIndex}">
                  <span>Open Theater</span>
                  ${ICONS.arrow}
                </button>
                <span style="font-size:0.78rem;color:var(--muted);">${String(globalIndex + 1).padStart(2, "0")}</span>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    observeReveals();
  }

  function stopAllInlinePlayers(exceptCard = null) {
    document.querySelectorAll(".reel-card.is-playing").forEach((card) => {
      if (card === exceptCard) return;
      card.classList.remove("is-playing");
      const poster = card.querySelector(".reel-poster");
      const host = card.querySelector(".reel-embed-host");
      if (poster) poster.style.display = "";
      if (host) {
        host.innerHTML = "";
        host.style.display = "none";
      }
    });
  }

  function startInlinePlayer(card, index) {
    const item = reels[index];
    if (!item || !card) return;
    stopAllInlinePlayers(card);

    const poster = card.querySelector(".reel-poster");
    const host = card.querySelector(".reel-embed-host");
    if (!host) return;

    if (poster) poster.style.display = "none";
    host.style.display = "block";
    host.innerHTML = buildEmbedMarkup(item, true);
    card.classList.add("is-playing");
  }

  if (reelGrid) {
    reelGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const card = btn.closest(".reel-card");
      const index = Number(btn.dataset.index);

      if (action === "theater") {
        e.stopPropagation();
        openTheater(index);
      } else if (action === "play-inline") {
        startInlinePlayer(card, index);
      }
    });
  }

  /* --------------------------------------------------------------------------
     Category Filter Bar
     -------------------------------------------------------------------------- */
  const filterBar = document.querySelector(".filter-bar");
  if (filterBar) {
    filterBar.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-btn");
      if (!btn) return;
      activeFilter = btn.dataset.filter || "all";
      filterBar.querySelectorAll(".filter-btn").forEach((b) => {
        b.classList.toggle("is-active", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      renderReels();
    });
  }

  /* --------------------------------------------------------------------------
     In-Page Reel Theater Modal
     -------------------------------------------------------------------------- */
  const modal = document.getElementById("theater-modal");
  const theaterBackdrop = document.getElementById("theater-backdrop");
  const theaterClose = document.getElementById("theater-close");
  const theaterStage = document.getElementById("theater-stage");
  const theaterCategory = document.getElementById("theater-category");
  const theaterTitle = document.getElementById("theater-title");
  const theaterSummary = document.getElementById("theater-summary");
  const theaterDeliverables = document.getElementById("theater-deliverables");
  const theaterBookBtn = document.getElementById("theater-book-btn");
  const theaterExternalBtn = document.getElementById("theater-external-btn");

  function openTheater(index) {
    if (!modal || !reels.length) return;
    stopAllInlinePlayers(null);
    currentTheaterIndex = (index + reels.length) % reels.length;
    const item = reels[currentTheaterIndex];

    if (theaterCategory) {
      theaterCategory.textContent = `${String(currentTheaterIndex + 1).padStart(2, "0")} / ${String(reels.length).padStart(2, "0")} · ${item.categoryLabel}`;
    }
    if (theaterTitle) theaterTitle.textContent = item.title;
    if (theaterSummary) theaterSummary.textContent = item.summary;
    if (theaterDeliverables) {
      theaterDeliverables.innerHTML = (item.deliverables || [])
        .map((d) => `<span>${escapeHtml(d)}</span>`)
        .join("");
    }
    if (theaterStage) theaterStage.innerHTML = buildEmbedMarkup(item, true);
    if (theaterExternalBtn) {
      theaterExternalBtn.href = item.shortUrl || item.videoUrl || "https://www.tiktok.com/@mona_meerah";
    }
    if (theaterBookBtn) {
      theaterBookBtn.dataset.prefill = item.title;
    }

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeTheater() {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (theaterStage) theaterStage.innerHTML = "";
    document.body.style.overflow = "";
  }

  if (theaterBackdrop) theaterBackdrop.addEventListener("click", closeTheater);
  if (theaterClose) theaterClose.addEventListener("click", closeTheater);

  const prevBtn = document.getElementById("theater-prev");
  const nextBtn = document.getElementById("theater-next");
  if (prevBtn) prevBtn.addEventListener("click", () => openTheater(currentTheaterIndex - 1));
  if (nextBtn) nextBtn.addEventListener("click", () => openTheater(currentTheaterIndex + 1));

  if (theaterBookBtn) {
    theaterBookBtn.addEventListener("click", () => {
      const title = theaterBookBtn.dataset.prefill || "";
      closeTheater();
      const notesField = document.getElementById("project-notes");
      if (notesField && title) {
        notesField.value = `Hi Amira! I loved your "${title}" reel and would love to discuss a similar UGC collaboration for our beauty brand.`;
      }
    });
  }

  const heroInsetBtn = document.getElementById("hero-inset-reel");
  if (heroInsetBtn) {
    heroInsetBtn.addEventListener("click", () => openTheater(0));
  }

  document.addEventListener("keydown", (e) => {
    if (!modal || !modal.classList.contains("is-open")) return;
    if (e.key === "Escape") closeTheater();
    if (e.key === "ArrowLeft") openTheater(currentTheaterIndex - 1);
    if (e.key === "ArrowRight") openTheater(currentTheaterIndex + 1);
  });

  /* --------------------------------------------------------------------------
     Animated Opening Curtain (plays once on load, click to skip)
     -------------------------------------------------------------------------- */
  const introCurtain = document.getElementById("intro-curtain");
  function dismissIntro() {
    if (!introCurtain || introCurtain.classList.contains("is-exiting")) return;
    introCurtain.classList.add("is-exiting");
    setTimeout(() => {
      introCurtain.classList.add("is-done");
    }, 1200);
  }
  if (introCurtain) {
    introCurtain.addEventListener("click", dismissIntro);
    setTimeout(dismissIntro, 2650);
  }

  /* --------------------------------------------------------------------------
     Scroll Progress Hairline, Floating Nav & Active Section Highlight
     -------------------------------------------------------------------------- */
  const progressBar = document.getElementById("scroll-progress");
  const siteHeader = document.getElementById("site-header");
  const navAnchors = Array.from(document.querySelectorAll(".nav-links a[href^='#']"));
  const navSections = navAnchors
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  function updateScrollState() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight =
      document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    if (progressBar) progressBar.style.width = `${pct}%`;
    if (siteHeader) siteHeader.classList.toggle("is-scrolled", scrollTop > 24);

    let activeId = "";
    for (const sec of navSections) {
      if (sec.getBoundingClientRect().top <= 180) activeId = `#${sec.id}`;
    }
    navAnchors.forEach((a) => {
      a.classList.toggle("is-active", a.getAttribute("href") === activeId);
    });
  }

  window.addEventListener("scroll", updateScrollState, { passive: true });
  updateScrollState();

  /* --------------------------------------------------------------------------
     Mobile Drawer
     -------------------------------------------------------------------------- */
  const navToggle = document.getElementById("nav-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");
  function setMobileMenu(open) {
    if (!navToggle || !mobileDrawer) return;
    mobileDrawer.classList.toggle("is-open", open);
    navToggle.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    mobileDrawer.setAttribute("aria-hidden", open ? "false" : "true");
    document.body.style.overflow = open ? "hidden" : "";
  }
  if (navToggle && mobileDrawer) {
    navToggle.addEventListener("click", () => {
      setMobileMenu(!mobileDrawer.classList.contains("is-open"));
    });
    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMobileMenu(false));
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mobileDrawer.classList.contains("is-open")) {
        setMobileMenu(false);
      }
    });
  }

  /* --------------------------------------------------------------------------
     Scroll Reveal Observer
     -------------------------------------------------------------------------- */
  let revealObserver = null;
  function revealVisibleNow() {
    const vh = window.innerHeight || 900;
    document.querySelectorAll(".reveal:not(.is-visible)").forEach((node) => {
      const rect = node.getBoundingClientRect();
      if (rect.top < vh * 1.08) {
        node.classList.add("is-visible");
      }
    });
  }

  function observeReveals() {
    revealVisibleNow();
    const nodes = document.querySelectorAll(".reveal:not(.is-visible)");
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add("is-visible"));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.05, rootMargin: "0px 0px -16px 0px" }
      );
    }
    nodes.forEach((n) => revealObserver.observe(n));
  }

  window.addEventListener("scroll", revealVisibleNow, { passive: true });
  window.addEventListener("hashchange", () => setTimeout(revealVisibleNow, 120));

  /* --------------------------------------------------------------------------
     Copy Email & Collaboration Brief Mailto Composer
     -------------------------------------------------------------------------- */
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 3000);
  }

  const copyBtn = document.getElementById("copy-email-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText("monameerah17@gmail.com");
        showToast("Email copied — monameerah17@gmail.com");
      } catch {
        showToast("Email: monameerah17@gmail.com");
      }
    });
  }

  const briefForm = document.getElementById("brief-form");
  if (briefForm) {
    briefForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const brand = (document.getElementById("brand-name")?.value || "").trim();
      const email = (document.getElementById("brand-email")?.value || "").trim();
      const format = document.getElementById("format-select")?.value || "Product demonstrations";
      const message = (document.getElementById("project-notes")?.value || "").trim();

      const subject = encodeURIComponent(
        `Brand Collaboration Inquiry${brand ? ` — ${brand}` : ""}`
      );
      const body = encodeURIComponent(
        `Hi Amira,\n\nBrand / Name: ${brand || "Not specified"}\nReply Email: ${email || "Not specified"}\nContent Format: ${format}\n\nProject Details:\n${message || "We would love to discuss a beauty UGC collaboration with you."}\n\nLooking forward to hearing from you!`
      );

      showToast("Opening your email app with your brief ready...");
      window.location.href = `mailto:monameerah17@gmail.com?subject=${subject}&body=${body}`;
    });
  }

  /* --------------------------------------------------------------------------
     Boot
     -------------------------------------------------------------------------- */
  renderReels();
  observeReveals();
})();
