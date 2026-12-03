/* Admin panel: edit data/site.json in the browser and commit it to GitHub. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const DRAFT = "salamSiteDraft", CFG = "salamGhConfig", TOK = "salamGhToken";
  const today = () => new Date().toISOString().slice(0, 10);
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  /* ---------- schema ---------- */
  const ICONS = ["metal", "particle", "air", "water", "leaf"];
  const LINK_ICONS = ["scholar", "rg", "orcid", "index", "facebook", "link"];
  const S = {
    profile: { label: "Profile", kind: "object", help: "Name, headline and biography shown at the top of the site.", fields: [
      { k: "honorific", l: "Honorific", ph: "Prof. Dr." }, { k: "name", l: "Full name", req: true }, { k: "shortName", l: "Short name (logo)" },
      { k: "title", l: "Current title", ph: "Professor" }, { k: "department", l: "Department" }, { k: "faculty", l: "Faculty" },
      { k: "university", l: "University" }, { k: "labName", l: "Lab short name" }, { k: "labFullName", l: "Lab full name" },
      { k: "tagline", l: "Tagline", t: "textarea", rows: 2 }, { k: "photo", l: "Portrait photo", t: "image" },
      { k: "quote", l: "Short quote (About page)", t: "textarea", rows: 2 },
      { k: "bio", l: "Biography", t: "paras", help: "Separate paragraphs with an empty line. The first paragraph is shown larger." },
      { k: "interests", l: "Research interests", t: "lines", help: "One per line." } ] },
    metrics: { label: "Metrics", kind: "list", title: "label", sub: (x) => `${x.value} · ${x.source || ""}`, help: "The number strip under the hero. Update from Google Scholar when citations change.", fields: [
      { k: "label", l: "Label", req: true }, { k: "value", l: "Value", req: true, ph: "1,477" }, { k: "source", l: "Source", ph: "Google Scholar" } ] },
    research: { label: "Research themes", kind: "list", title: "title", sub: (x) => x.text, help: "Each theme gets its own section on the Research page and a card on the Home page.", fields: [
      { k: "title", l: "Title", req: true }, { k: "icon", l: "Icon", t: "select", opts: ICONS },
      { k: "text", l: "Short summary (cards)", t: "textarea", rows: 3 }, { k: "details", l: "Full description (Research page)", t: "textarea", rows: 7 },
      { k: "image", l: "Image", t: "image" }, { k: "imageCaption", l: "Image caption" },
      { k: "methods", l: "Methods", t: "lines", help: "One per line." },
      { k: "topics", l: "Publication topics linked to this theme", t: "lines", help: "One per line, exactly as written in the publication Topic field. Used to list the most cited papers." } ] },
    studySites: { label: "Study sites (map)", kind: "list", title: "name", sub: (x) => `${x.country} · ${x.lat}, ${x.lon}`, help: "Pins on the Research page map. Find coordinates by right-clicking a place in Google Maps.", fields: [
      { k: "name", l: "Place", req: true }, { k: "country", l: "Country" }, { k: "lat", l: "Latitude", t: "number", req: true, ph: "22.80" }, { k: "lon", l: "Longitude", t: "number", req: true, ph: "91.10" },
      { k: "focus", l: "What was studied there", t: "textarea", rows: 2 } ] },
    pages: { label: "Page banners", kind: "object", help: "The large photo at the top of each page. Upload your own photos or paste an image link. If you use someone else's photo, add it under Image credits.", fields: [
      { k: "homeImage", l: "Home banner", t: "image" }, { k: "homeCaption", l: "Home caption" },
      { k: "aboutImage", l: "About banner", t: "image" }, { k: "aboutCaption", l: "About caption" },
      { k: "researchImage", l: "Research banner", t: "image" }, { k: "researchCaption", l: "Research caption" },
      { k: "publicationsImage", l: "Publications banner", t: "image" }, { k: "publicationsCaption", l: "Publications caption" },
      { k: "labImage", l: "Lab banner", t: "image" }, { k: "labCaption", l: "Lab caption" },
      { k: "newsImage", l: "News banner", t: "image" }, { k: "newsCaption", l: "News caption" },
      { k: "contactImage", l: "Contact banner (also used on the Home call-to-action)", t: "image" }, { k: "contactCaption", l: "Contact caption" } ] },
    opportunities: { label: "Join the lab", kind: "list", title: "title", sub: (x) => x.text, fields: [
      { k: "title", l: "Title", req: true }, { k: "text", l: "Text", t: "textarea", rows: 3 } ] },
    credits: { label: "Image credits", kind: "list", title: "title", sub: (x) => `${x.author} · ${x.license}`, help: "Required for photos taken by other people (for example from Wikimedia Commons). Your own photos do not need an entry.", fields: [
      { k: "title", l: "Description", req: true }, { k: "author", l: "Photographer / author" }, { k: "license", l: "Licence", ph: "CC BY-SA 4.0" },
      { k: "source", l: "Source page URL" }, { k: "image", l: "Thumbnail", t: "image" } ] },
    publications: { label: "Publications", kind: "list", title: "title", sub: (x) => `${x.year || ""} · ${x.venue || ""}${x.selected ? " · ★ selected" : ""}`, search: true, sort: (a, b) => (b.year || 0) - (a.year || 0), doi: true,
      help: "Use “Add from DOI” to fill a new entry automatically. Mark the most important papers as Selected.", fields: [
      { k: "title", l: "Title", req: true, t: "textarea", rows: 2 }, { k: "authors", l: "Authors", help: "As they should appear, e.g. Salam, M.A., Paul, S.C." },
      { k: "venue", l: "Journal / venue" }, { k: "year", l: "Year", t: "number", req: true }, { k: "doi", l: "DOI", ph: "10.xxxx/xxxxx" },
      { k: "url", l: "Link (if no DOI)" }, { k: "citations", l: "Citations", t: "number" },
      { k: "topic", l: "Topic", t: "datalist", from: "publications.topic" }, { k: "type", l: "Type", t: "select", opts: ["journal", "conference", "book chapter", "book", "preprint", "report"] },
      { k: "selected", l: "Show as a selected publication", t: "check" } ] },
    positions: { label: "Positions", kind: "list", title: "role", sub: (x) => `${[x.start, x.end].filter(Boolean).join(" – ")} · ${x.org}`, help: "Newest first. Use the arrows to reorder.", fields: [
      { k: "role", l: "Role", req: true }, { k: "org", l: "Organisation", t: "textarea", rows: 2 }, { k: "place", l: "Place" },
      { k: "start", l: "Start year" }, { k: "end", l: "End year or “Present”" } ] },
    education: { label: "Education", kind: "list", title: "degree", sub: (x) => `${x.org} ${x.year || ""}`, fields: [
      { k: "degree", l: "Degree", req: true }, { k: "org", l: "Institution" }, { k: "place", l: "Country" }, { k: "year", l: "Year" } ] },
    awards: { label: "Awards", kind: "list", title: "title", sub: (x) => `${x.year} · ${x.org}`, fields: [
      { k: "title", l: "Award", req: true }, { k: "org", l: "Awarded by" }, { k: "year", l: "Year" } ] },
    supervision: { label: "Supervision", kind: "list", title: "label", sub: (x) => x.value, fields: [
      { k: "label", l: "Label", req: true }, { k: "value", l: "Number", req: true } ] },
    members: { label: "Lab members", kind: "list", title: "name", sub: (x) => `${x.role}${x.since ? " · since " + x.since : ""}`, fields: [
      { k: "name", l: "Name", req: true }, { k: "role", l: "Role", ph: "MSc student, Research Assistant…" }, { k: "since", l: "Since (year)" },
      { k: "topic", l: "Research topic", t: "textarea", rows: 2 }, { k: "photo", l: "Photo", t: "image" }, { k: "link", l: "Profile link" } ] },
    alumni: { label: "Alumni", kind: "list", title: "name", sub: (x) => x.role, fields: [
      { k: "name", l: "Name", req: true }, { k: "role", l: "Role in lab and years" }, { k: "now", l: "Current position" }, { k: "link", l: "Profile link" } ] },
    news: { label: "News", kind: "list", title: "title", sub: (x) => x.date, newFirst: true, help: "New items are added at the top.", fields: [
      { k: "date", l: "Date", ph: "2026-12-02 or Dec 2026", req: true }, { k: "title", l: "Headline", req: true }, { k: "text", l: "Short text", t: "textarea" },
      { k: "image", l: "Image", t: "image" }, { k: "link", l: "Link (optional)" } ] },
    conferences: { label: "Conferences", kind: "list", title: "title", sub: (x) => `${x.event || ""} ${x.year || ""}`, newFirst: true, fields: [
      { k: "title", l: "Presentation title", req: true }, { k: "authors", l: "Authors" }, { k: "event", l: "Conference" }, { k: "place", l: "Place" }, { k: "year", l: "Year" } ] },
    gallery: { label: "Lab album", kind: "list", title: "caption", sub: (x) => x.image, newFirst: true, fields: [
      { k: "image", l: "Photo", t: "image", req: true }, { k: "caption", l: "Caption" } ] },
    service: { label: "Service", kind: "object", fields: [
      { k: "title", l: "Heading" }, { k: "intro", l: "Intro line" }, { k: "items", l: "Items", t: "lines", help: "One per line." } ] },
    contact: { label: "Contact", kind: "object", fields: [
      { k: "email", l: "Email", t: "email" }, { k: "phone", l: "Phone" }, { k: "address", l: "Address", t: "lines", help: "One line per row." }, { k: "mapUrl", l: "Map link" } ] },
    links: { label: "Profile links", kind: "list", title: "label", sub: (x) => x.url, fields: [
      { k: "label", l: "Label", req: true }, { k: "url", l: "URL", req: true }, { k: "icon", l: "Icon", t: "select", opts: LINK_ICONS } ] },
    meta: { label: "Site settings", kind: "object", fields: [
      { k: "siteTitle", l: "Browser title" }, { k: "description", l: "Search description", t: "textarea", rows: 3 },
      { k: "metricsNote", l: "Note under metrics" }, { k: "lastUpdated", l: "Last updated", help: "Set automatically when you publish." } ] }
  };
  const ORDER = ["profile", "pages", "metrics", "research", "studySites", "publications", "positions", "education", "awards", "supervision", "members", "alumni", "opportunities", "news", "conferences", "gallery", "service", "contact", "links", "credits", "meta"];

  /* ---------- state ---------- */
  let data = null, current = "profile", dirty = false, query = "";

  function setDirty(v) {
    dirty = v;
    const s = $("#status");
    s.textContent = v ? "Unpublished changes (saved on this device)" : "Up to date with the live site";
    s.classList.toggle("dirty", v);
    try { v ? localStorage.setItem(DRAFT, JSON.stringify(data)) : localStorage.removeItem(DRAFT); } catch (e) { /* storage full or blocked */ }
  }
  function toast(msg, kind = "") {
    const t = $("#toast"); t.textContent = msg; t.className = "toast show " + kind;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.className = "toast"), 3600);
  }

  /* ---------- github ---------- */
  function cfg() {
    let c = {}; try { c = JSON.parse(localStorage.getItem(CFG) || "{}"); } catch (e) {}
    c.token = sessionStorage.getItem(TOK) || localStorage.getItem(TOK) || "";
    c.branch = c.branch || "main";
    return c;
  }
  const ghReady = () => { const c = cfg(); return c.owner && c.repo && c.token; };
  async function gh(path, opts = {}) {
    const c = cfg();
    const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/${path}`, {
      ...opts, headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${c.token}`, "X-GitHub-Api-Version": "2022-11-28", ...(opts.headers || {}) }
    });
    if (!res.ok) {
      let m = res.status + " " + res.statusText; try { m = (await res.json()).message || m; } catch (e) {}
      throw new Error(m);
    }
    return res.status === 204 ? null : res.json();
  }
  const b64 = (str) => { const bytes = new TextEncoder().encode(str); let bin = ""; bytes.forEach((b) => (bin += String.fromCharCode(b))); return btoa(bin); };
  const unb64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, "")), (c) => c.charCodeAt(0)));
  async function getFile(path) {
    const c = cfg();
    try { return await gh(`contents/${path}?ref=${encodeURIComponent(c.branch)}`); } catch (e) { if (/not found/i.test(e.message)) return null; throw e; }
  }
  async function putFile(path, contentB64, message) {
    const c = cfg(); const ex = await getFile(path);
    return gh(`contents/${path}`, { method: "PUT", body: JSON.stringify({ message, content: contentB64, branch: c.branch, ...(ex ? { sha: ex.sha } : {}) }) });
  }

  async function publish() {
    if (!ghReady()) { toast("Add your GitHub settings first.", "bad"); openSettings(); return; }
    const btn = $("#btnSave"); btn.disabled = true; btn.textContent = "Publishing…";
    try {
      data.meta = data.meta || {}; data.meta.lastUpdated = today();
      await putFile("data/site.json", b64(JSON.stringify(data, null, 2) + "\n"), `Update site content (${today()})`);
      setDirty(false); render();
      toast("Published. The live site updates in about a minute.", "good");
    } catch (e) { toast("Publish failed: " + e.message, "bad"); }
    finally { btn.disabled = false; btn.textContent = "Publish to GitHub"; }
  }

  /* images: resize in the browser, then commit to assets/uploads/ */
  function resize(file, max = 1600) {
    return new Promise((ok, bad) => {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { bad(new Error("Use a JPG, PNG or WebP image.")); return; }
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement("canvas"); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        cv.toBlob((b) => (b ? ok(b) : bad(new Error("Could not process image"))), "image/jpeg", 0.85);
      };
      img.onerror = () => bad(new Error("Could not read image")); img.src = url;
    });
  }
  async function uploadImage(file) {
    if (!ghReady()) throw new Error("Add GitHub settings first, or put the file in assets/uploads/ yourself and type its path.");
    const blob = await resize(file);
    const buf = new Uint8Array(await blob.arrayBuffer()); let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    const name = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "image";
    const path = `assets/uploads/${Date.now()}-${name}.jpg`;
    await putFile(path, btoa(bin), `Upload ${path}`);
    return path;
  }

  /* ---------- rendering ---------- */
  function count(key) { const v = data[key]; return Array.isArray(v) ? v.length : ""; }
  function renderNav() {
    $("#sideNav").innerHTML = ORDER.map((k) => `<li><button data-k="${k}" aria-current="${k === current}">${esc(S[k].label)}<span class="n">${count(k)}</span></button></li>`).join("");
  }
  function render() {
    renderNav();
    const sc = S[current], m = $("#main");
    let h = `<h1>${esc(sc.label)}</h1>${sc.help ? `<p class="sub">${esc(sc.help)}</p>` : ""}`;
    if (sc.kind === "object") {
      h += `<form class="card" id="objForm" novalidate>${fieldsHtml(sc.fields, data[current] || {})}
        <div class="tools" style="justify-content:flex-end;margin:0"><button class="btn btn--solid" type="submit">Apply changes</button></div></form>`;
      m.innerHTML = h; bindFields(m); $("#objForm").addEventListener("submit", (e) => { e.preventDefault(); const v = readFields(sc.fields, e.target); if (!v) return; data[current] = { ...(data[current] || {}), ...v }; setDirty(true); toast("Changes applied. Publish when ready."); });
      return;
    }
    const list = data[current] = data[current] || [];
    h += `<div class="tools">${sc.search ? `<input type="search" id="q" placeholder="Search ${esc(sc.label.toLowerCase())}" value="${esc(query)}" aria-label="Search">` : ""}
      ${sc.doi ? `<button class="btn btn--ghost" id="btnCites">Refresh citation counts</button>` : ""}
      <button class="btn btn--solid" id="btnAdd">+ Add ${esc(sc.label.toLowerCase().replace(/s$/, ""))}</button></div>`;
    const q = query.toLowerCase();
    const idx = list.map((x, i) => i).filter((i) => !q || JSON.stringify(list[i]).toLowerCase().includes(q));
    if (sc.sort) idx.sort((a, b) => sc.sort(list[a], list[b]));
    h += idx.length ? `<ul class="rows">${idx.map((i) => {
      const x = list[i];
      return `<li class="row"><div><div class="row__t">${esc(x[sc.title] || "(untitled)")}</div><div class="row__s">${esc(sc.sub ? sc.sub(x) : "")}</div></div>
        <div class="row__a">${sc.sort ? "" : `<button class="btn btn--sm" data-act="up" data-i="${i}" aria-label="Move up" ${i === 0 ? "disabled" : ""}>↑</button>
        <button class="btn btn--sm" data-act="down" data-i="${i}" aria-label="Move down" ${i === list.length - 1 ? "disabled" : ""}>↓</button>`}
        <button class="btn btn--sm" data-act="edit" data-i="${i}">Edit</button>
        <button class="btn btn--sm btn--danger" data-act="del" data-i="${i}">Delete</button></div></li>`;
    }).join("")}</ul>` : `<div class="rows"><p class="empty">${q ? "Nothing matches your search." : "Nothing here yet. Use the Add button."}</p></div>`;
    m.innerHTML = h;
    $("#btnAdd").onclick = () => openEditor(-1);
    if (sc.search) $("#q").addEventListener("input", (e) => { query = e.target.value; const pos = e.target.selectionStart; render(); const qi = $("#q"); qi.focus(); qi.setSelectionRange(pos, pos); });
    if (sc.doi) $("#btnCites").onclick = refreshCitations;
    m.querySelector(".rows").addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const i = +b.dataset.i;
      if (b.dataset.act === "edit") openEditor(i);
      if (b.dataset.act === "up" && i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; setDirty(true); render(); }
      if (b.dataset.act === "down" && i < list.length - 1) { [list[i + 1], list[i]] = [list[i], list[i + 1]]; setDirty(true); render(); }
      if (b.dataset.act === "del") {
        if (b.dataset.sure) { list.splice(i, 1); setDirty(true); render(); toast("Deleted. Publish to remove it from the live site."); }
        else { b.dataset.sure = "1"; b.textContent = "Confirm delete"; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = "Delete"; } }, 4000); }
      }
    });
  }

  function val(o, f) {
    const v = o[f.k];
    if (f.t === "lines") return (v || []).join("\n");
    if (f.t === "paras") return (v || []).join("\n\n");
    return v ?? "";
  }
  function fieldsHtml(fields, o) {
    return fields.map((f) => {
      const id = "f_" + f.k, v = val(o, f), req = f.req ? " required" : "";
      const help = f.help ? `<small>${esc(f.help)}</small>` : "";
      if (f.t === "check") return `<label class="check"><input type="checkbox" name="${f.k}" ${v ? "checked" : ""}> ${esc(f.l)}</label>`;
      let input;
      if (f.t === "textarea" || f.t === "lines" || f.t === "paras") input = `<textarea id="${id}" name="${f.k}" rows="${f.rows || (f.t === "paras" ? 9 : 4)}"${req}>${esc(v)}</textarea>`;
      else if (f.t === "select") input = `<select id="${id}" name="${f.k}">${f.opts.map((o2) => `<option ${o2 === v ? "selected" : ""}>${esc(o2)}</option>`).join("")}</select>`;
      else if (f.t === "datalist") {
        const [sec, key] = f.from.split("."); const opts = [...new Set((data[sec] || []).map((x) => x[key]).filter(Boolean))];
        input = `<input id="${id}" name="${f.k}" list="${id}_l" value="${esc(v)}"><datalist id="${id}_l">${opts.map((x) => `<option value="${esc(x)}">`).join("")}</datalist>`;
      } else if (f.t === "image") {
        input = `<div class="img"><img src="${esc(v || "assets/img/favicon.svg")}" alt="" data-prev>
          <div class="col"><input id="${id}" name="${f.k}" value="${esc(v)}" placeholder="assets/uploads/photo.jpg or https://…"${req}>
          <label class="btn btn--sm btn--ghost" style="align-self:flex-start">Upload image<input type="file" accept="image/jpeg,image/png,image/webp" data-up="${f.k}" hidden></label></div></div>`;
      } else input = `<input id="${id}" name="${f.k}" type="${f.t === "number" ? "number" : f.t === "email" ? "email" : "text"}"${f.t === "number" ? ' step="any"' : ""} value="${esc(v)}" placeholder="${esc(f.ph || "")}"${req}>`;
      return `<div class="f"><span><label for="${id}">${esc(f.l)}${f.req ? " *" : ""}</label></span>${input}${help}<span class="err" data-err="${f.k}"></span></div>`;
    }).join("");
  }
  function bindFields(root) {
    root.querySelectorAll("[data-up]").forEach((inp) => inp.addEventListener("change", async () => {
      const file = inp.files[0]; if (!file) return;
      const target = root.querySelector(`[name="${inp.dataset.up}"]`), prev = inp.closest(".img").querySelector("[data-prev]");
      toast("Uploading image…");
      try { const p = await uploadImage(file); target.value = p; prev.src = URL.createObjectURL(file); toast("Image uploaded.", "good"); }
      catch (e) { toast(e.message, "bad"); }
      inp.value = "";
    }));
    root.querySelectorAll('.img input[name]').forEach((i) => i.addEventListener("change", () => { const p = i.closest(".img").querySelector("[data-prev]"); if (i.value) p.src = i.value; }));
  }
  function readFields(fields, form) {
    const out = {}; let ok = true;
    fields.forEach((f) => {
      const el = form.elements[f.k]; const err = form.querySelector(`[data-err="${f.k}"]`);
      if (!el) return;
      let v;
      if (f.t === "check") v = el.checked;
      else if (f.t === "lines") v = el.value.split("\n").map((s) => s.trim()).filter(Boolean);
      else if (f.t === "paras") v = el.value.split(/\n\s*\n/).map((s) => s.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
      else if (f.t === "number") v = el.value === "" ? "" : Number(el.value);
      else v = el.value.trim();
      if (f.k === "doi" && v) v = v.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").trim();
      const empty = v === "" || (Array.isArray(v) && !v.length);
      if (err) err.textContent = f.req && empty ? "This field is required." : "";
      if (f.req && empty) ok = false;
      out[f.k] = v;
    });
    if (!ok) form.querySelector(".err:not(:empty)")?.closest(".f")?.querySelector("input,textarea,select")?.focus();
    return ok ? out : null;
  }

  /* ---------- item editor ---------- */
  let editIdx = -1;
  function openEditor(i) {
    const sc = S[current]; editIdx = i;
    const item = i >= 0 ? data[current][i] : {};
    $("#editorTitle").textContent = (i >= 0 ? "Edit " : "Add ") + sc.label.toLowerCase().replace(/s$/, "");
    $("#editorBody").innerHTML = (sc.doi && i < 0 ? `<div class="doi"><input id="doiIn" placeholder="Paste a DOI, e.g. 10.1016/j.envres.2024.118551" aria-label="DOI"><button type="button" class="btn btn--ghost" id="doiGo">Add from DOI</button></div>` : "") + fieldsHtml(sc.fields, item);
    bindFields($("#editorBody"));
    if (sc.doi && i < 0) $("#doiGo").onclick = () => fillFromDoi($("#doiIn").value);
    $("#editor").showModal();
    $("#editorBody").querySelector("input,textarea")?.focus();
  }
  $("#editorForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const sc = S[current]; const v = readFields(sc.fields, e.target); if (!v) return;
    const list = data[current];
    if (editIdx >= 0) list[editIdx] = { ...list[editIdx], ...v };
    else { const it = { id: uid(current[0]), ...v }; sc.newFirst || sc.sort ? list.unshift(it) : list.push(it); }
    $("#editor").close(); setDirty(true); render(); toast("Saved. Publish when ready.");
  });
  document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));

  async function fillFromDoi(raw) {
    const doi = String(raw || "").trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
    if (!/^10\.\S+\/\S+/.test(doi)) { toast("That does not look like a DOI.", "bad"); return; }
    if ((data.publications || []).some((p) => (p.doi || "").toLowerCase() === doi.toLowerCase())) { toast("This DOI is already in the list.", "bad"); return; }
    toast("Looking up DOI…");
    try {
      const r = await fetch("https://api.crossref.org/works/" + encodeURIComponent(doi));
      if (!r.ok) throw new Error("DOI not found on Crossref");
      const w = (await r.json()).message;
      const f = $("#editorForm").elements;
      const ini = (g) => String(g || "").split(/[\s-]+/).filter(Boolean).map((x) => x[0].toUpperCase() + ".").join("");
      f.title.value = (w.title || [""])[0].replace(/<[^>]+>/g, "");
      f.authors.value = (w.author || []).map((a) => a.family ? `${a.family}, ${ini(a.given)}` : a.name).join(", ");
      f.venue.value = (w["container-title"] || [""])[0] || w.publisher || "";
      f.year.value = (w.issued?.["date-parts"]?.[0]?.[0]) || (w.published?.["date-parts"]?.[0]?.[0]) || "";
      f.doi.value = doi; f.citations.value = w["is-referenced-by-count"] ?? "";
      f.type.value = /proceedings/.test(w.type) ? "conference" : /posted-content/.test(w.type) ? "preprint" : /chapter/.test(w.type) ? "book chapter" : "journal";
      toast("Filled from Crossref. Check the details, pick a topic, then save.", "good");
    } catch (e) { toast(e.message, "bad"); }
  }

  async function refreshCitations() {
    const pubs = (data.publications || []).filter((p) => p.doi);
    if (!pubs.length) return;
    const btn = $("#btnCites"); btn.disabled = true; btn.textContent = "Updating…";
    let changed = 0;
    try {
      for (let i = 0; i < pubs.length; i += 40) {
        const chunk = pubs.slice(i, i + 40);
        const r = await fetch("https://api.openalex.org/works?per-page=50&select=doi,cited_by_count&filter=doi:" + chunk.map((p) => encodeURIComponent(p.doi)).join("|"));
        if (!r.ok) throw new Error("OpenAlex request failed");
        (await r.json()).results.forEach((w) => {
          const d = (w.doi || "").replace(/^https:\/\/doi\.org\//, "").toLowerCase();
          const p = pubs.find((x) => x.doi.toLowerCase() === d);
          if (p && w.cited_by_count > (p.citations || 0)) { p.citations = w.cited_by_count; changed++; }
        });
      }
      if (changed) setDirty(true);
      render(); toast(changed ? `Updated ${changed} citation counts from OpenAlex.` : "Citation counts are already up to date.", "good");
    } catch (e) { toast(e.message, "bad"); btn.disabled = false; btn.textContent = "Refresh citation counts"; }
  }

  /* ---------- settings ---------- */
  function openSettings() {
    const c = cfg(), f = $("#settingsForm").elements;
    f.owner.value = c.owner || ""; f.repo.value = c.repo || ""; f.branch.value = c.branch || "main"; f.token.value = c.token || "";
    f.remember.checked = !!localStorage.getItem(TOK); $("#setMsg").textContent = "";
    $("#settings").showModal();
  }
  function saveSettings() {
    const f = $("#settingsForm").elements;
    localStorage.setItem(CFG, JSON.stringify({ owner: f.owner.value.trim(), repo: f.repo.value.trim(), branch: f.branch.value.trim() || "main" }));
    sessionStorage.setItem(TOK, f.token.value.trim());
    if (f.remember.checked) localStorage.setItem(TOK, f.token.value.trim()); else localStorage.removeItem(TOK);
  }
  $("#settingsForm").addEventListener("submit", (e) => { e.preventDefault(); saveSettings(); $("#settings").close(); toast("Settings saved.", "good"); });
  $("#btnTest").addEventListener("click", async () => {
    saveSettings(); const m = $("#setMsg"); m.textContent = "Checking…";
    try { const r = await gh(""); const f = await getFile("data/site.json");
      m.textContent = `Connected to ${r.full_name}. ${r.permissions?.push ? "Write access confirmed." : "Warning: this token cannot write."} ${f ? "data/site.json found." : "data/site.json not found on this branch."}`;
    } catch (e) { m.textContent = "Connection failed: " + e.message; }
  });

  /* ---------- load ---------- */
  async function loadLive() {
    if (ghReady()) {
      try { const f = await getFile("data/site.json"); if (f) return JSON.parse(unb64(f.content)); } catch (e) { console.warn(e); }
    }
    const r = await fetch("data/site.json?v=" + Date.now(), { cache: "no-store" });
    if (!r.ok) throw new Error("Could not load data/site.json");
    return r.json();
  }
  async function init(forceLive) {
    let draft = null; try { draft = JSON.parse(localStorage.getItem(DRAFT) || "null"); } catch (e) {}
    if (draft && !forceLive) { data = draft; setDirty(true); toast("Restored your unpublished changes from this device."); }
    else { data = await loadLive(); setDirty(false); }
    render();
  }

  $("#sideNav").addEventListener("click", (e) => { const b = e.target.closest("button[data-k]"); if (!b) return; current = b.dataset.k; query = ""; render(); $("#main").focus({ preventScroll: true }); scrollTo({ top: 0 }); });
  $("#btnSettings").addEventListener("click", openSettings);
  $("#btnSave").addEventListener("click", publish);
  $("#btnDownload").addEventListener("click", () => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" }));
    a.download = "site.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $("#btnPreview").addEventListener("click", () => { try { localStorage.setItem(DRAFT, JSON.stringify(data)); } catch (e) {} });
  $("#btnReload").addEventListener("click", async () => {
    if (dirty && !$("#btnReload").dataset.sure) { $("#btnReload").dataset.sure = 1; $("#btnReload").textContent = "Click again to discard local changes"; return; }
    delete $("#btnReload").dataset.sure; $("#btnReload").textContent = "Reload from live site";
    localStorage.removeItem(DRAFT); await init(true); toast("Loaded the live version.");
  });
  $("#btnImport").addEventListener("click", () => $("#fileImport").click());
  $("#fileImport").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { const d = JSON.parse(await f.text()); if (!d.profile) throw new Error("This is not a site.json file."); data = d; setDirty(true); render(); toast("Imported. Publish when ready.", "good"); }
    catch (err) { toast(err.message, "bad"); }
    e.target.value = "";
  });

  init().catch((e) => { $("#main").innerHTML = `<p class="empty">${esc(e.message)}. Open this page through GitHub Pages or a local server.</p>`; $("#status").textContent = "Error"; });
})();
