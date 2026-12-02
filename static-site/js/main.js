/* Synaptro.AI — vanilla JS (no frameworks, no build step).
   Theme toggle · navbar scroll state · mega menu · mobile drawer ·
   FAQ accordion · scroll reveals · count-up stats · contact forms. */
(function () {
  "use strict";

  let landingPage = location.pathname;
  try {
    const key = "synaptro_landing_path";
    landingPage = sessionStorage.getItem(key) || landingPage;
    sessionStorage.setItem(key, landingPage);
  } catch { /* Storage is optional. */ }

  function track(name, details) {
    if (typeof window.gtag === "function") {
      window.gtag("event", name, { landing_path: landingPage, ...details });
    }
  }
  document.addEventListener("demo-completed", function (event) {
    track("demo_complete", { demo_id: event.detail });
  });
  const sampleSteps = [...document.querySelectorAll(".sample-record details")];
  const inspected = new Set();
  sampleSteps.forEach(function (step) {
    step.addEventListener("toggle", function () {
      if (!step.open || inspected.has(step)) return;
      inspected.add(step);
      if (inspected.size === sampleSteps.length) {
        track("demo_complete", { demo_id: location.pathname.split("/").filter(Boolean).pop() });
      }
    });
  });

  // Events queue in dataLayer until the visitor first interacts with the page;
  // the Google tag then loads and sends them, page view included.
  if (typeof window.gtag === "function") {
    const signals = ["scroll", "pointerdown", "pointermove", "keydown", "touchstart"];
    function loadAnalytics() {
      signals.forEach(name => window.removeEventListener(name, loadAnalytics));
      const tag = document.createElement("script");
      tag.src = "https://www.googletagmanager.com/gtag/js?id=G-T9KJFV2EQP";
      tag.async = true;
      document.head.appendChild(tag);
    }
    signals.forEach(name => window.addEventListener(name, loadAnalytics, { passive: true }));
  }

  const preference = document.querySelector(".campaign-preference");
  if (preference) {
    const checkbox = preference.querySelector("input");
    const key = "synaptro_shown_measurement";
    function loadCampaignTag() {
      const tag = document.createElement("script");
      tag.src = "https://shown.io/metrics/Bm3BwdmR8r";
      tag.async = true;
      document.head.appendChild(tag);
    }
    try {
      checkbox.checked = localStorage.getItem(key) === "yes";
      preference.hidden = false;
      if (checkbox.checked) loadCampaignTag();
      checkbox.addEventListener("change", function () {
        localStorage.setItem(key, checkbox.checked ? "yes" : "no");
        if (checkbox.checked) loadCampaignTag();
        else location.reload();
      });
    } catch { /* The optional tag stays off if storage is unavailable. */ }
  }

  var SITE_EMAIL = "sales@synaptro.in";
  var FORMSPREE_URL = "https://formspree.io/f/maewllyl";

  /* ---------- Theme (light default, class-based dark) ---------- */
  function applyTheme(theme) {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }
  // Theme is read as early as possible from an inline snippet in <head>;
  // this wires up the toggle buttons.
  document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var dark = document.documentElement.classList.contains("dark");
      var next = dark ? "light" : "dark";
      try { localStorage.setItem("theme", next); } catch (e) { /* private mode */ }
      applyTheme(next);
    });
  });

  /* ---------- Navbar scroll state ---------- */
  var navbar = document.querySelector(".navbar");
  if (navbar) {
    var onScroll = function () {
      navbar.classList.toggle("scrolled", window.scrollY > 20);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    // Read the scroll position after the first frame so it does not force layout.
    requestAnimationFrame(function () { setTimeout(onScroll); });
  }

  /* ---------- Desktop service navigation ---------- */
  var megaWrap = document.querySelector(".mega-wrap");
  if (megaWrap) {
    const trigger = megaWrap.querySelector("button[aria-controls]");
    let closeTimer;
    let pinned = false;
    function showMenu(open) {
      clearTimeout(closeTimer);
      megaWrap.classList.toggle("open", open);
      trigger.setAttribute("aria-expanded", String(open));
      if (!open) pinned = false;
    }
    trigger.addEventListener("click", function () {
      pinned = !pinned;
      showMenu(pinned);
    });
    megaWrap.addEventListener("pointerenter", function (event) {
      if (event.pointerType === "mouse") showMenu(true);
    });
    megaWrap.addEventListener("pointerleave", function () {
      if (!pinned && !megaWrap.contains(document.activeElement)) closeTimer = setTimeout(() => showMenu(false), 150);
    });
    megaWrap.addEventListener("focusout", event => {
      if (!megaWrap.contains(event.relatedTarget)) showMenu(false);
    });
    megaWrap.addEventListener("keydown", event => {
      if (event.key === "Escape") { showMenu(false); trigger.focus(); }
      if (event.key === "ArrowDown" && event.target === trigger) {
        event.preventDefault();
        showMenu(true);
        megaWrap.querySelector(".mega-item").focus();
      }
    });
    document.addEventListener("pointerdown", event => {
      if (!megaWrap.contains(event.target)) showMenu(false);
    });
  }


  /* ---------- Mobile drawer ---------- */
  var openBtn = document.querySelector("[data-drawer-open]");
  var closeBtn = document.querySelector("[data-drawer-close]");
  var backdrop = document.querySelector(".drawer-backdrop");
  function setDrawer(open) {
    var drawer = document.querySelector(".drawer");
    if (!drawer) return;
    var wasOpen = document.body.classList.contains("drawer-open");
    document.body.classList.toggle("drawer-open", open);
    drawer.inert = !open;
    if (!open && drawerServices) showServices(false);
    if (open && closeBtn) closeBtn.focus();
    if (!open && wasOpen && openBtn) openBtn.focus();
    if (openBtn) openBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Tab" || !document.body.classList.contains("drawer-open")) return;
    const links = Array.from(document.querySelectorAll(".drawer a, .drawer button")).filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
    const first = links[0], last = links[links.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  if (openBtn) openBtn.addEventListener("click", function () { setDrawer(true); });
  if (closeBtn) closeBtn.addEventListener("click", function () { setDrawer(false); });
  window.addEventListener("resize", function () {
    if (openBtn && document.body.classList.contains("drawer-open") && !openBtn.getClientRects().length) setDrawer(false);
  });
  if (backdrop) backdrop.addEventListener("click", function () { setDrawer(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setDrawer(false);
  });

  // Expandable services list inside the drawer
  var drawerServicesBtn = document.querySelector("[data-drawer-services]");
  var drawerServices = document.querySelector(".drawer-services");
  function showServices(open) {
    drawerServices.classList.toggle("open", open);
    drawerServices.closest("nav").classList.toggle("in-services", open);
    drawerServices.inert = !open;
    drawerServicesBtn.setAttribute("aria-expanded", String(open));
    drawerServices.closest("nav").scrollTop = 0;
  }
  if (drawerServicesBtn && drawerServices) {
    const back = drawerServices.querySelector(".menu-back");
    showServices(false);
    drawerServicesBtn.addEventListener("click", () => { showServices(true); back.focus(); });
    back.addEventListener("click", () => { showServices(false); drawerServicesBtn.focus(); });
    drawerServices.addEventListener("click", event => { if (event.target.closest("a")) setDrawer(false); });
  }

  /* ---------- FAQ accordion (single-open, collapsible) ---------- */
  document.querySelectorAll(".faq-list").forEach(function (list) {
    var items = list.querySelectorAll(".faq-item");
    items.forEach(function (item) {
      var q = item.querySelector(".faq-q");
      var a = item.querySelector(".faq-a");
      if (!q || !a) return;
      q.addEventListener("click", function () {
        var isOpen = item.classList.contains("open");
        items.forEach(function (other) {
          other.classList.remove("open");
          var oa = other.querySelector(".faq-a");
          if (oa) oa.style.maxHeight = "0px";
          var oq = other.querySelector(".faq-q");
          if (oq) oq.setAttribute("aria-expanded", "false");
        });
        if (!isOpen) {
          item.classList.add("open");
          a.style.maxHeight = a.scrollHeight + "px";
          q.setAttribute("aria-expanded", "true");
        }
      });
    });
  });

  /* Run one entrance when a section reaches the viewport. */
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if ("IntersectionObserver" in window && !reducedMotion.matches) {
    const entrances = document.querySelectorAll([
      ".reveal", ".studio-grid article", ".studio-feature", ".studio-start",
      ".article-photo", ".related-card", ".contact-side", ".price-grid article"
    ].join(", "));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("motion-arrived");
        observer.unobserve(entry.target);
      }
    });
    entrances.forEach(element => observer.observe(element));
  }

  /* ---------- Count-up stats ---------- */
  var countEls = document.querySelectorAll("[data-count-to]");
  function formatCount(el, v) {
    var dec = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var s = v.toFixed(dec);
    if (el.hasAttribute("data-comma")) {
      var parts = s.split(".");
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      s = parts.join(".");
    }
    return (el.getAttribute("data-prefix") || "") + s + (el.getAttribute("data-suffix") || "");
  }
  function animateCount(el) {
    var end = parseFloat(el.getAttribute("data-count-to")) || 0;
    var duration = 1400;
    var start = null;
    function tick(ts) {
      if (start === null) start = ts;
      var p = reducedMotion.matches ? 1 : Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
      el.textContent = formatCount(el, eased * end);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window && countEls.length) {
    var countObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCount(entry.target);
            countObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "-60px 0px" }
    );
    countEls.forEach(function (el) { countObserver.observe(el); });
  } else {
    countEls.forEach(function (el) {
      el.textContent = formatCount(el, parseFloat(el.getAttribute("data-count-to")) || 0);
    });
  }

  /* ---------- Contact forms (Formspree) ---------- */
  function setFieldError(field, message) {
    var wrap = field.closest(".form-field");
    if (!wrap) return;
    wrap.classList.toggle("invalid", !!message);
    var err = wrap.querySelector(".field-error");
    if (err && message) err.textContent = message;
  }

  function validateForm(form) {
    var ok = true;
    var name = form.querySelector('[name="name"]');
    var email = form.querySelector('[name="email"]');
    var message = form.querySelector('[name="message"]');
    if (name) {
      var bad = name.value.trim().length < 2;
      setFieldError(name, bad ? "Please enter your name" : "");
      if (bad) ok = false;
    }
    if (email) {
      var badEmail = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
      setFieldError(email, badEmail ? "Please enter a valid email" : "");
      if (badEmail) ok = false;
    }
    if (message) {
      var badMsg = message.value.trim().length < 10;
      setFieldError(message, badMsg ? "Tell us a little more (at least 10 characters)" : "");
      if (badMsg) ok = false;
    }
    return ok;
  }

  function openSuccessModal() {
    var modal = document.getElementById("success-modal");
    if (modal) modal.classList.add("open");
  }
  var successModal = document.getElementById("success-modal");
  if (successModal) {
    successModal.addEventListener("click", function (e) {
      if (e.target === successModal) successModal.classList.remove("open");
    });
    successModal.querySelectorAll("[data-modal-close]").forEach(function (btn) {
      btn.addEventListener("click", function () { successModal.classList.remove("open"); });
    });
  }

  document.querySelectorAll("form[data-contact-form]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validateForm(form)) {
        var firstBad = form.querySelector(".form-field.invalid input, .form-field.invalid textarea");
        if (firstBad) firstBad.focus();
        return;
      }

      var submitBtn = form.querySelector('button[type="submit"]');
      var btnLabel = submitBtn ? submitBtn.innerHTML : "";
      var errorBanner = form.querySelector(".form-error-banner");
      if (errorBanner) errorBanner.classList.remove("show");
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending…';
      }

      var fd = new FormData(form);
      var body = new URLSearchParams();
      body.set("name", (fd.get("name") || "").toString().trim());
      body.set("email", (fd.get("email") || "").toString().trim());
      body.set("company", (fd.get("company") || "").toString().trim() || "—");
      body.set("phone", (fd.get("phone") || "").toString().trim() || "—");
      body.set("service", (fd.get("service") || "").toString() || "Not specified");
      body.set("budget", (fd.get("budget") || "").toString() || "Not specified");
      body.set("message", (fd.get("message") || "").toString().trim());
      body.set("source", form.getAttribute("data-source") || "website");
      body.set("landing_path", landingPage);
      body.set("page", window.location.href);
      body.set("_subject", "New lead from " + body.get("name") + " — Synaptro.AI");

      fetch(FORMSPREE_URL, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: body,
      })
        .then(function (res) {
          if (!res.ok) throw new Error("Form submission failed (" + res.status + ")");
          track("generate_lead", { form_source: form.getAttribute("data-source") || "website" });
          form.reset();
          openSuccessModal();
        })
        .catch(function (err) {
          console.error("Lead submission failed:", err);
          if (errorBanner) {
            errorBanner.textContent =
              "Something went wrong sending your message. Please email us directly at " + SITE_EMAIL + ".";
            errorBanner.classList.add("show");
          }
        })
        .then(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = btnLabel;
          }
        });
    });
  });

  /* ---------- Contact page brief: progress, summary, starters ---------- */
  document.querySelectorAll("form[data-cx-form]").forEach(function (form) {
    var progress = form.querySelector("[data-cx-progress]");
    var summary = form.querySelector("[data-cx-summary]");
    var summaryDefault = summary ? summary.textContent : "";
    var message = form.querySelector('[name="message"]');
    var nameEl = form.querySelector('[name="name"]');
    var emailEl = form.querySelector('[name="email"]');

    function refresh() {
      var service = form.querySelector('[name="service"]:checked');
      var budget = form.querySelector('[name="budget"]:checked');
      var done = {
        service: !!service,
        budget: !!budget,
        message: !!message && message.value.trim().length >= 10,
        details: !!nameEl && nameEl.value.trim().length >= 2 && !!emailEl && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailEl.value.trim()),
      };
      var count = 0;
      form.querySelectorAll("[data-cx-block]").forEach(function (block) {
        var ok = !!done[block.getAttribute("data-cx-block")];
        block.classList.toggle("is-done", ok);
        if (ok) count++;
      });
      if (progress) progress.style.width = (count / 4) * 100 + "%";
      if (summary) {
        var parts = [];
        if (service) parts.push(service.getAttribute("data-short") || service.value);
        if (budget && budget.value !== "Not sure yet") parts.push(budget.value);
        summary.textContent = parts.length ? parts.join(" · ") : summaryDefault;
      }
    }
    function grow() {
      if (!message) return;
      message.style.height = "auto";
      message.style.height = message.scrollHeight + 2 + "px";
    }

    form.addEventListener("input", function (e) {
      refresh();
      if (e.target === message) grow();
      // clear a field's error as soon as the visitor starts fixing it
      var wrap = e.target.closest && e.target.closest(".form-field.invalid");
      if (wrap) wrap.classList.remove("invalid");
    });
    form.addEventListener("change", refresh);
    form.addEventListener("reset", function () { setTimeout(function () { refresh(); grow(); }, 0); });

    form.querySelectorAll("[data-cx-starter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!message) return;
        var starter = btn.getAttribute("data-cx-starter");
        var isStarter = Array.prototype.some.call(form.querySelectorAll("[data-cx-starter]"), function (b) {
          return b.getAttribute("data-cx-starter") === message.value;
        });
        if (!message.value.trim() || isStarter) message.value = starter;
        message.focus();
        message.setSelectionRange(message.value.length, message.value.length);
        refresh(); grow();
      });
    });

    // Deep links: /contact/?service=<value> or ?interest=<demo name>
    try {
      var params = new URLSearchParams(window.location.search);
      var wanted = params.get("service");
      var interest = params.get("interest");
      if (interest && !wanted) wanted = "Automation & AI Agents";
      if (wanted) {
        form.querySelectorAll('[name="service"]').forEach(function (r) { if (r.value === wanted) r.checked = true; });
      }
      if (interest && message && !message.value) {
        const goal = params.get("goal");
        message.value = "I would like a scoped quote for " + interest.slice(0, 80) + "." + (goal ? "\nWe would like to measure: " + goal.slice(0, 120) + "." : "") + "\nOur current process: ";
      }
    } catch (e) { /* older browsers: no prefill */ }
    refresh(); grow();
  });

  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var label = btn.querySelector("[data-copy-label]") || btn;
      var original = label.textContent;
      var done = function () {
        btn.classList.add("copied");
        label.textContent = "Copied";
        setTimeout(function () { btn.classList.remove("copied"); label.textContent = original; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(btn.getAttribute("data-copy")).then(done, function () {});
      }
    });
  });

  /* ---------- Smooth scrolling (Lenis, self-hosted) ----------
     Mouse-wheel scrolling glides with inertia. Touch devices keep their
     native scrolling, and visitors who prefer reduced motion get none of it.
     The library is loaded on demand so no HTML page needs to change. */
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (finePointer && !reducedMotion.matches) {
    var lenisScript = document.createElement("script");
    lenisScript.src = "/js/lenis.min.js";
    lenisScript.async = true;
    lenisScript.onload = function () {
      if (typeof window.Lenis !== "function") return;
      var lenis = new window.Lenis({
        lerp: 0.09,
        wheelMultiplier: 1,
        smoothWheel: true,
        anchors: true,
        autoRaf: true,
        // Leave overlays and anything with its own scrollbar to the browser.
        prevent: function (node) {
          if (!(node instanceof Element) || node === document.documentElement || node === document.body) return false;
          if (node.matches(".dm-overlay, .drawer, .drawer-backdrop, .modal-overlay, #success-modal")) return true;
          var overflowY = getComputedStyle(node).overflowY;
          return (overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight + 1;
        },
      });
      window.synaptroScroll = lenis;
      // Pause page scrolling while a drawer or modal locks the body.
      var syncLock = function () {
        var locked = document.body.classList.contains("drawer-open") || document.body.classList.contains("dm-lock");
        if (locked) lenis.stop(); else lenis.start();
      };
      new MutationObserver(syncLock).observe(document.body, { attributes: true, attributeFilter: ["class"] });
      syncLock();
    };
    document.head.appendChild(lenisScript);
  }

  /* ---------- Footer year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
