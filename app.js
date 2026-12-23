(() => {
  "use strict";

  const BEGIN_EVENT = "wedding:begin";
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function getScrollPastIntro() {
    const intro = document.getElementById("intro");
    return Math.max(0, window.scrollY - (intro?.offsetHeight ?? 0));
  }

  /* ── 1. Scroll Progress Bar ──────────────────────────────────────────── */
  function initScrollProgress() {
    const bar = document.getElementById("scroll-progress-bar");
    if (!bar) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${maxScroll > 0 ? window.scrollY / maxScroll : 0})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
  }

  /* ── 2. Intro Curtain Reveal ─────────────────────────────────────────── */
  function initIntroReveal() {
    const root = document.documentElement;
    if (root.dataset.intro !== "done") {
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      window.scrollTo({ top: 0, behavior: "instant" });
      root.dataset.intro = "open";
    }

    const btn = document.getElementById("explore-btn");
    const intro = document.getElementById("intro");
    if (!btn || !intro) return;

    btn.addEventListener("click", () => {
      window.dispatchEvent(new Event(BEGIN_EVENT));
      root.dataset.revealed = "";
      root.dataset.intro = "lifting";

      const introHeight = intro.offsetHeight;
      const finish = () => {
        if (window.scrollY < introHeight - 2) return;
        window.removeEventListener("scroll", finish);
        window.removeEventListener("scrollend", finish);
        root.dataset.intro = "done";
        window.scrollTo({
          top: Math.max(0, window.scrollY - introHeight),
          behavior: "instant"
        });
      };

      window.addEventListener("scroll", finish, { passive: true });
      window.addEventListener("scrollend", finish);
      window.scrollTo({
        top: introHeight,
        behavior: reducedMotion() ? "instant" : "smooth"
      });
      finish();
    });
  }

  /* ── 3. Hero Parallax & Scroll Dim ───────────────────────────────────── */
  function initHeroScrollEffects() {
    const parallax = document.getElementById("hero-parallax");
    const dim = document.getElementById("scroll-dim");

    if (parallax && !reducedMotion()) {
      const speed = -0.25;
      const fadeOver = 0.6;
      const maxShift = 80;
      let raf = 0;

      const update = () => {
        raf = 0;
        const y = getScrollPastIntro();
        if (y > 1.5 * window.innerHeight) return;
        const shift = Math.max(-maxShift, Math.min(maxShift, y * speed));
        parallax.style.transform = `translate3d(0, ${shift}px, 0)`;
        parallax.style.opacity = String(Math.max(0, 1 - y / (window.innerHeight * fadeOver)));
      };
      const onScroll = () => {
        if (!raf) raf = requestAnimationFrame(update);
      };

      update();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    if (dim) {
      const maxOpacity = 0.45;
      let raf = 0;

      const update = () => {
        raf = 0;
        const progress = Math.min(1, Math.max(0, getScrollPastIntro() / window.innerHeight));
        dim.style.opacity = String(progress * maxOpacity);
      };
      const onScroll = () => {
        if (!raf) raf = requestAnimationFrame(update);
      };

      update();
      window.addEventListener("scroll", onScroll, { passive: true });
    }
  }

  /* ── 4. Intersection Reveal ──────────────────────────────────────────── */
  function initReveals() {
    const els = document.querySelectorAll(".reveal, .reveal-image");
    if (!els.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -5% 0px" }
    );

    els.forEach((el) => observer.observe(el));
  }

  /* ── 5. Tap Blessings (Pointerdown Rice & Petals Burst) ──────────────── */
  function initTapBlessings() {
    if (reducedMotion()) return;

    const riceColors = ["#F2C94C", "#E9B83A", "#F6D77A", "#E2C887"];
    const petalColors = ["#1B6B53", "#2D8A6D", "#F29F27", "#F7B733", "#FAF7F0", "#E88D72"];

    const canvas = document.createElement("canvas");
    Object.assign(canvas.style, {
      position: "fixed",
      inset: "0",
      width: "100%",
      height: "100%",
      pointerEvents: "none",
      zIndex: "80"
    });
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let particles = [];
    let raf = 0;

    const drawParticle = (p, alpha) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      if (p.kind === "rice") {
        ctx.ellipse(0, 0, p.size, 0.42 * p.size, 0, 0, Math.PI * 2);
      } else {
        const s = p.size;
        ctx.moveTo(0, -s);
        ctx.bezierCurveTo(0.75 * s, -0.55 * s, 0.6 * s, 0.55 * s, 0, s);
        ctx.bezierCurveTo(-0.6 * s, 0.55 * s, -0.75 * s, -0.55 * s, 0, -s);
      }
      ctx.fill();

      if (p.kind === "petal") {
        ctx.globalAlpha = 0.25 * alpha;
        ctx.strokeStyle = "#0B2B22";
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(0, -0.7 * p.size);
        ctx.lineTo(0, 0.7 * p.size);
        ctx.stroke();
      }
      ctx.restore();
    };

    const tick = (now) => {
      ctx.clearRect(0, 0, width, height);
      particles = particles.filter((p) => now - p.born < p.life && p.y < height + 30);

      for (const p of particles) {
        const age = now - p.born;
        p.vy += p.kind === "rice" ? 0.22 : 0.07;
        p.vx *= p.kind === "rice" ? 0.985 : 0.97;
        p.vy = Math.min(p.vy, p.kind === "rice" ? 9 : 2.2);
        p.x += p.vx + (p.kind === "petal" ? 0.7 * Math.sin(age / 220 + p.sway) : 0);
        p.y += p.vy;
        p.rot += p.vr;
        drawParticle(p, Math.min(1, (p.life - age) / 350));
      }

      raf = particles.length ? requestAnimationFrame(tick) : 0;
    };

    const spawnBurst = (x, y) => {
      const now = performance.now();
      const mobile = width < 640;
      const riceCount = mobile ? 16 : 22;
      const petalCount = mobile ? 11 : 14;

      for (let i = 0; i < riceCount + petalCount; i++) {
        const isPetal = i >= riceCount;
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
        const speed = (isPetal ? 2.2 : 3.2) + Math.random() * (isPetal ? 2.6 : 4);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * (isPetal ? 0.12 : 0.3),
          size: isPetal ? 7 + 5 * Math.random() : 2.8 + 1.4 * Math.random(),
          color: isPetal
            ? petalColors[Math.floor(Math.random() * petalColors.length)]
            : Math.random() < 0.12
              ? "#144D3D"
              : riceColors[Math.floor(Math.random() * riceColors.length)],
          kind: isPetal ? "petal" : "rice",
          born: now,
          life: isPetal ? 1700 + 700 * Math.random() : 1100 + 500 * Math.random(),
          sway: Math.random() * Math.PI * 2
        });
      }

      if (particles.length > 420) particles = particles.slice(-420);
      if (!raf) raf = requestAnimationFrame(tick);
    };

    window.addEventListener(
      "pointerdown",
      (e) => {
        if (e.isPrimary && !(e.button > 0)) {
          spawnBurst(e.clientX, e.clientY);
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", resize);
  }

  /* ── 6. Countdown Timer ──────────────────────────────────────────────── */
  function initCountdown() {
    const container = document.getElementById("countdown-timer");
    if (!container) return;

    const targetMs = Date.parse(container.dataset.target);
    const endMs = Date.parse(container.dataset.end);
    const unitEls = {
      days: container.querySelector('[data-unit="days"]'),
      hours: container.querySelector('[data-unit="hours"]'),
      minutes: container.querySelector('[data-unit="minutes"]'),
      seconds: container.querySelector('[data-unit="seconds"]')
    };

    const renderPhase = (text) => {
      container.innerHTML = `<p class="t-lead text-2xl text-gold-muted">${text}</p>`;
    };

    const update = () => {
      const now = Date.now();
      if (now >= endMs) {
        renderPhase("Thank you for celebrating with us.");
        return false;
      }
      if (now >= targetMs) {
        renderPhase("The celebrations have begun.");
        return false;
      }

      const diff = Math.floor((targetMs - now) / 1000);
      const parts = {
        days: String(Math.floor(diff / 86400)).padStart(2, "0"),
        hours: String(Math.floor(diff / 3600) % 24).padStart(2, "0"),
        minutes: String(Math.floor(diff / 60) % 60).padStart(2, "0"),
        seconds: String(diff % 60).padStart(2, "0")
      };

      for (const [key, val] of Object.entries(parts)) {
        const el = unitEls[key];
        if (!el || el.textContent === val) continue;
        el.textContent = val;
        el.classList.remove("digit-in");
        void el.offsetWidth;
        el.classList.add("digit-in");
      }
      return true;
    };

    if (update()) {
      const id = setInterval(() => {
        if (!update()) clearInterval(id);
      }, 1000);
    }
  }

  /* ── 7. Add To Calendar Menus ────────────────────────────────────────── */
  function initCalendars() {
    const formatIcsDate = (iso) =>
      new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

    const escapeIcs = (str) =>
      String(str || "")
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, "\\n")
        .replace(/([,;])/g, "\\$1");

    document.querySelectorAll("[data-calendar]").forEach((host) => {
      const { uid, title, start, end, location, description } = host.dataset;
      let open = false;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-haspopup", "menu");
      btn.className =
        "inline-flex min-h-11 items-center gap-2 border-b border-gold/60 text-sm font-medium text-maroon transition-colors duration-300 hover:border-maroon";
      btn.innerHTML = `<svg aria-hidden="true" viewBox="0 0 16 16" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="2" y="3" width="12" height="11" rx="1"></rect><path d="M2 6.5h12M5 1.5v3M11 1.5v3"></path></svg>Add to calendar`;

      const menu = document.createElement("div");
      menu.setAttribute("role", "menu");
      menu.hidden = true;
      menu.className =
        "fade-in absolute left-0 top-full z-20 mt-2 min-w-48 border border-gold/30 bg-ivory py-1 shadow-[0_12px_30px_-12px_rgba(11,43,34,0.35)]";

      const params = new URLSearchParams({
        action: "TEMPLATE",
        text: title,
        dates: `${formatIcsDate(start)}/${formatIcsDate(end)}`,
        details: description || "",
        location: location || ""
      });

      const googleLink = document.createElement("a");
      googleLink.setAttribute("role", "menuitem");
      googleLink.href = `https://calendar.google.com/calendar/render?${params}`;
      googleLink.target = "_blank";
      googleLink.rel = "noopener noreferrer";
      googleLink.className = "block px-4 py-3 text-sm hover:bg-ivory-deep text-left";
      googleLink.textContent = "Google Calendar";

      const icsBtn = document.createElement("button");
      icsBtn.setAttribute("role", "menuitem");
      icsBtn.type = "button";
      icsBtn.className = "block w-full px-4 py-3 text-left text-sm hover:bg-ivory-deep";
      icsBtn.textContent = "Apple / Outlook (.ics)";

      const setOpen = (next) => {
        open = next;
        btn.setAttribute("aria-expanded", String(open));
        menu.hidden = !open;
      };

      googleLink.addEventListener("click", () => setOpen(false));
      icsBtn.addEventListener("click", () => {
        const icsLines = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//Wedding Invitation//EN",
          "CALSCALE:GREGORIAN",
          "METHOD:PUBLISH",
          "BEGIN:VEVENT",
          `UID:${uid}`,
          `DTSTAMP:${formatIcsDate(new Date().toISOString())}`,
          `DTSTART:${formatIcsDate(start)}`,
          `DTEND:${formatIcsDate(end)}`,
          `SUMMARY:${escapeIcs(title)}`,
          location ? `LOCATION:${escapeIcs(location)}` : "",
          description ? `DESCRIPTION:${escapeIcs(description)}` : "",
          "END:VEVENT",
          "END:VCALENDAR"
        ]
          .filter(Boolean)
          .join("\r\n");

        const blobUrl = URL.createObjectURL(
          new Blob([icsLines], { type: "text/calendar;charset=utf-8" })
        );
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = `${uid}.ics`;
        a.click();
        URL.revokeObjectURL(blobUrl);
        setOpen(false);
      });

      btn.addEventListener("click", () => setOpen(!open));

      document.addEventListener("mousedown", (e) => {
        if (open && !host.contains(e.target)) setOpen(false);
      });
      document.addEventListener("keydown", (e) => {
        if (open && e.key === "Escape") setOpen(false);
      });

      menu.append(googleLink, icsBtn);
      host.append(btn, menu);
    });
  }

  /* ── 8. Gallery Lightbox ─────────────────────────────────────────────── */
  function initGallery() {
    const buttons = Array.from(document.querySelectorAll("[data-gallery-index]"));
    if (!buttons.length) return;

    const images = buttons.map((btn) => {
      const img = btn.querySelector("img");
      return { src: img.getAttribute("src"), alt: img.getAttribute("alt") || "" };
    });

    let activeIndex = null;
    let triggerEl = null;
    let touchStartX = null;
    let prevBodyOverflow = "";
    let lightboxEl = null;

    const close = () => {
      if (lightboxEl) {
        lightboxEl.remove();
        lightboxEl = null;
      }
      activeIndex = null;
      document.body.style.overflow = prevBodyOverflow;
      document.removeEventListener("keydown", onKeyDown);
      triggerEl?.focus();
    };

    const step = (delta) => {
      if (activeIndex === null) return;
      activeIndex = (activeIndex + delta + images.length) % images.length;
      render();
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "Tab" && lightboxEl) {
        const focusables = lightboxEl.querySelectorAll("button");
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const render = () => {
      const item = images[activeIndex];
      if (!lightboxEl) {
        lightboxEl = document.createElement("div");
        lightboxEl.setAttribute("data-lightbox", "true");
        lightboxEl.setAttribute("role", "dialog");
        lightboxEl.setAttribute("aria-modal", "true");
        lightboxEl.className =
          "fade-in fixed inset-0 z-[60] flex items-center justify-center bg-burgundy/95 p-4 backdrop-blur-sm sm:p-10";

        lightboxEl.addEventListener("click", (e) => {
          if (e.target === lightboxEl) close();
        });
        lightboxEl.addEventListener("touchstart", (e) => {
          touchStartX = e.touches[0].clientX;
        });
        lightboxEl.addEventListener("touchend", (e) => {
          if (touchStartX === null) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
          touchStartX = null;
        });

        lightboxEl.innerHTML = `
          <figure class="fade-in relative h-[min(80svh,52rem)] w-full max-w-5xl">
            <img class="h-full w-full object-contain" alt="" />
            <figcaption class="sr-only"></figcaption>
          </figure>
          <p class="t-label absolute bottom-6 left-1/2 -translate-x-1/2 text-[10px] text-gold-muted" data-counter></p>
          <button type="button" data-close aria-label="Close gallery" class="absolute right-3 top-3 flex h-12 w-12 items-center justify-center text-ivory hover:text-gold">
            <svg aria-hidden="true" viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M6 6l12 12M18 6L6 18"></path></svg>
          </button>
          <button type="button" data-prev aria-label="Previous photo" class="absolute left-1 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center text-ivory hover:text-gold sm:left-4">
            <svg aria-hidden="true" viewBox="0 0 24 24" class="h-7 w-7" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M15 5l-7 7 7 7"></path></svg>
          </button>
          <button type="button" data-next aria-label="Next photo" class="absolute right-1 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center text-ivory hover:text-gold sm:right-4">
            <svg aria-hidden="true" viewBox="0 0 24 24" class="h-7 w-7" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M9 5l7 7-7 7"></path></svg>
          </button>
        `;

        lightboxEl.querySelector("[data-close]").addEventListener("click", close);
        lightboxEl.querySelector("[data-prev]").addEventListener("click", () => step(-1));
        lightboxEl.querySelector("[data-next]").addEventListener("click", () => step(1));

        document.body.appendChild(lightboxEl);
        lightboxEl.querySelector("[data-close]").focus();
      }

      lightboxEl.setAttribute("aria-label", `Photo ${activeIndex + 1} of ${images.length}`);
      const img = lightboxEl.querySelector("img");
      img.src = item.src;
      img.alt = item.alt;
      lightboxEl.querySelector("figcaption").textContent = item.alt;
      lightboxEl.querySelector("[data-counter]").textContent = `${activeIndex + 1} / ${images.length}`;
    };

    buttons.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        triggerEl = btn;
        activeIndex = idx;
        prevBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", onKeyDown);
        render();
      });
    });
  }

  /* ── 9. RSVP Form ────────────────────────────────────────────────────── */
  function initRsvp() {
    const STORAGE_KEY = "rsvp-submitted";
    const card = document.getElementById("rsvp-card");
    const form = document.getElementById("rsvp-form");
    if (!card || !form) return;

    const banner = document.getElementById("rsvp-previous-banner");
    const nameInput = document.getElementById("rsvp-name");
    const guestsWrap = document.getElementById("rsvp-guests-wrap");
    const guestsSelect = document.getElementById("rsvp-guests");
    const messageInput = document.getElementById("rsvp-message");
    const alertBox = document.getElementById("rsvp-alert");
    const submitBtn = document.getElementById("rsvp-submit");

    const errEls = {
      name: document.getElementById("rsvp-name-err"),
      attending: document.getElementById("rsvp-attending-err"),
      guests: document.getElementById("rsvp-guests-err"),
      message: document.getElementById("rsvp-message-err")
    };

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.name) {
          banner.hidden = false;
          banner.innerHTML = "";
          banner.append("You've already replied as ");
          const strong = document.createElement("strong");
          strong.className = "font-medium text-ink";
          strong.textContent = parsed.name;
          banner.append(strong, ". Submit again only to update your response.");
        }
      }
    } catch {
      // Ignore storage read errors
    }

    form.querySelectorAll('input[name="attending"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        guestsWrap.hidden = radio.value !== "yes";
      });
    });

    const setErrors = (errors) => {
      for (const [field, el] of Object.entries(errEls)) {
        const msg = errors[field] || "";
        el.textContent = msg;
        el.hidden = !msg;
      }
      nameInput.setAttribute("aria-invalid", String(Boolean(errors.name)));
      guestsSelect.setAttribute("aria-invalid", String(Boolean(errors.guests)));
      messageInput.setAttribute("aria-invalid", String(Boolean(errors.message)));
    };

    const showSuccess = (name, attending) => {
      const wrap = document.createElement("div");
      wrap.tabIndex = -1;
      wrap.setAttribute("role", "status");
      wrap.className = "fade-in py-10 text-center outline-none";

      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("viewBox", "0 0 48 48");
      svg.setAttribute("class", "mx-auto h-14 w-14 text-gold");
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-width", "1.4");
      svg.innerHTML = `
        <circle cx="24" cy="24" r="22" pathLength="1" class="draw-line"></circle>
        <path d="M15 24.5l6 6 12-13" pathLength="1" class="draw-line" style="--d:400ms"></path>
      `;

      const heading = document.createElement("h3");
      heading.className = "t-h3 mt-6";
      heading.textContent = `Thank you, ${name}`;

      const note = document.createElement("p");
      note.className = "mt-3 text-ink-muted";
      note.textContent =
        attending === "yes"
          ? "We can't wait to celebrate with you."
          : "You'll be missed — thank you for letting us know.";

      wrap.append(svg, heading, note);
      card.replaceChildren(wrap);
      wrap.focus();
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (form.getAttribute("aria-busy") === "true") return;

      const data = Object.fromEntries(new FormData(form));
      const cleanName = typeof data.name === "string" ? data.name.trim().replace(/\s+/g, " ") : "";
      const attending = data.attending;
      const cleanMessage = typeof data.message === "string" ? data.message.trim() : "";
      const guests = Number(data.guests ?? 1);
      const errors = {};

      if (cleanName.length < 2) errors.name = "Please enter your name.";
      else if (cleanName.length > 80) errors.name = "Please keep your name under 80 characters.";

      if (attending !== "yes" && attending !== "no") {
        errors.attending = "Please let us know if you can attend.";
      }

      if (attending === "yes" && (!Number.isInteger(guests) || guests < 1 || guests > 6)) {
        errors.guests = "Please choose between 1 and 6 guests.";
      }

      if (cleanMessage.length > 500) {
        errors.message = "Please keep your wishes under 500 characters.";
      }

      if (Object.keys(errors).length) {
        setErrors(errors);
        const firstField = Object.keys(errors)[0];
        form.querySelector(`[name="${firstField}"]`)?.focus();
        return;
      }

      setErrors({});
      alertBox.hidden = true;
      form.setAttribute("aria-busy", "true");
      submitBtn.disabled = true;
      submitBtn.innerHTML = `
        <svg aria-hidden="true" viewBox="0 0 24 24" class="h-4 w-4 animate-spin" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 3a9 9 0 1 0 9 9"></path>
        </svg>Sending…
      `;

      const record = {
        name: cleanName,
        attending,
        guests: attending === "yes" ? guests : 0,
        message: cleanMessage
      };

      setTimeout(() => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ name: record.name, attending: record.attending }));
        } catch {
          // Ignore storage write errors
        }
        showSuccess(record.name, record.attending);
      }, 300);
    });
  }

  /* ── 10. Akshantalu Shower ───────────────────────────────────────────── */
  function initAkshantalu() {
    const btn = document.getElementById("akshantalu-btn");
    const status = document.getElementById("akshantalu-status");
    if (!btn || !status) return;

    const palette = ["#F3E3B5", "#E9C46A", "#FAF7F0", "#D2E2D8", "#C59B43"];
    let active = false;

    btn.addEventListener("click", () => {
      status.textContent = "Your blessings have reached the couple.";
      if (active || reducedMotion()) return;

      active = true;
      const canvas = document.createElement("canvas");
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;

      Object.assign(canvas.style, {
        position: "fixed",
        inset: "0",
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: "70"
      });
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);

      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);

      const particles = Array.from({ length: width < 640 ? 45 : 80 }, () => {
        const isPetal = Math.random() < 0.35;
        return {
          x: Math.random() * width,
          y: -20 - Math.random() * height * 0.5,
          vx: (Math.random() - 0.5) * 0.6,
          vy: 1.4 + 2.2 * Math.random(),
          r: isPetal ? 4 + 3 * Math.random() : 1.6 + 1.2 * Math.random(),
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.08,
          color: isPetal
            ? palette[3 + Math.floor(2 * Math.random())]
            : palette[Math.floor(3 * Math.random())],
          petal: isPetal
        };
      });

      const start = performance.now();
      const tick = (now) => {
        const elapsed = now - start;
        ctx.clearRect(0, 0, width, height);
        ctx.globalAlpha = Math.min(1, Math.max(0, (3200 - elapsed) / 600));

        for (const p of particles) {
          p.vy += 0.025;
          p.x += p.vx + Math.sin((elapsed + 400 * p.rot) / 500) * (p.petal ? 0.6 : 0.2);
          p.y += p.vy;
          p.rot += p.vr;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.petal ? 0.55 * p.r : 0.45 * p.r, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (elapsed < 3200) {
          requestAnimationFrame(tick);
        } else {
          canvas.remove();
          active = false;
        }
      };

      requestAnimationFrame(tick);
    });
  }

  /* ── 11. Floating Music Dock ─────────────────────────────────────────── */
  function initFloatingDock() {
    const dock = document.getElementById("floating-dock");
    const audio = document.getElementById("bg-music");
    const toggle = document.getElementById("music-toggle");
    const iconSvg = document.getElementById("music-icon-svg");
    const statusEl = document.getElementById("music-status");
    if (!dock || !audio || !toggle || !iconSvg || !statusEl) return;
    audio.loop = true;

    let scrolledPast = false;
    let began = false;
    let playing = false;

    const renderDockVisibility = () => {
      const visible = began || scrolledPast;
      dock.classList.toggle("translate-y-0", visible);
      dock.classList.toggle("opacity-100", visible);
      dock.classList.toggle("pointer-events-none", !visible);
      dock.classList.toggle("translate-y-4", !visible);
      dock.classList.toggle("opacity-0", !visible);
      toggle.tabIndex = visible ? 0 : -1;
    };

    const renderIcon = () => {
      toggle.setAttribute("aria-pressed", String(playing));
      toggle.setAttribute(
        "aria-label",
        playing ? "Mute Wedding instrumental" : "Unmute Wedding instrumental"
      );
      iconSvg.innerHTML = playing
        ? `<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" fill-opacity="0.15"></path>
           <path d="M15.5 9.2a4 4 0 0 1 0 5.6" class="animate-pulse"></path>
           <path d="M18 6.8a7.5 7.5 0 0 1 0 10.4" class="animate-pulse [animation-delay:300ms]"></path>`
        : `<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" fill-opacity="0.15"></path>
           <path d="M15.5 9.5l5 5M20.5 9.5l-5 5"></path>`;
    };

    const tryPlay = async () => {
      try {
        audio.volume = 0.45;
        await audio.play();
        playing = true;
        statusEl.textContent = "";
        statusEl.hidden = true;
      } catch {
        playing = false;
      }
      renderIcon();
    };

    const onScroll = () => {
      scrolledPast = window.scrollY > 0.6 * window.innerHeight;
      renderDockVisibility();
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener(BEGIN_EVENT, () => {
      began = true;
      renderDockVisibility();
      tryPlay();
    });

    audio.addEventListener("ended", () => {
      audio.currentTime = 0;
      audio.play().catch(() => {
        playing = false;
        renderIcon();
      });
    });

    toggle.addEventListener("click", async () => {
      if (playing) {
        audio.pause();
        playing = false;
        renderIcon();
        return;
      }
      await tryPlay();
      if (audio.paused) {
        statusEl.textContent = "Music couldn't start on this browser.";
        statusEl.hidden = false;
      }
    });
  }

  /* ── Boot ────────────────────────────────────────────────────────────── */
  initScrollProgress();
  initIntroReveal();
  initHeroScrollEffects();
  initReveals();
  initTapBlessings();
  initCountdown();
  initCalendars();
  initGallery();
  initRsvp();
  initAkshantalu();
  initFloatingDock();
})();
