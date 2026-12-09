// Utility
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

function scrollToId(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Header solid on scroll & active nav link highlight
const header = $("#header");
const navLinks = $$(
  '.nav-links a[href^="#"], .mobile-menu a[href^="#"]:not(.btn)'
);
const trackedSections = [
  "home",
  "about",
  "milestones",
  "solutions",
  "projects",
  "contact",
]
  .map((id) => document.getElementById(id))
  .filter(Boolean);

const updateActiveNav = () => {
  const headerH = header ? header.offsetHeight : 72;
  const scrollPos =
    window.scrollY + headerH + Math.min(180, window.innerHeight * 0.25);
  let currentId = trackedSections[0] ? trackedSections[0].id : "home";
  for (const sec of trackedSections) {
    if (sec.offsetTop <= scrollPos) {
      currentId = sec.id;
    }
  }
  if (
    window.innerHeight + window.scrollY >=
    document.documentElement.scrollHeight - 4
  ) {
    const lastSec = trackedSections[trackedSections.length - 1];
    if (lastSec) currentId = lastSec.id;
  }
  navLinks.forEach((link) => {
    const isMatch = link.getAttribute("href") === "#" + currentId;
    link.classList.toggle("active", isMatch);
  });
};

const onScrollHeader = () => {
  if (!header) return;
  if (window.scrollY > 40) header.classList.add("solid");
  else header.classList.remove("solid");
  updateActiveNav();
};
window.addEventListener("scroll", onScrollHeader, { passive: true });
onScrollHeader();

// Mobile menu
function toggleMenu(forceState) {
  const m = $("#mobileMenu");
  const btn = $("#menuToggle");
  if (!m) return;
  const willOpen =
    typeof forceState === "boolean"
      ? forceState
      : !m.classList.contains("open");
  m.classList.toggle("open", willOpen);
  m.inert = !willOpen;
  if (btn) btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") toggleMenu(false);
});
document.addEventListener("click", (e) => {
  const m = $("#mobileMenu");
  if (m && m.classList.contains("open") && header && !header.contains(e.target)) {
    toggleMenu(false);
  }
});

// Tabs
function switchTab(which) {
  const isMission = which === "mission";
  $("#tab-mission").classList.toggle("active", isMission);
  $("#tab-vision").classList.toggle("active", !isMission);
  $("#panel-mission").classList.toggle("active", isMission);
  $("#panel-vision").classList.toggle("active", !isMission);
  $("#tab-mission").setAttribute("aria-selected", isMission ? "true" : "false");
  $("#tab-vision").setAttribute("aria-selected", !isMission ? "true" : "false");
}

// Reveal on scroll (IntersectionObserver)
const prefersReducedMotion =
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const revealEls = $$(".reveal");
if (prefersReducedMotion) {
  revealEls.forEach((el) => el.classList.add("show"));
} else {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("show");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.14 }
  );
  revealEls.forEach((el) => io.observe(el));
}

// Counters on visibility
const counters = $$(".counter");
function animateCounter(el) {
  const to = parseFloat(el.dataset.to || "0");
  const dur = 1600;
  const start = performance.now();
  const prefix = el.dataset.prefix || "";
  const suffix = el.dataset.suffix || "";
  const decimals = el.dataset.decimals ? parseInt(el.dataset.decimals, 10) : 0;

  if (prefersReducedMotion) {
    el.textContent =
      prefix +
      to.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ",") +
      suffix;
    el.dataset.animated = "true";
    return;
  }

  function tick(now) {
    const p = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    const val = to * eased;
    el.textContent =
      prefix +
      val.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ",") +
      suffix;
    if (p < 1) requestAnimationFrame(tick);
    else el.dataset.animated = "true";
  }
  requestAnimationFrame(tick);
}

const ioCount = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        animateCounter(e.target);
        ioCount.unobserve(e.target);
      }
    });
  },
  { threshold: 0.35 }
);
counters.forEach((c) => ioCount.observe(c));

// Pause partners carousel on hover (accessibility)
const track = $("#logoTrack");
if (track) {
  track.addEventListener(
    "mouseenter",
    () => (track.style.animationPlayState = "paused")
  );
  track.addEventListener(
    "mouseleave",
    () => (track.style.animationPlayState = "running")
  );
}

// Contact form handler
async function handleSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const note = document.getElementById("formNote");
  const btn = form.querySelector("button[type='submit']");
  const t =
    typeof translations !== "undefined"
      ? translations[currentLang] || translations.vi
      : {};

  const data = new FormData(form);
  const name = (data.get("name") || "").toString().trim();
  const email = (data.get("email") || "").toString().trim();
  const message = (data.get("message") || "").toString().trim();

  if (!name || !email || !message) {
    note.textContent =
      t.form_err_required || "Vui lòng điền đầy đủ Họ tên, Email và Lời nhắn.";
    note.style.color = "#ffd1d1";
    return;
  }

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailOk) {
    note.textContent = t.form_err_email || "Vui lòng nhập địa chỉ Email hợp lệ.";
    note.style.color = "#ffd1d1";
    return;
  }

  const originalBtnText = btn.textContent;
  btn.textContent = t.form_sending || "Đang gửi...";
  btn.disabled = true;
  note.textContent = "";

  try {
    const response = await fetch("https://formspree.io/f/xldzbnno", {
      method: "POST",
      body: data,
      headers: {
        Accept: "application/json",
      },
    });

    if (response.ok) {
      note.textContent =
        t.form_success || "Gửi thành công! Chúng tôi sẽ liên hệ lại sớm.";
      note.style.color = "#6ee39a";
      form.reset();
    } else {
      const result = await response.json();
      if (Object.hasOwn(result, "errors")) {
        note.textContent = result.errors.map((error) => error.message).join(", ");
      } else {
        note.textContent =
          t.form_err_server || "Có lỗi xảy ra. Vui lòng thử lại sau.";
      }
      note.style.color = "#ffd1d1";
    }
  } catch (error) {
    note.textContent =
      t.form_err_network || "Không thể kết nối. Vui lòng kiểm tra mạng.";
    note.style.color = "#ffd1d1";
  } finally {
    btn.textContent = originalBtnText;
    btn.disabled = false;
  }
}

// Year
const yearEl = $("#year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Tracking visitors to the website
(function () {
  const endpoint = "https://powertrans-tracking.vercel.app/api/visit";
  const params = new URLSearchParams(window.location.search);
  const leadId = params.get("lid") || null;
  const source = params.get("source") || null;

  fetch(endpoint, {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      referrer: document.referrer || null,
      leadId: leadId,
      source: source,
      path: window.location.pathname,
      ts: Date.now(),
    }),
  }).catch(() => {});
})();
