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
