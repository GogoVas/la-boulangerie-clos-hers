/* =====================================================================
   La Boulangerie du clos de l'Hers — interactions, i18n & legal/consent
   All motion is transform/opacity based and respects reduced-motion.
   ===================================================================== */
(function () {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const I18N = window.I18N || { fr: {}, en: {} };
  const MARQUEE = window.MARQUEE || { fr: [], en: [] };
  const LANG_KEY = "closhers_lang";
  const CONSENT_KEY = "closhers_consent";

  /* ---------- Current year ---------- */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Today's opening-hours highlight ---------- */
  (function markToday() {
    const day = new Date().getDay(); // 0 = dimanche
    const li = document.querySelector('.hours li[data-day="' + day + '"]');
    if (!li) return;
    li.classList.add("is-today");
    const nameSpan = li.querySelector("span");
    if (nameSpan) {
      const badge = document.createElement("span");
      badge.className = "hours__today";
      badge.setAttribute("data-i18n", "hours.today");
      nameSpan.insertAdjacentElement("afterend", badge);
    }
  })();

  /* ---------- Marquee (built per language) ---------- */
  const marqueeTrack = document.getElementById("marqueeTrack");
  function buildMarquee(lang) {
    if (!marqueeTrack) return;
    const items = MARQUEE[lang] || MARQUEE.fr;
    const one = items
      .map((t) => '<span>' + t + '</span><span class="marquee__sep" aria-hidden="true">✦</span>')
      .join("");
    marqueeTrack.innerHTML = one + one; // duplicate for seamless -50% loop
  }

  /* ---------- i18n engine ---------- */
  function applyLang(lang) {
    const dict = I18N[lang] || I18N.fr;
    document.documentElement.lang = lang;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const v = dict[el.getAttribute("data-i18n")];
      if (v != null) el.textContent = v;
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const v = dict[el.getAttribute("data-i18n-html")];
      if (v != null) el.innerHTML = v;
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const v = dict[el.getAttribute("data-i18n-aria")];
      if (v != null) el.setAttribute("aria-label", v);
    });

    if (dict["meta.title"]) document.title = dict["meta.title"];
    buildMarquee(lang);

    document.querySelectorAll(".lang-switch__btn").forEach((b) =>
      b.classList.toggle("is-active", b.getAttribute("data-lang") === lang)
    );
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
  }

  // Initial language: stored choice, else browser preference, else FR.
  let initialLang = "fr";
  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored === "fr" || stored === "en") initialLang = stored;
    else if ((navigator.language || "").toLowerCase().startsWith("en")) initialLang = "en";
  } catch (e) {}
  applyLang(initialLang);

  document.querySelectorAll(".lang-switch__btn").forEach((btn) => {
    btn.addEventListener("click", () => applyLang(btn.getAttribute("data-lang")));
  });

  /* ---------- Sticky nav: condense on scroll ---------- */
  const nav = document.getElementById("nav");
  const onScrollNav = () => {
    if (nav) nav.classList.toggle("scrolled", window.scrollY > 30);
  };
  onScrollNav();
  window.addEventListener("scroll", onScrollNav, { passive: true });

  /* ---------- Mobile menu ---------- */
  const toggle = document.getElementById("navToggle");
  const menu = document.getElementById("mobileMenu");
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    if (toggle) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fermer le menu / Close menu" : "Ouvrir le menu / Open menu");
    }
    if (menu) menu.setAttribute("aria-hidden", String(!open));
  };
  if (toggle) toggle.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  if (menu) menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  /* ---------- Scroll reveal (IntersectionObserver) ---------- */
  const revealEls = document.querySelectorAll("[data-reveal]");
  if (prefersReduced || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("in-view"));
  } else {
    const io = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- Animated counters ---------- */
  const counters = document.querySelectorAll("[data-count]");
  const runCount = (el) => {
    const target = parseFloat(el.getAttribute("data-count"));
    const decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    if (prefersReduced) { el.textContent = target.toFixed(decimals); return; }
    const duration = 1500;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = target.toFixed(decimals);
    };
    requestAnimationFrame(tick);
  };
  if ("IntersectionObserver" in window && counters.length) {
    const cio = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { runCount(entry.target); obs.unobserve(entry.target); }
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach((el) => cio.observe(el));
  } else {
    counters.forEach((el) => { el.textContent = parseFloat(el.getAttribute("data-count")).toFixed(parseInt(el.getAttribute("data-decimals") || "0", 10)); });
  }

  /* ---------- Active section highlight in nav ---------- */
  const navLinks = Array.from(document.querySelectorAll(".nav__link"));
  const sections = navLinks.map((l) => document.querySelector(l.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    const sio = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = "#" + entry.target.id;
            navLinks.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === id));
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((s) => sio.observe(s));
  }

  /* ---------- Google Maps — loaded only on consent (RGPD) ---------- */
  const mapWrap = document.querySelector("[data-map-src]");
  let mapLoaded = false;
  const loadMap = () => {
    if (!mapWrap || mapLoaded) return;
    mapLoaded = true;
    const iframe = document.createElement("iframe");
    iframe.title = "Carte — La Boulangerie du clos de l'Hers, 31790 Saint-Jory";
    iframe.loading = "lazy";
    iframe.referrerPolicy = "no-referrer-when-downgrade";
    iframe.src = mapWrap.dataset.mapSrc;
    const ph = mapWrap.querySelector(".infos__map-placeholder");
    if (ph) ph.remove();
    mapWrap.appendChild(iframe);
  };
  const mapBtn = document.getElementById("mapLoadBtn");
  if (mapBtn) mapBtn.addEventListener("click", loadMap); // explicit per-action consent

  function autoLoadMapWhenNear() {
    if (!mapWrap) return;
    const near = () => {
      const r = mapWrap.getBoundingClientRect();
      return r.top < window.innerHeight + 400 && r.bottom > -400;
    };
    if (near()) { loadMap(); return; }
    const onScroll = () => {
      if (near()) { loadMap(); window.removeEventListener("scroll", onScroll); }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Cookie consent banner ---------- */
  const banner = document.getElementById("cookieBanner");
  const showBanner = (show) => {
    if (!banner) return;
    banner.classList.toggle("is-visible", show);
    banner.setAttribute("aria-hidden", String(!show));
  };
  const setConsent = (value) => {
    try { localStorage.setItem(CONSENT_KEY, value); } catch (e) {}
    showBanner(false);
    if (value === "accepted") autoLoadMapWhenNear();
  };
  let consent = null;
  try { consent = localStorage.getItem(CONSENT_KEY); } catch (e) {}
  if (consent === "accepted") autoLoadMapWhenNear();
  else if (!consent) showBanner(true);

  const accept = document.getElementById("cookieAccept");
  const refuse = document.getElementById("cookieRefuse");
  const settings = document.getElementById("cookieSettings");
  if (accept) accept.addEventListener("click", () => setConsent("accepted"));
  if (refuse) refuse.addEventListener("click", () => setConsent("refused"));
  if (settings) settings.addEventListener("click", () => showBanner(true));

  /* ---------- Accessible modals (mentions légales / confidentialité) ---------- */
  let lastFocused = null;
  const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const openModal = (id) => {
    const modal = document.getElementById(id);
    if (!modal) return;
    lastFocused = document.activeElement;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    const focusables = modal.querySelectorAll(FOCUSABLE);
    if (focusables.length) focusables[0].focus();
  };
  const closeModal = (modal) => {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".modal.is-open")) document.body.classList.remove("modal-open");
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  };

  document.querySelectorAll("[data-modal]").forEach((trigger) => {
    trigger.addEventListener("click", () => openModal(trigger.getAttribute("data-modal")));
  });
  document.querySelectorAll(".modal [data-close]").forEach((el) => {
    el.addEventListener("click", () => closeModal(el.closest(".modal")));
  });
  document.addEventListener("keydown", (e) => {
    const open = document.querySelector(".modal.is-open");
    if (!open) return;
    if (e.key === "Escape") { closeModal(open); return; }
    if (e.key === "Tab") {
      const f = Array.from(open.querySelectorAll(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Gentle hero parallax (rAF-throttled, transform only) ---------- */
  const heroPhoto = document.querySelector(".hero__photo");
  if (heroPhoto && !prefersReduced && window.matchMedia("(min-width: 720px)").matches) {
    let latest = 0, ticking = false;
    const update = () => {
      const offset = Math.min(latest * 0.16, 150);
      heroPhoto.style.transform = `scale(1.1) translate3d(0, ${offset}px, 0)`;
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      latest = window.scrollY;
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
  }
})();
