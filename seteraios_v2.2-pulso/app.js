// Sete Raios — page behaviour (menu, reveal, Mensagens de Luz). No dependencies.
(function () {
  "use strict";

  /* ---------- menu ---------- */
  const toggle = document.querySelector(".mobile-toggle");
  const nav = document.querySelector("#navigation");
  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    nav.classList.toggle("open", open);
  }
  toggle.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  const header = document.querySelector("#header");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 24);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // If the 3D scene has not started after a few seconds, show the static hero (logo + gradient).
  setTimeout(() => { const r = document.documentElement; if (!r.classList.contains("gl")) r.classList.add("no-gl"); }, 5000);

  document.querySelector("#year").textContent = new Date().getFullYear();

  /* ---------- reveal on scroll ---------- */
  function watchReveals(root) {
    const items = [...root.querySelectorAll("[data-reveal]:not(.in)")];
    if (!("IntersectionObserver" in window)) { items.forEach((n) => n.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
      const shown = entries.filter((e) => e.isIntersecting);
      shown.forEach((e, i) => {
        e.target.style.setProperty("--d", Math.min(i, 6) * 90 + "ms");
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach((n) => io.observe(n));
  }
  watchReveals(document);

  /* ---------- scroll progress, active section ---------- */
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bar = document.querySelector(".progress i");
  const spyLinks = [...document.querySelectorAll('#navigation a[href^="#"], .dots a')];
  const spySections = [...document.querySelectorAll("main > section[id]")];
  const lead = document.querySelector(".lead[data-words]");
  let words = [];
  if (lead && !reduced) {
    const parts = lead.textContent.trim().split(/\s+/);
    lead.textContent = "";
    parts.forEach((w, i) => { const s = el("span", "w", w); lead.append(s, i < parts.length - 1 ? " " : ""); words.push(s); });
  }
  let ticking = false;
  function onFrame() {
    ticking = false;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    bar.style.transform = "scaleX(" + Math.min(1, scrollY / max).toFixed(4) + ")";
    const mid = innerHeight * 0.45;
    let active = spySections[0];
    for (const s of spySections) if (s.getBoundingClientRect().top <= mid) active = s;
    spyLinks.forEach((a) => a.setAttribute("aria-current", a.getAttribute("href") === "#" + active.id ? "true" : "false"));
    if (words.length) {
      const r = lead.getBoundingClientRect();
      const p = (innerHeight * 0.88 - r.top) / (innerHeight * 0.5 + r.height);
      const n = words.length;
      words.forEach((w, i) => w.style.setProperty("--o", Math.min(1, Math.max(0.2, p * (n + 6) - i)).toFixed(2)));
    }
  }
  const requestTick = () => { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } };
  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", requestTick);
  onFrame();

  /* ---------- services: filter, select, ask on WhatsApp ---------- */
  const WA = "https://wa.me/5594991483393?text=";
  const BASE_MSG = "Olá! Gostaria de informações sobre os atendimentos da Sete Raios.";
  const tabs = [...document.querySelectorAll(".service-tabs button")];
  const rows = [...document.querySelectorAll(".service-list li")];
  const countEl = document.querySelector("#service-count"), waLink = document.querySelector("#service-wa");
  tabs.forEach((t) => t.addEventListener("click", () => {
    tabs.forEach((x) => x.setAttribute("aria-pressed", String(x === t)));
    rows.forEach((li) => { li.hidden = t.dataset.filter !== "all" && li.dataset.group !== t.dataset.filter; if (!li.hidden) li.classList.add("in"); });
  }));
  function updateSelection() {
    const picked = rows.filter((li) => li.querySelector(".service-item").getAttribute("aria-pressed") === "true").map((li) => li.querySelector(".service-name").textContent.trim().replace(/\.$/, ""));
    countEl.textContent = picked.length === 0 ? "Nenhuma terapia selecionada." : picked.length === 1 ? "1 terapia selecionada." : picked.length + " terapias selecionadas.";
    waLink.href = WA + encodeURIComponent(picked.length ? BASE_MSG + " Tenho interesse em: " + picked.join(", ") + "." : BASE_MSG);
    waLink.textContent = picked.length ? "Perguntar sobre a seleção no WhatsApp" : "Perguntar pelo WhatsApp";
  }
  rows.forEach((li) => { const b = li.querySelector(".service-item"); b.addEventListener("click", () => { b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); updateSelection(); }); });

  /* ---------- lightbox (photos and brochure) ---------- */
  const lightbox = document.querySelector("#lightbox"), lbImg = document.querySelector("#lb-img"), lbCount = document.querySelector("#lb-count");
  const shots = [...document.querySelectorAll("[data-lightbox]")].map((node) => ({ node, img: node.querySelector("img") }));
  let lbIndex = 0;
  function showShot(i) {
    lbIndex = (i + shots.length) % shots.length;
    const src = shots[lbIndex].img;
    lbImg.style.animation = "none"; void lbImg.offsetWidth; lbImg.style.animation = "";
    lbImg.src = src.currentSrc || src.src; lbImg.alt = src.alt;
    lbCount.textContent = (lbIndex + 1) + " / " + shots.length;
  }
  shots.forEach((s, i) => s.node.addEventListener("click", (e) => { e.preventDefault(); showShot(i); lightbox.showModal(); }));
  document.querySelector(".lb-prev").addEventListener("click", () => showShot(lbIndex - 1));
  document.querySelector(".lb-next").addEventListener("click", () => showShot(lbIndex + 1));
  lightbox.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") showShot(lbIndex - 1); if (e.key === "ArrowRight") showShot(lbIndex + 1); });
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.close(); });

  /* ---------- glass cards: light follows the pointer; scene reacts to the main CTA ---------- */
  document.addEventListener("pointermove", (e) => {
    const card = e.target.closest && e.target.closest(".message-card, .booking-card");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", (e.clientX - r.left) + "px"); card.style.setProperty("--my", (e.clientY - r.top) + "px");
  }, { passive: true });
  document.querySelectorAll(".form-cta, .hero .btn.primary").forEach((b) => b.addEventListener("pointerenter", () => window.dispatchEvent(new Event("seteraios:pulse"))));

  /* ---------- Mensagens de Luz (source: the owner's Google Sheet, via sheets-feed.js) ---------- */
  const messageFeed = document.querySelector("#message-feed");
  const reader = document.querySelector("#message-reader");
  let storedMessages = [];
  const dateLabel = (timestamp) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(timestamp));
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function emptyFeed(text) {
    const box = el("div", "message-empty");
    const logo = el("img", "message-emblem");
    logo.src = "assets/img/logo-192.webp"; logo.alt = ""; logo.width = 84; logo.height = 84;
    box.append(logo, el("h3", null, "Mensagens de Luz"), el("p", null, text));
    messageFeed.replaceChildren(box);
  }
  function showMessage(message) {
    document.querySelector("#message-source").textContent = message.source || "Mensagem de Luz";
    document.querySelector("#message-title").textContent = message.title;
    document.querySelector("#message-text").textContent = message.body;
    document.querySelector("#message-date").textContent = "Publicada em " + dateLabel(message.created_at);
    reader.showModal();
  }
  function renderFeed() {
    if (!storedMessages.length) { emptyFeed("Em breve, novas mensagens para iluminar nossa caminhada."); return; }
    messageFeed.replaceChildren(...storedMessages.map((m) => {
      const card = el("article", "message-card");
      card.setAttribute("data-reveal", "");
      card.append(el("p", "message-source", m.source || "Mensagem de Luz"), el("h3", null, m.title), el("p", "message-date", dateLabel(m.created_at)));
      let excerpt = m.body.trim().replace(/\s+/g, " ");
      if (excerpt.length > 240) excerpt = excerpt.slice(0, 237).trimEnd() + "…";
      card.append(el("p", "message-excerpt", excerpt));
      const read = el("button", "text-link", "Ler mensagem completa");
      read.type = "button";
      read.addEventListener("click", () => showMessage(m));
      card.append(read);
      return card;
    }));
    watchReveals(messageFeed);
    window.dispatchEvent(new Event("seteraios:layout"));
  }
  async function loadMessages() {
    const messages = await window.SeteRaiosSheet.querySheet();
    storedMessages = Array.isArray(messages) ? messages : [];
    renderFeed();
  }
  document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => document.getElementById(b.dataset.close).close()));
  reader.addEventListener("click", (e) => { if (e.target === reader) reader.close(); });
  loadMessages().catch(() => emptyFeed("Não foi possível carregar as mensagens neste momento. Atualize a página para tentar novamente."));
})();
