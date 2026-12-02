/* Public site renderer: reads data/site.json and fills the page. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => (/^(https?:|mailto:|tel:|assets\/|\.\/|#)/i.test(String(u || "").trim()) ? String(u).trim() : "");
  const get = (o, path) => path.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
  const initials = (n) => String(n || "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  async function load() {
    const params = new URLSearchParams(location.search);
    if (params.has("preview")) {
      try {
        const d = localStorage.getItem("salamSiteDraft");
        if (d) { showPreviewBar(); return JSON.parse(d); }
      } catch (e) { /* ignore */ }
    }
    const res = await fetch("data/site.json?v=" + Date.now(), { cache: "no-store" });
    if (!res.ok) throw new Error("Could not load data/site.json");
    return res.json();
  }

  function showPreviewBar() {
    const b = document.createElement("div");
    b.setAttribute("role", "status");
    b.style.cssText = "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:99;background:#A8742A;color:#fff;padding:.6rem 1.1rem;border-radius:999px;font:500 .85rem/1.2 'Instrument Sans',sans-serif;box-shadow:0 10px 30px -10px rgba(0,0,0,.4)";
    b.textContent = "Preview of unsaved changes from the admin panel";
    document.body.appendChild(b);
  }

  /* ---------- decorative contours ---------- */
  function contours() {
    const g = $("#contours"); if (!g) return;
    let out = "";
    for (let i = 0; i < 16; i++) {
      const y0 = 40 + i * 42, amp = 18 + (i % 5) * 7, ph = i * 0.6;
      let d = `M-40 ${y0}`;
      for (let x = -40; x <= 1260; x += 60) {
        const y = y0 + Math.sin(x / 170 + ph) * amp + Math.cos(x / 95 + i) * (amp * 0.35);
        d += ` L${x} ${y.toFixed(1)}`;
      }
      out += `<path d="${d}" stroke-opacity="${(0.35 + (i % 4) * 0.18).toFixed(2)}"/>`;
    }
    g.innerHTML = out;
  }

  function portrait(p) {
    const el = $("#portrait");
    const src = safeUrl(p.photo);
    if (src) { el.innerHTML = `<img src="${esc(src)}" alt="Portrait of ${esc(p.honorific)} ${esc(p.name)}">`; return; }
    let lines = "";
    for (let i = 0; i < 14; i++) {
      const r = 30 + i * 22;
      lines += `<ellipse cx="${210 + Math.sin(i) * 10}" cy="${330 + i * 3}" rx="${r * 1.15}" ry="${r}" />`;
    }
    el.innerHTML = `<svg viewBox="0 0 400 500" role="img" aria-label="${esc(p.name)} monogram">
      <rect width="400" height="500" fill="#0E3B38"/>
      <g fill="none" stroke="#4F9C93" stroke-opacity=".45" stroke-width="1.2">${lines}</g>
      <text x="200" y="300" text-anchor="middle" font-family="Newsreader, Georgia, serif" font-size="120" font-style="italic" fill="#EAF1EE">${esc(String(p.name || "").split(/\s+/).map((w) => w[0]).join("").slice(0, 3))}</text>
      <text x="200" y="350" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" letter-spacing="3" fill="#E8D3AE">ADD PHOTO IN ADMIN</text>
    </svg>`;
  }

  function binds(data) {
    document.querySelectorAll("[data-bind]").forEach((el) => {
      const v = get(data, el.dataset.bind);
      if (v != null && v !== "") el.textContent = v; else if (el.dataset.bind === "meta.metricsNote") el.remove();
    });
    if (data.meta?.siteTitle) document.title = data.meta.siteTitle;
    if (data.meta?.description) document.querySelector('meta[name="description"]')?.setAttribute("content", data.meta.description);
  }

  function renderMetrics(m = []) {
    $("#metrics").innerHTML = m.map((x) => `<div><dt>${esc(x.label)}${x.source ? ` <span class="sr">(${esc(x.source)})</span>` : ""}</dt><dd>${esc(x.value)}</dd></div>`).join("");
    if (m.length && m.length < 5) $("#metrics").style.gridTemplateColumns = `repeat(${m.length},1fr)`;
  }

  function renderAbout(p) {
    $("#bio").innerHTML = (p.bio || []).map((t) => `<p>${esc(t)}</p>`).join("");
    $("#interests").innerHTML = (p.interests || []).map((t) => `<li>${esc(t)}</li>`).join("");
  }

  function renderThemes(r = []) {
    $("#themes").innerHTML = r.map((t, i) => `<li class="theme reveal">
      <span class="theme__n">${String(i + 1).padStart(2, "0")}</span>
      <svg aria-hidden="true"><use href="#i-${esc(t.icon || "leaf")}"/></svg>
      <h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></li>`).join("");
  }

  /* ---------- publications ---------- */
  const PAGE = 12;
  const state = { q: "", year: "", topic: "", sort: "year", shown: PAGE };
  let PUBS = [];
  const ME = /(Salam,\s*M\.\s*A\.|Mohammed Abdus Salam|M\.\s*A\.\s*Salam|Salam,\s*M\.A\.|Mohammed Salam|\bMA Salam\b|M Abdus Salam|Salam M\. A|\bS MA\b)/g;

  function pubFilter() {
    const q = state.q.toLowerCase();
    let list = PUBS.filter((p) =>
      (!state.year || String(p.year) === state.year) &&
      (!state.topic || (state.topic === "__sel" ? p.selected : p.topic === state.topic)) &&
      (!q || `${p.title} ${p.venue} ${p.authors} ${p.doi}`.toLowerCase().includes(q)));
    list.sort(state.sort === "cites" ? (a, b) => (b.citations || 0) - (a.citations || 0) : (a, b) => (b.year || 0) - (a.year || 0) || (b.citations || 0) - (a.citations || 0));
    return list;
  }

  function renderPubs() {
    const list = pubFilter();
    const shown = list.slice(0, state.shown);
    $("#pubCount").textContent = `${list.length} of ${PUBS.length} records`;
    $("#publist").innerHTML = shown.length ? shown.map((p) => {
      const url = safeUrl(p.url) || (p.doi ? `https://doi.org/${p.doi}` : "");
      const title = url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(p.title)}</a>` : esc(p.title);
      const auth = p.authors ? `<p class="pub__auth">${esc(p.authors).replace(ME, "<b>$1</b>")}</p>` : "";
      const type = p.type && p.type !== "journal" ? `<span class="badge">${esc(p.type)}</span>` : "";
      return `<li class="pub">
        <span class="pub__year">${esc(p.year)}</span>
        <div><h3 class="pub__title">${title}</h3>${auth}<p class="pub__venue">${esc(p.venue)}</p></div>
        <div class="pub__meta">
          ${p.selected ? '<span class="badge badge--sel">Selected</span>' : ""}${type}
          ${p.citations ? `<span>${esc(p.citations)} citations</span>` : ""}
          ${p.doi ? `<a class="pub__doi" href="https://doi.org/${esc(p.doi)}" target="_blank" rel="noopener">DOI ↗</a>` : ""}
        </div></li>`;
    }).join("") : `<li class="empty">No publications match these filters.</li>`;
    $("#pubMore").hidden = list.length <= state.shown;
    $("#pubMore").textContent = `Show more (${list.length - state.shown} left)`;
    // chart + chips pressed state
    $("#pubchart").classList.toggle("has-filter", !!state.year);
    $("#pubchart").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.y === state.year)));
    $("#pubTopics").querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.t === state.topic)));
    $("#pubYear").value = state.year;
  }

  function setupPubs(pubs = []) {
    PUBS = pubs;
    const years = [...new Set(pubs.map((p) => p.year).filter(Boolean))].sort((a, b) => b - a);
    $("#pubYear").innerHTML = `<option value="">All years</option>` + years.map((y) => `<option>${y}</option>`).join("");
    // chart
    const counts = {}; pubs.forEach((p) => (counts[p.year] = (counts[p.year] || 0) + 1));
    const asc = [...years].sort((a, b) => a - b);
    if (asc.length) {
      const all = []; for (let y = asc[0]; y <= asc[asc.length - 1]; y++) all.push(y);
      const max = Math.max(...Object.values(counts));
      $("#pubchart").innerHTML = all.map((y, i) => `<button type="button" data-y="${y}" aria-pressed="false" aria-label="${y}: ${counts[y] || 0} publications">
        <span class="ct">${counts[y] || 0}</span><span class="bar" style="height:${((counts[y] || 0) / max) * 100}%"></span>
        <span class="yl ${i === 0 || i === all.length - 1 ? "show" : ""}">${"'" + String(y).slice(2)}</span></button>`).join("");
      $("#pubchart").addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        state.year = state.year === b.dataset.y ? "" : b.dataset.y; state.shown = PAGE; renderPubs();
      });
    }
    // topic chips
    const tc = {}; pubs.forEach((p) => p.topic && (tc[p.topic] = (tc[p.topic] || 0) + 1));
    const sel = pubs.filter((p) => p.selected).length;
    $("#pubTopics").innerHTML = `<button class="chip" data-t="" aria-pressed="true">All<span>${pubs.length}</span></button>` +
      (sel ? `<button class="chip" data-t="__sel" aria-pressed="false">Selected<span>${sel}</span></button>` : "") +
      Object.entries(tc).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<button class="chip" data-t="${esc(t)}" aria-pressed="false">${esc(t)}<span>${n}</span></button>`).join("");
    $("#pubTopics").addEventListener("click", (e) => {
      const c = e.target.closest(".chip"); if (!c) return;
      state.topic = c.dataset.t; state.shown = PAGE; renderPubs();
    });
    let t;
    $("#pubSearch").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); state.shown = PAGE; renderPubs(); }, 150); });
    $("#pubYear").addEventListener("change", (e) => { state.year = e.target.value; state.shown = PAGE; renderPubs(); });
    $("#pubSort").addEventListener("change", (e) => { state.sort = e.target.value; renderPubs(); });
    $("#pubMore").addEventListener("click", () => { state.shown += PAGE; renderPubs(); });
    renderPubs();
  }

  function span(a, b) { return [a, b].filter(Boolean).join(" – ") || ""; }
  function renderCareer(d) {
    $("#positions").innerHTML = (d.positions || []).map((x) => `<li><span class="tl__when">${esc(span(x.start, x.end))}</span>
      <p class="tl__role">${esc(x.role)}</p><p class="tl__org">${esc(x.org)}</p>${x.place ? `<p class="tl__place">${esc(x.place)}</p>` : ""}</li>`).join("");
    $("#education").innerHTML = (d.education || []).map((x) => `<li>${x.year ? `<span class="tl__when">${esc(x.year)}</span>` : ""}
      <p class="tl__role">${esc(x.degree)}</p><p class="tl__org">${esc(x.org)}${x.place ? ", " + esc(x.place) : ""}</p></li>`).join("");
    $("#awards").innerHTML = (d.awards || []).map((x) => `<li><span class="yr">${esc(x.year)}</span><div><b>${esc(x.title)}</b><small>${esc(x.org)}</small></div></li>`).join("");
  }

  function person(m, extra) {
    const photo = safeUrl(m.photo);
    const av = `<span class="avatar">${photo ? `<img src="${esc(photo)}" alt="" loading="lazy">` : esc(initials(m.name))}</span>`;
    const name = safeUrl(m.link) ? `<a href="${esc(m.link)}" target="_blank" rel="noopener">${esc(m.name)}</a>` : esc(m.name);
    return `<li class="person">${av}<div><b>${name}</b><span class="role">${esc(m.role)}${m.since ? " · since " + esc(m.since) : ""}</span>${extra ? `<p>${esc(extra)}</p>` : ""}</div></li>`;
  }
  function renderLab(d) {
    $("#supervision").innerHTML = (d.supervision || []).map((x) => `<div><dt>${esc(x.label)}</dt><dd>${esc(x.value)}</dd></div>`).join("");
    $("#members").innerHTML = (d.members || []).map((m) => person(m, m.topic)).join("") || `<li class="muted">Member list coming soon.</li>`;
    const al = d.alumni || [];
    $("#alumniWrap").hidden = !al.length;
    $("#alumni").innerHTML = al.map((m) => person(m, m.now)).join("");
  }

  function renderNews(d) {
    const items = [...(d.news || [])];
    $("#newslist").innerHTML = items.map((n) => {
      const img = safeUrl(n.image);
      const title = safeUrl(n.link) ? `<a href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.title)}</a>` : esc(n.title);
      return `<li class="reveal">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ""}<div class="body"><time>${esc(n.date)}</time><h4>${title}</h4>${n.text ? `<p>${esc(n.text)}</p>` : ""}</div></li>`;
    }).join("") || `<li class="muted">No news yet.</li>`;
    const conf = d.conferences || [];
    $("#confWrap").hidden = !conf.length;
    $("#conflist").innerHTML = conf.map((c) => `<li><b>${esc(c.title)}</b>. ${esc(c.authors || "")} <em>${esc(c.event || "")}</em>${c.place ? ", " + esc(c.place) : ""}${c.year ? " (" + esc(c.year) + ")" : ""}.</li>`).join("");
    const gal = (d.gallery || []).filter((g) => safeUrl(g.image));
    $("#galleryWrap").hidden = !gal.length;
    $("#gallery").innerHTML = gal.map((g) => `<figure><img src="${esc(g.image)}" alt="${esc(g.caption || "")}" loading="lazy">${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ""}</figure>`).join("");
  }

  function renderService(s) {
    if (!s || !(s.items || []).length) { $("#service").hidden = true; return; }
    $("#serviceTitle").textContent = s.title || "";
    $("#serviceIntro").textContent = s.intro || "";
    $("#serviceList").innerHTML = s.items.map((i) => `<li>${esc(i)}</li>`).join("");
  }

  function renderContact(d) {
    const c = d.contact || {};
    const m = $("#mailLink"); m.href = "mailto:" + (c.email || ""); m.textContent = c.email || "";
    $("#address").innerHTML = (c.address || []).map(esc).join("<br>");
    $("#phone").innerHTML = c.phone ? `<a href="tel:${esc(c.phone.replace(/\s/g, ""))}">${esc(c.phone)}</a>` : "";
    const ml = $("#mapLink"); if (safeUrl(c.mapUrl)) ml.href = c.mapUrl; else ml.remove();
    $("#profiles").innerHTML = (d.links || []).filter((l) => safeUrl(l.url)).map((l) =>
      `<li><a href="${esc(l.url)}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-${esc(l.icon || "link")}"/></svg>${esc(l.label)}</a></li>`).join("");
    document.querySelectorAll("[data-link]").forEach((a) => {
      const l = (d.links || []).find((x) => x.label === a.dataset.link);
      if (l) { a.href = l.url; a.target = "_blank"; a.rel = "noopener"; }
    });
  }

  /* ---------- UI behaviour ---------- */
  function ui() {
    const nav = $(".nav"), list = $("#navlist"), tog = $(".nav__toggle");
    tog.addEventListener("click", () => { const o = list.classList.toggle("open"); tog.setAttribute("aria-expanded", String(o)); });
    list.addEventListener("click", (e) => { if (e.target.tagName === "A") { list.classList.remove("open"); tog.setAttribute("aria-expanded", "false"); } });
    addEventListener("scroll", () => nav.classList.toggle("is-scrolled", scrollY > 10), { passive: true });
    // active section
    const links = [...list.querySelectorAll("a")];
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) links.forEach((a) => a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + en.target.id)));
    }), { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach((s) => io.observe(s));
    $("#year").textContent = new Date().getFullYear();
  }
  function reveals() {
    const els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((e) => io.observe(e));
  }

  contours();
  ui();
  load().then((d) => {
    binds(d); portrait(d.profile || {}); renderMetrics(d.metrics); renderAbout(d.profile || {});
    renderThemes(d.research); setupPubs(d.publications); renderCareer(d); renderLab(d);
    renderNews(d); renderService(d.service); renderContact(d); reveals();
  }).catch((err) => {
    console.error(err);
    reveals();
    $("#main").insertAdjacentHTML("afterbegin", `<p class="wrap empty" role="alert">Content could not be loaded. If you opened this file directly from disk, run it through a local server or GitHub Pages.</p>`);
  });
})();
