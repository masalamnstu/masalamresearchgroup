/* Shared renderer for every public page. Content comes from data/site.json. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => (/^(https?:|mailto:|tel:|assets\/|\.\/|#|[a-z0-9-]+\.html)/i.test(String(u || "").trim()) ? String(u).trim() : "");
  const get = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
  const initials = (n) => String(n || "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const PAGE = document.body.dataset.page;

  const NAV = [
    ["index.html", "Home", "home"], ["about.html", "About", "about"], ["research.html", "Research", "research"],
    ["publications.html", "Publications", "publications"], ["lab.html", "Lab", "lab"], ["news.html", "News", "news"]
  ];

  /* ---------- icons ---------- */
  const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-mark" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5 18c3-3 6-3 9 0s6 3 9 0 4-2 4-2M5 23c3-3 6-3 9 0s6 3 9 0" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="16" cy="10" r="2.5" fill="currentColor"/></symbol>
  <symbol id="i-metal" viewBox="0 0 48 48"><path d="M8 34 24 10l16 24Z"/><path d="M14 34v6h20v-6"/><circle cx="24" cy="26" r="3"/></symbol>
  <symbol id="i-particle" viewBox="0 0 48 48"><path d="M10 30c4-8 10-4 14-10s10-8 14-2"/><rect x="12" y="10" width="6" height="4" rx="1"/><path d="m33 30 4 2-2 4-4-2Z"/><circle cx="20" cy="38" r="2"/><circle cx="38" cy="14" r="1.5"/></symbol>
  <symbol id="i-air" viewBox="0 0 48 48"><path d="M6 18h24a5 5 0 1 0-5-5M6 26h32a5 5 0 1 1-5 5M6 34h14"/><circle cx="40" cy="20" r="1.5"/><circle cx="28" cy="38" r="1.5"/></symbol>
  <symbol id="i-water" viewBox="0 0 48 48"><path d="M24 6c8 10 12 16 12 22a12 12 0 0 1-24 0c0-6 4-12 12-22Z"/><path d="M18 30a6 6 0 0 0 6 6"/></symbol>
  <symbol id="i-leaf" viewBox="0 0 48 48"><path d="M10 38C10 18 22 10 40 8c0 18-8 30-28 30Z"/><path d="M10 38 30 18"/><path d="M6 42h36"/></symbol>
  <symbol id="i-scholar" viewBox="0 0 24 24"><path d="M12 3 2 9l10 6 10-6Z"/><path d="M6 11.5V16c2 2 10 2 12 0v-4.5"/></symbol>
  <symbol id="i-rg" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 17V8h3a2.5 2.5 0 0 1 0 5H8m3 0 3 4"/></symbol>
  <symbol id="i-orcid" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9 10v7M9 7v.01M12.5 10v7h2a3.5 3.5 0 0 0 0-7Z"/></symbol>
  <symbol id="i-index" viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></symbol>
  <symbol id="i-facebook" viewBox="0 0 24 24"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z"/></symbol>
  <symbol id="i-link" viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/></symbol>
  <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></symbol>
  <symbol id="i-mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></symbol>
  <symbol id="i-phone" viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></symbol>
  <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12Z"/><circle cx="12" cy="9" r="2.5"/></symbol>
  <symbol id="i-download" viewBox="0 0 24 24"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></symbol>
  </svg>`;

  /* ---------- data ---------- */
  async function load() {
    if (new URLSearchParams(location.search).has("preview")) {
      try { const d = localStorage.getItem("salamSiteDraft"); if (d) { previewBar(); return JSON.parse(d); } } catch (e) {}
    }
    const r = await fetch("data/site.json?v=" + Date.now(), { cache: "no-store" });
    if (!r.ok) throw new Error("Could not load data/site.json");
    return r.json();
  }
  function previewBar() {
    const b = document.createElement("div"); b.setAttribute("role", "status");
    b.style.cssText = "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:500;background:#A8742A;color:#fff;padding:.6rem 1.1rem;border-radius:999px;font:500 .85rem/1.2 'Instrument Sans',sans-serif";
    b.textContent = "Preview of unsaved changes from the admin panel"; document.body.appendChild(b);
    // keep preview mode when moving between pages
    document.addEventListener("click", (e) => { const a = e.target.closest("a[href$='.html'], a[href*='.html?'], a[href*='.html#']"); if (a && !a.target) { const u = new URL(a.href, location.href); if (u.origin === location.origin) { u.searchParams.set("preview", "1"); a.href = u.toString(); } } }, true);
  }

  /* ---------- layout ---------- */
  function layout(d) {
    const p = d.profile || {};
    document.body.insertAdjacentHTML("afterbegin", SPRITE + `<a class="skip" href="#main">Skip to content</a>
    <header class="nav" id="top"><div class="wrap nav__inner">
      <a class="brand" href="index.html"><svg class="brand__mark" aria-hidden="true"><use href="#i-mark"/></svg>
        <span class="brand__text"><b>${esc(p.shortName || p.name)}</b><small>${esc(p.labName ? "Pollutants & Risk Lab" : "")}</small></span></a>
      <nav aria-label="Primary"><button class="nav__toggle" aria-expanded="false" aria-controls="navlist"><span class="sr">Menu</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h12"/></svg></button>
        <ul id="navlist" class="nav__list">${NAV.map(([h, l, k]) => `<li><a href="${h}"${k === PAGE ? ' aria-current="page"' : ""}>${l}</a></li>`).join("")}
        <li><a class="nav__cta" href="contact.html"${PAGE === "contact" ? ' aria-current="page"' : ""}>Contact</a></li></ul></nav>
    </div></header>`);
    const c = d.contact || {};
    document.body.insertAdjacentHTML("beforeend", `<footer class="foot"><div class="wrap">
      <div class="foot__top">
        <div class="foot__brand"><b>${esc(p.honorific)} ${esc(p.name)}</b><p>${esc(p.labFullName || "")}<br>${esc(p.department || "")}<br>${esc(p.university || "")}</p></div>
        <div><h4>Explore</h4><ul>${NAV.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join("")}<li><a href="contact.html">Contact</a></li></ul></div>
        <div><h4>Contact</h4><ul>${c.email ? `<li><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></li>` : ""}${(c.address || []).slice(-1).map((a) => `<li>${esc(a)}</li>`).join("")}
          ${(d.links || []).filter((l) => safeUrl(l.url)).slice(0, 4).map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`).join("")}</ul></div>
      </div>
      <div class="foot__bottom"><span>© ${new Date().getFullYear()} ${esc(p.labName || "")}, NSTU. Updated ${esc(d.meta?.lastUpdated || "")}.</span><span><a href="credits.html">Image credits</a> · <a href="#top">Back to top ↑</a></span></div>
    </div></footer><div class="toast" id="toast" role="status" aria-live="polite"></div>`);

    const nav = $(".nav"), list = $("#navlist"), tog = $(".nav__toggle");
    tog.addEventListener("click", () => { const o = list.classList.toggle("open"); tog.setAttribute("aria-expanded", String(o)); if (o) nav.classList.add("is-solid"); else onScroll(); });
    const hasHero = !!$(".phero");
    if (!hasHero) document.body.classList.add("no-hero");
    const onScroll = () => nav.classList.toggle("is-solid", !hasHero || scrollY > 60 || list.classList.contains("open"));
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    addEventListener("keydown", (e) => { if (e.key === "Escape" && list.classList.contains("open")) { list.classList.remove("open"); tog.setAttribute("aria-expanded", "false"); tog.focus(); onScroll(); } });
    if (d.meta?.siteTitle) document.title = (document.title.split("|")[0].trim() || "") + " | " + (p.honorific ? p.honorific + " " : "") + p.name;
  }

  function hero(d) {
    const h = $(".phero"); if (!h) return;
    const key = h.dataset.hero, pg = d.pages || {};
    const src = safeUrl(pg[key + "Image"]), cap = pg[key + "Caption"];
    if (src) {
      const img = new Image(); img.className = "phero__img"; img.alt = ""; img.decoding = "async";
      img.onload = () => img.classList.add("loaded"); img.src = src;
      h.prepend(img);
      if (cap) h.insertAdjacentHTML("beforeend", `<p class="phero__cap">${esc(cap)} · <a href="credits.html">credit</a></p>`);
    }
  }
  function binds(d) {
    $$("[data-bind]").forEach((el) => { const v = get(d, el.dataset.bind); if (v != null && v !== "") el.textContent = v; });
  }

  /* ---------- helpers ---------- */
  function toast(m) { const t = $("#toast"); if (!t) return; t.textContent = m; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2600); }
  function reveals() {
    const els = $$(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -6% 0px" });
    els.forEach((e) => io.observe(e));
  }
  function counters() {
    const els = $$("[data-count]"); if (!els.length) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return; io.unobserve(en.target);
      const el = en.target, raw = el.dataset.count, m = raw.match(/^([\d,]+)(.*)$/);
      if (!m || reduce) { el.textContent = raw; return; }
      const end = +m[1].replace(/,/g, ""), suf = m[2], t0 = performance.now(), dur = 1300;
      const step = (t) => { const k = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
        el.textContent = v.toLocaleString("en-US") + suf; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }), { threshold: .4 });
    els.forEach((e) => io.observe(e));
  }
  function lightbox(root) {
    root.addEventListener("click", (e) => {
      const img = e.target.closest("img[data-full]"); if (!img) return;
      const lb = document.createElement("div"); lb.className = "lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", "Image viewer");
      lb.innerHTML = `<figure><img src="${esc(img.dataset.full)}" alt="${esc(img.alt)}"><figcaption>${esc(img.dataset.cap || img.alt)}</figcaption></figure><button aria-label="Close">×</button>`;
      const close = () => { lb.remove(); document.removeEventListener("keydown", key); img.focus?.(); };
      const key = (ev) => { if (ev.key === "Escape") close(); };
      lb.addEventListener("click", (ev) => { if (ev.target === lb || ev.target.tagName === "BUTTON") close(); });
      document.addEventListener("keydown", key); document.body.appendChild(lb); lb.querySelector("button").focus();
    });
  }
  const ME = /(Salam,\s*M\.\s*A\.|Mohammed Abdus Salam|M\.\s*A\.\s*Salam|Salam,\s*M\.A\.|Mohammed Salam|\bMA Salam\b|M Abdus Salam|Salam M\. A)/g;
  const pubUrl = (p) => safeUrl(p.url) || (p.doi ? `https://doi.org/${p.doi}` : "");
  const contourSvg = (seed = 1) => { let l = ""; for (let i = 0; i < 12; i++) { const r = 24 + i * 20; l += `<ellipse cx="${200 + Math.sin(i + seed) * 12}" cy="${210 + i * 3}" rx="${r * 1.2}" ry="${r}"/>`; } return `<svg viewBox="0 0 400 400" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#4F9C93" stroke-opacity=".5" stroke-width="1.2">${l}</g></svg>`; };
  function portrait(p, el) {
    if (!el) return;
    const src = safeUrl(p.photo);
    if (src) { el.innerHTML = `<img src="${esc(src)}" alt="Portrait of ${esc(p.honorific)} ${esc(p.name)}">`; return; }
    const ini = String(p.name || "").split(/\s+/).map((w) => w[0]).join("").slice(0, 3);
    el.innerHTML = `<svg viewBox="0 0 400 500" role="img" aria-label="${esc(p.name)} monogram"><rect width="400" height="500" fill="#0E3B38"/>
      <g fill="none" stroke="#4F9C93" stroke-opacity=".45" stroke-width="1.2">${Array.from({ length: 14 }, (_, i) => `<ellipse cx="${210 + Math.sin(i) * 10}" cy="${330 + i * 3}" rx="${(30 + i * 22) * 1.15}" ry="${30 + i * 22}"/>`).join("")}</g>
      <text x="200" y="300" text-anchor="middle" font-family="Newsreader, Georgia, serif" font-size="120" font-style="italic" fill="#EAF1EE">${esc(ini)}</text></svg>`;
  }
  function pubItem(p) {
    const url = pubUrl(p);
    const title = url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(p.title)}</a>` : esc(p.title);
    return `<li class="pub"><span class="pub__year">${esc(p.year)}</span>
      <div><h3 class="pub__title">${title}</h3>${p.authors ? `<p class="pub__auth">${esc(p.authors).replace(ME, "<b>$1</b>")}</p>` : ""}<p class="pub__venue">${esc(p.venue)}</p></div>
      <div class="pub__meta">${p.selected ? '<span class="badge badge--sel">Selected</span>' : ""}${p.type && p.type !== "journal" ? `<span class="badge">${esc(p.type)}</span>` : ""}
        ${p.citations ? `<span>${esc(p.citations)} citations</span>` : ""}
        ${p.doi ? `<a class="pub__doi" href="https://doi.org/${esc(p.doi)}" target="_blank" rel="noopener">DOI ↗</a>` : ""}
        <button type="button" data-cite="${esc(p.id)}">Copy citation</button></div></li>`;
  }
  function citation(p) {
    return `${p.authors ? p.authors.replace(/\s*,?\s*et al\.?$/, ", et al.") + " " : ""}(${p.year}). ${p.title}. ${p.venue}.${p.doi ? " https://doi.org/" + p.doi : ""}`;
  }
  function bibtex(p) {
    const key = (String(p.authors || "salam").split(/[ ,]/)[0] || "salam").toLowerCase().replace(/[^a-z]/g, "") + p.year;
    const t = p.type === "conference" ? "inproceedings" : p.type === "book chapter" ? "incollection" : "article";
    const f = { title: p.title, author: (p.authors || "").replace(/, et al\.$/, " and others").replace(/\.,\s/g, ". and ").replace(/,\s(?=[A-Z][a-z]+,)/g, " and "), year: p.year, [t === "article" ? "journal" : "booktitle"]: p.venue, doi: p.doi };
    return `@${t}{${key},\n` + Object.entries(f).filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(",\n") + "\n}";
  }
  function bindCites(root, pubs) {
    root.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-cite]"); if (!b) return;
      const p = pubs.find((x) => x.id === b.dataset.cite); if (!p) return;
      try { await navigator.clipboard.writeText(citation(p)); toast("Citation copied"); } catch (err) { toast("Could not copy. Select the text manually."); }
    });
  }

  /* ---------- pages ---------- */
  const R = {};

  R.home = (d) => {
    const p = d.profile || {};
    $("#mband").innerHTML = (d.metrics || []).map((m) => `<div><dt>${esc(m.label)}</dt><dd data-count="${esc(m.value)}">${esc(m.value)}</dd></div>`).join("");
    portrait(p, $("#portrait"));
    $("#bioLead").textContent = (p.bio || [])[0] || "";
    $("#bioMore").innerHTML = (p.bio || []).slice(1, 3).map((t) => `<p>${esc(t)}</p>`).join("");
    const since = (d.positions || []).find((x) => /Professor$/.test(x.role) && /present/i.test(x.end || ""));
    $("#badge").innerHTML = `<b>${(d.publications || []).length}</b><span>publications on record${since ? `, Professor since ${esc(since.start)}` : ""}</span>`;
    $("#tcards").innerHTML = (d.research || []).map((t, i) => `<a class="tcard reveal" href="research.html#${esc(t.id)}">
      ${safeUrl(t.image) ? `<img src="${esc(t.image)}" alt="" loading="lazy">` : ""}
      <div class="tcard__body"><span class="tcard__n">${String(i + 1).padStart(2, "0")}</span><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></div></a>`).join("");
    const recent = [...(d.publications || [])].sort((a, b) => b.year - a.year || (b.citations || 0) - (a.citations || 0)).slice(0, 5);
    $("#recentPubs").innerHTML = recent.map((x) => `<li><span class="y">${esc(x.year)}</span><a class="t" href="${esc(pubUrl(x) || "publications.html")}" target="_blank" rel="noopener">${esc(x.title)}</a><span class="v">${esc(x.venue)}</span></li>`).join("");
    $("#recentNews").innerHTML = (d.news || []).slice(0, 4).map((n) => `<li><span class="y">${esc(n.date)}</span><a class="t" href="news.html#${esc(n.id)}">${esc(n.title)}</a>${n.text ? `<span class="v">${esc(n.text.slice(0, 110))}${n.text.length > 110 ? "…" : ""}</span>` : ""}</li>`).join("");
    const ctaImg = safeUrl(d.pages?.contactImage); if (ctaImg) $("#ctaImg").src = ctaImg; else $("#ctaImg").remove();
  };

  R.about = (d) => {
    const p = d.profile || {};
    portrait(p, $("#portrait"));
    $("#bio").innerHTML = (p.bio || []).map((t, i) => i === 0 ? `<p class="lead">${esc(t)}</p>` : `<p>${esc(t)}</p>`).join("");
    if (p.quote) $("#quote").innerHTML = `“${esc(p.quote)}”<cite>From his ResearchGate profile</cite>`; else $("#quote").remove();
    $("#interests").innerHTML = (p.interests || []).map((t) => `<li>${esc(t)}</li>`).join("");
    const cur = (d.positions || []).find((x) => /present/i.test(x.end || "")) || {};
    const phd = (d.education || [])[0] || {};
    $("#facts").innerHTML = [["Position", cur.role], ["Since", cur.start], ["Department", "Environmental Science & Disaster Management"], ["University", "NSTU, Noakhali"], ["PhD", [phd.org?.split(",").pop()?.trim(), phd.year].filter(Boolean).join(", ")], ["Email", d.contact?.email]]
      .filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
    const span = (a, b) => [a, b].filter(Boolean).join(" – ");
    $("#positions").innerHTML = (d.positions || []).map((x) => `<li class="${/present/i.test(x.end || "") ? "now" : ""}"><span class="tl__when">${esc(span(x.start, x.end))}</span>
      <p class="tl__role">${esc(x.role)}</p><p class="tl__org">${esc(x.org)}</p>${x.place ? `<p class="tl__place">${esc(x.place)}</p>` : ""}</li>`).join("");
    $("#education").innerHTML = (d.education || []).map((x) => `<li>${x.year ? `<span class="tl__when">${esc(x.year)}</span>` : ""}<p class="tl__role">${esc(x.degree)}</p><p class="tl__org">${esc(x.org)}${x.place ? ", " + esc(x.place) : ""}</p></li>`).join("");
    $("#awards").innerHTML = (d.awards || []).map((x) => `<li><span class="yr">${esc(x.year)}</span><div><b>${esc(x.title)}</b><small>${esc(x.org)}</small></div></li>`).join("");
    const s = d.service;
    if (s && (s.items || []).length) { $("#serviceTitle").textContent = s.title || ""; $("#serviceIntro").textContent = s.intro || ""; $("#serviceList").innerHTML = s.items.map((i) => `<li>${esc(i)}</li>`).join(""); }
    else $("#service").remove();
  };

  R.research = (d) => {
    const themes = d.research || [], pubs = d.publications || [];
    $("#rtoc").innerHTML = themes.map((t) => `<a href="#${esc(t.id)}"><svg aria-hidden="true"><use href="#i-${esc(t.icon || "leaf")}"/></svg>${esc(t.title)}</a>`).join("");
    $("#themes").innerHTML = themes.map((t, i) => {
      const rel = pubs.filter((p) => (t.topics || []).includes(p.topic)).sort((a, b) => (b.citations || 0) - (a.citations || 0)).slice(0, 3);
      const q = (t.topics || [])[0];
      return `<article class="theme reveal" id="${esc(t.id)}">
        <figure class="theme__media">${safeUrl(t.image) ? `<img src="${esc(t.image)}" alt="${esc(t.imageCaption || "")}" loading="lazy">` : contourSvg(i)}${t.imageCaption ? `<figcaption>${esc(t.imageCaption)}</figcaption>` : ""}</figure>
        <div><span class="theme__n"><svg aria-hidden="true"><use href="#i-${esc(t.icon || "leaf")}"/></svg>Theme ${String(i + 1).padStart(2, "0")}</span>
          <h2>${esc(t.title)}</h2><p>${esc(t.details || t.text)}</p>
          ${(t.methods || []).length ? `<ul class="methods" aria-label="Methods">${t.methods.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>` : ""}
          ${rel.length ? `<div class="related"><h3>Most cited in this theme</h3><ol>${rel.map((p) => `<li><a href="${esc(pubUrl(p) || "#")}" target="_blank" rel="noopener">${esc(p.title)}</a> <span class="muted">(${esc(p.year)})</span></li>`).join("")}</ol>
          ${q ? `<a class="linkarrow" href="publications.html?topic=${encodeURIComponent(q)}">All ${esc(q.toLowerCase())} papers<svg aria-hidden="true"><use href="#i-arrow"/></svg></a>` : ""}</div>` : ""}
        </div></article>`;
    }).join("");
    // field photos strip from credits
    const photos = (d.credits || []).filter((c) => safeUrl(c.image));
    $("#strip").innerHTML = photos.map((c) => `<figure><img src="${esc(c.image)}" data-full="${esc(c.image.replace(/width=\d+/, "width=1600"))}" data-cap="${esc(c.title)} (${esc(c.author)}, ${esc(c.license)})" alt="${esc(c.title)}" loading="lazy" tabindex="0"><figcaption>${esc(c.title)}</figcaption></figure>`).join("");
    lightbox($("#strip"));
    map(d.studySites || []);
  };

  function map(sites) {
    const list = $("#sites");
    list.innerHTML = sites.map((s, i) => `<li><button type="button" data-i="${i}" aria-pressed="false"><span class="cc">${esc(s.country)}</span><b>${esc(s.name)}</b><small>${esc(s.focus)}</small></button></li>`).join("");
    const el = $("#map");
    const start = () => {
      if (!window.L) { el.innerHTML = `<p class="empty" style="padding:2rem;color:#A9BDB8">The map could not load. The study sites are listed alongside.</p>`; return; }
      const m = L.map(el, { scrollWheelZoom: false, zoomControl: true }).setView([18, 100], 4);
      L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>', maxZoom: 12 }).addTo(m);
      const icon = L.divIcon({ className: "", html: '<div class="pin"></div>', iconSize: [16, 16], iconAnchor: [8, 8] });
      const markers = sites.map((s) => L.marker([s.lat, s.lon], { icon, title: s.name, keyboard: true }).addTo(m).bindPopup(`<b>${esc(s.name)}</b><br>${esc(s.focus)}`));
      if (markers.length) m.fitBounds(L.featureGroup(markers).getBounds().pad(.15));
      list.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const s = sites[+b.dataset.i];
        $$("button", list).forEach((x) => x.setAttribute("aria-pressed", String(x === b))); m.flyTo([s.lat, s.lon], 8, { duration: .8 }); markers[+b.dataset.i].openPopup(); });
    };
    if (window.L) start(); else { const t = setInterval(() => { if (window.L) { clearInterval(t); start(); } }, 150); setTimeout(() => { clearInterval(t); if (!window.L) start(); }, 6000); }
  }

  R.publications = (d) => {
    const PUBS = d.publications || [], PAGE_N = 15;
    const qs = new URLSearchParams(location.search);
    const st = { q: qs.get("q") || "", year: qs.get("year") || "", topic: qs.get("topic") || "", type: qs.get("type") || "", sort: qs.get("sort") || "year", shown: PAGE_N };
    const cites = PUBS.reduce((a, p) => a + (p.citations || 0), 0);
    const years = [...new Set(PUBS.map((p) => p.year).filter(Boolean))].sort((a, b) => b - a);
    $("#pubstats").innerHTML = [["Records", PUBS.length], ["Citations (listed papers)", cites.toLocaleString("en-US")], ["With DOI", PUBS.filter((p) => p.doi).length], ["Years active", years.length ? `${years[years.length - 1]}–${years[0]}` : ""]]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
    $("#pubYear").innerHTML = `<option value="">All years</option>` + years.map((y) => `<option>${y}</option>`).join("");
    const types = [...new Set(PUBS.map((p) => p.type).filter(Boolean))];
    $("#pubType").innerHTML = `<option value="">All types</option>` + types.map((t) => `<option value="${esc(t)}">${esc(t[0].toUpperCase() + t.slice(1))}</option>`).join("");
    const counts = {}; PUBS.forEach((p) => (counts[p.year] = (counts[p.year] || 0) + 1));
    const asc = [...years].reverse(), all = []; if (asc.length) for (let y = asc[0]; y <= asc[asc.length - 1]; y++) all.push(y);
    const max = Math.max(1, ...Object.values(counts));
    $("#pubchart").innerHTML = all.map((y, i) => `<button type="button" data-y="${y}" aria-pressed="false" aria-label="${y}: ${counts[y] || 0} publications"><span class="ct">${counts[y] || 0}</span><span class="bar" style="height:${((counts[y] || 0) / max) * 100}%"></span><span class="yl ${i === 0 || i === all.length - 1 ? "show" : ""}">'${String(y).slice(2)}</span></button>`).join("");
    const tc = {}; PUBS.forEach((p) => p.topic && (tc[p.topic] = (tc[p.topic] || 0) + 1));
    const sel = PUBS.filter((p) => p.selected).length;
    $("#pubTopics").innerHTML = `<button class="chip" data-t="">All<span>${PUBS.length}</span></button>` + (sel ? `<button class="chip" data-t="__sel">Selected<span>${sel}</span></button>` : "") +
      Object.entries(tc).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<button class="chip" data-t="${esc(t)}">${esc(t)}<span>${n}</span></button>`).join("");

    const filtered = () => {
      const q = st.q.toLowerCase();
      const l = PUBS.filter((p) => (!st.year || String(p.year) === st.year) && (!st.type || p.type === st.type) &&
        (!st.topic || (st.topic === "__sel" ? p.selected : p.topic === st.topic)) && (!q || `${p.title} ${p.venue} ${p.authors} ${p.doi}`.toLowerCase().includes(q)));
      return l.sort(st.sort === "cites" ? (a, b) => (b.citations || 0) - (a.citations || 0) : st.sort === "title" ? (a, b) => a.title.localeCompare(b.title) : (a, b) => (b.year || 0) - (a.year || 0) || (b.citations || 0) - (a.citations || 0));
    };
    const syncUrl = () => { const u = new URLSearchParams(); ["q", "year", "topic", "type"].forEach((k) => st[k] && u.set(k, st[k])); if (st.sort !== "year") u.set("sort", st.sort); if (qs.has("preview")) u.set("preview", "1"); history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : "")); };
    const render = () => {
      const l = filtered(), shown = l.slice(0, st.shown);
      $("#pubCount").textContent = `Showing ${shown.length} of ${l.length} matching records (${PUBS.length} in total)`;
      $("#publist").innerHTML = shown.length ? shown.map(pubItem).join("") : `<li class="empty">No publications match these filters.</li>`;
      $("#pubMore").hidden = l.length <= st.shown; $("#pubMore").textContent = `Show more (${l.length - st.shown} left)`;
      $("#pubchart").classList.toggle("has-filter", !!st.year);
      $$("#pubchart button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.y === st.year)));
      $$("#pubTopics .chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.t === st.topic)));
      $("#pubYear").value = st.year; $("#pubType").value = st.type; $("#pubSort").value = st.sort; if ($("#pubSearch").value !== st.q) $("#pubSearch").value = st.q;
      syncUrl();
    };
    const reset = () => { st.shown = PAGE_N; render(); };
    $("#pubchart").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { st.year = st.year === b.dataset.y ? "" : b.dataset.y; reset(); } });
    $("#pubTopics").addEventListener("click", (e) => { const c = e.target.closest(".chip"); if (c) { st.topic = c.dataset.t; reset(); } });
    let tm; $("#pubSearch").addEventListener("input", (e) => { clearTimeout(tm); tm = setTimeout(() => { st.q = e.target.value.trim(); reset(); }, 160); });
    $("#pubYear").addEventListener("change", (e) => { st.year = e.target.value; reset(); });
    $("#pubType").addEventListener("change", (e) => { st.type = e.target.value; reset(); });
    $("#pubSort").addEventListener("change", (e) => { st.sort = e.target.value; render(); });
    $("#pubMore").addEventListener("click", () => { st.shown += PAGE_N; render(); });
    const dl = (name, text, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    $("#expBib").addEventListener("click", () => { const l = filtered(); dl("salam-publications.bib", l.map(bibtex).join("\n\n"), "application/x-bibtex"); toast(`Exported ${l.length} records as BibTeX`); });
    $("#expCsv").addEventListener("click", () => { const l = filtered(); const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      dl("salam-publications.csv", "﻿" + ["Year,Title,Authors,Venue,DOI,Citations,Topic,Type", ...l.map((p) => [p.year, p.title, p.authors, p.venue, p.doi, p.citations, p.topic, p.type].map(q).join(","))].join("\n"), "text/csv"); toast(`Exported ${l.length} records as CSV`); });
    bindCites($("#publist"), PUBS);
    render();
  };

  R.lab = (d) => {
    $("#supervision").innerHTML = (d.supervision || []).map((x) => `<div><dt>${esc(x.label)}</dt><dd data-count="${esc(x.value)}">${esc(x.value)}</dd></div>`).join("");
    $("#members").innerHTML = (d.members || []).map((m, i) => {
      const ph = safeUrl(m.photo);
      return `<li class="person reveal"><div class="person__ph">${contourSvg(i)}${ph ? `<img src="${esc(ph)}" alt="Photo of ${esc(m.name)}" loading="lazy">` : esc(initials(m.name))}</div>
      <div class="person__b"><b>${safeUrl(m.link) ? `<a href="${esc(m.link)}" target="_blank" rel="noopener">${esc(m.name)}</a>` : esc(m.name)}</b><span class="role">${esc(m.role)}${m.since ? " · since " + esc(m.since) : ""}</span>${m.topic ? `<p>${esc(m.topic)}</p>` : ""}</div></li>`;
    }).join("") || `<li class="emptybox">Member profiles coming soon.</li>`;
    const al = d.alumni || [];
    if (!al.length) $("#alumniWrap").remove();
    else $("#alumni").innerHTML = al.map((m) => `<li><b>${safeUrl(m.link) ? `<a href="${esc(m.link)}" target="_blank" rel="noopener">${esc(m.name)}</a>` : esc(m.name)}</b><small>${esc(m.role)}${m.now ? " · now " + esc(m.now) : ""}</small></li>`).join("");
    $("#opps").innerHTML = (d.opportunities || []).map((o, i) => `<div class="opp reveal"><span>${String(i + 1).padStart(2, "0")}</span><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p></div>`).join("");
  };

  R.news = (d) => {
    const items = d.news || [];
    $("#newslist").innerHTML = items.map((n, i) => {
      const img = safeUrl(n.image);
      const title = safeUrl(n.link) ? `<a href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.title)}</a>` : esc(n.title);
      return `<li class="reveal${i === 0 ? " feature" : ""}" id="${esc(n.id)}"><div class="ph">${contourSvg(i)}${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ""}</div>
        <div class="body"><time>${esc(n.date)}</time><h3>${title}</h3>${n.text ? `<p>${esc(n.text)}</p>` : ""}</div></li>`;
    }).join("") || `<li class="emptybox">No news yet.</li>`;
    const conf = d.conferences || [];
    if (!conf.length) $("#confWrap").remove();
    else $("#conflist").innerHTML = conf.map((c) => `<li><b>${esc(c.title)}</b>. ${esc(c.authors || "")} <em>${esc(c.event || "")}</em>${c.place ? ", " + esc(c.place) : ""}${c.year ? " (" + esc(c.year) + ")" : ""}.</li>`).join("");
    const gal = (d.gallery || []).filter((g) => safeUrl(g.image));
    $("#gallery").innerHTML = gal.length ? gal.map((g) => `<figure><img src="${esc(g.image)}" data-full="${esc(g.image)}" data-cap="${esc(g.caption || "")}" alt="${esc(g.caption || "Lab photo")}" loading="lazy" tabindex="0">${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ""}</figure>`).join("")
      : `<div class="emptybox">Lab photos will appear here. Add them in the admin panel under Lab album.</div>`;
    lightbox($("#gallery"));
  };

  R.contact = (d) => {
    const c = d.contact || {};
    $("#crows").innerHTML = [
      c.email && `<div class="crow"><svg aria-hidden="true"><use href="#i-mail"/></svg><div><small>Email</small><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></div></div>`,
      c.phone && `<div class="crow"><svg aria-hidden="true"><use href="#i-phone"/></svg><div><small>Phone</small><a href="tel:${esc(c.phone.replace(/\s/g, ""))}">${esc(c.phone)}</a></div></div>`,
      (c.address || []).length && `<div class="crow"><svg aria-hidden="true"><use href="#i-pin"/></svg><div><small>Office</small><span>${(c.address || []).map(esc).join("<br>")}</span>${safeUrl(c.mapUrl) ? `<br><a class="linkarrow" href="${esc(c.mapUrl)}" target="_blank" rel="noopener">Open in Maps<svg aria-hidden="true"><use href="#i-arrow"/></svg></a>` : ""}</div></div>`
    ].filter(Boolean).join("");
    $("#profiles").innerHTML = (d.links || []).filter((l) => safeUrl(l.url)).map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-${esc(l.icon || "link")}"/></svg>${esc(l.label)}</a></li>`).join("");
    const f = $("#msgForm");
    f.addEventListener("submit", (e) => {
      e.preventDefault(); let ok = true;
      ["name", "subject", "message"].forEach((k) => { const v = f.elements[k].value.trim(); const er = f.querySelector(`[data-err="${k}"]`); er.textContent = v ? "" : "Please fill this in."; if (!v) { if (ok) f.elements[k].focus(); ok = false; } });
      if (!ok) return;
      const body = `${f.elements.message.value.trim()}\n\n${f.elements.name.value.trim()}${f.elements.affil.value.trim() ? "\n" + f.elements.affil.value.trim() : ""}`;
      location.href = `mailto:${c.email}?subject=${encodeURIComponent("[" + f.elements.kind.value + "] " + f.elements.subject.value.trim())}&body=${encodeURIComponent(body)}`;
      toast("Opening your email app…");
    });
  };

  R.credits = (d) => {
    $("#credits").innerHTML = (d.credits || []).map((c) => `<li><img src="${esc(c.image)}" alt="" loading="lazy"><div><b>${esc(c.title)}</b><small>${esc(c.author)} · ${esc(c.license)} · <a href="${esc(c.source)}" target="_blank" rel="noopener">source</a></small></div></li>`).join("") || `<li class="muted">No third-party images in use.</li>`;
  };

  /* ---------- boot ---------- */
  load().then((d) => {
    layout(d); hero(d); binds(d);
    try { R[PAGE] && R[PAGE](d); } catch (err) { console.error(err); }
    reveals(); counters();
  }).catch((err) => {
    console.error(err);
    document.body.insertAdjacentHTML("afterbegin", `<p role="alert" style="padding:6rem 1.5rem;text-align:center">Content could not be loaded. Open the site through GitHub Pages or a local web server, not directly from a file.</p>`);
  });
})();
