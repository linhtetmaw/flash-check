(() => {
  "use strict";
  const C = window.CONFIG;
  const D = window.DEVICES;
  const $ = (s) => document.querySelector(s);

  /* ---------------- Google Analytics (GA4) ----------------
     Off until CONFIG.analyticsId holds a Measurement ID ("G-XXXXXXXXXX"). */
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  if (C.analyticsId) {
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(C.analyticsId);
    document.head.appendChild(tag);
    gtag("js", new Date());
    gtag("config", C.analyticsId);
  }
  const track = (name, params) => { if (C.analyticsId) gtag("event", name, params || {}); };

  const brandSel = $("#brand");
  const brandBtn = $("#brand-btn");
  const brandLabel = $("#brand-label");
  const BRAND_PLACEHOLDER = brandLabel.textContent;
  const modelBtn = $("#model-btn");
  const modelLabel = $("#model-label");
  const sheet = $("#model-sheet");
  const searchInput = $("#model-search");
  const modelList = $("#model-list");
  const MODEL_PLACEHOLDER = modelLabel.textContent;
  const MODEL_SEARCH = searchInput.placeholder;
  const ramGroup = $("#ram-group");
  const ramOptions = $("#ram-options");
  const checkBtn = $("#check-btn");
  const result = $("#screen-result");

  let sheetMode = "model"; // what the picker panel is listing: "brand" or "model"
  let modelIdx = null; // index into DEVICES[brand]
  let ramChoice = null; // selected RAM in GB
  let current = null; // last result
  let cardPromise = null; // pre-rendered share image (Promise<Blob|null>)
  const lastPick = {};

  /* ---------------- helpers ---------------- */
  const pick = (key, list) => {
    if (list.length < 2) return list[0];
    let i;
    do i = Math.floor(Math.random() * list.length); while (i === lastPick[key]);
    lastPick[key] = i;
    return list[i];
  };
  const fmt = (n) => String(Math.round(n * 10) / 10);
  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = () => /Android/i.test(navigator.userAgent);

  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function showScreen(id) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
    document.body.dataset.screen = id.replace("screen-", "");
    window.scrollTo(0, 0);
  }

  /* ---------------- static bits ---------------- */
  document.querySelectorAll(".download-link").forEach((a) => {
    a.href = C.downloadUrl;
    a.addEventListener("click", () => track("download_click", { result: current && current.ok ? "compatible" : "not_compatible" }));
  });
  $("#storage-note").textContent = C.cautions[0];
  $("#download-hint").textContent = C.downloadHint;
  // Title: Burmese in the title font, English words in the Latin font.
  const titleParts = (t) => t.split(/([A-Za-z0-9][A-Za-z0-9 ]*[A-Za-z0-9]|[A-Za-z0-9])/).filter(Boolean)
    .map((s) => ({ text: s, en: /^[A-Za-z0-9]/.test(s) }));
  titleParts(C.text.resultTitle).forEach((p) => {
    const el = document.createElement("span");
    if (p.en) el.className = "en";
    el.textContent = p.text;
    $("#result-title").appendChild(el);
  });

  /* ---------------- brand → model → RAM ---------------- */
  Object.keys(D).forEach((b) => brandSel.add(new Option(b, b)));

  const currentDevice = () => (brandSel.value && modelIdx !== null ? D[brandSel.value][modelIdx] : null);

  function setModel(i) {
    modelIdx = i;
    const d = currentDevice();
    modelLabel.textContent = d ? d.model : MODEL_PLACEHOLDER;
    modelBtn.classList.toggle("placeholder", !d);
    renderRams();
  }

  function setBrand(b) {
    brandSel.value = b || "";
    if (!b) brandSel.selectedIndex = 0;
    brandLabel.textContent = b || BRAND_PLACEHOLDER;
    brandBtn.classList.toggle("placeholder", !b);
    modelBtn.disabled = !b;
    setModel(null);
  }

  /* ---------------- model picker (search sheet) ---------------- */
  const norm = (t) => t.toLowerCase().replace(/[^a-z0-9+]/g, "");

  // "a15", "s24 ultra", "note 9" all work; a match must start at a word or at a
  // letter/number boundary, so "a5" finds Galaxy A5x but not "Ultra 5G".
  const isDigit = (c) => c >= "0" && c <= "9";
  function indexName(model) {
    let key = "";
    const starts = new Set();
    model.toLowerCase().split(/\s+/).forEach((tok) => {
      const t = norm(tok);
      if (!t) return;
      starts.add(key.length);
      key += t;
    });
    return { key, starts };
  }
  function matches(word, { key, starts }) {
    for (let i = key.indexOf(word); i >= 0; i = key.indexOf(word, i + 1)) {
      if (starts.has(i) || isDigit(key[i - 1]) !== isDigit(word[0])) return true;
    }
    return false;
  }

  /* "Can't find your model?" box — the player types the model and picks RAM,
     gets the result straight away, and the request is saved to a Google Form
     (CONFIG.requestForm) linked to the phone-list spreadsheet. */
  const requested = new Set();
  const REQUEST_LIMIT = 3; // saved requests per visit (the result still shows after that)
  function requestBox(brand, typed) {
    const F = C.requestForm;
    if (!F || !F.action || !F.modelField) return null;
    const el = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    };
    const li = el("li", "request");
    const hint = el("p", "request-hint", F.hint);
    const input = el("input");
    input.type = "text";
    input.maxLength = 60;
    input.value = typed.slice(0, 60);
    input.placeholder = F.placeholder;
    input.setAttribute("aria-label", F.title);
    input.autocomplete = "off";
    const select = el("select");
    select.setAttribute("aria-label", F.ramPlaceholder);
    select.append(new Option(F.ramPlaceholder, ""));
    F.ramOptions.forEach((o, i) => select.append(new Option(o.label, String(i))));
    const btn = el("button", "request-send", F.send);
    btn.type = "button";
    const row = el("div", "request-row");
    row.append(select, btn);

    const send = () => {
      const model = input.value.trim().replace(/\s+/g, " ");
      if (model.length < 2) return input.focus();
      const opt = F.ramOptions[select.value];
      if (!opt) return select.focus();
      // "Brand Model" in one answer; brand words the player already typed are not repeated
      const prefix = brand.split(" ").filter((w) => !model.toLowerCase().includes(w.toLowerCase()));
      const name = [...prefix, model].join(" ");

      const key = name.toLowerCase();
      if (!requested.has(key) && requested.size < REQUEST_LIMIT) {
        requested.add(key);
        const body = new URLSearchParams();
        if (F.brandField) body.append(F.brandField, brand);
        body.append(F.modelField, F.brandField ? model : name);
        if (F.ramField) body.append(F.ramField, opt.label);
        // Google Forms gives no readable reply to other sites, so this is fire-and-forget.
        fetch(F.action, { method: "POST", mode: "no-cors", body, keepalive: true }).catch(() => requested.delete(key));
      }

      const ok = opt.ram >= C.requirements.android.minRam;
      closeSheet();
      track("model_request", { model_name: name, ram_gb: opt.ram });
      showResult({ brand: "(typed)", source: "typed", name, ram: opt.ram, ramText: opt.label, ok, reasons: ok ? [] : [C.ramFailMessage] });
    };
    btn.addEventListener("click", send);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); select.value ? send() : select.focus(); }
    });
    li.append(el("p", "request-title", F.title), hint, input, row);
    return li;
  }

  function renderBrandList() {
    const raw = searchInput.value.trim();
    const q = norm(raw);
    const brands = Object.keys(D);
    const hits = brands.filter((b) => norm(b).includes(q));
    $("#search-clear").hidden = !raw;
    $("#sheet-count").textContent = raw ? `${hits.length} / ${brands.length}` : "";
    modelList.innerHTML = "";
    if (!hits.length) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = C.requestForm.noBrand;
      modelList.appendChild(li);
    }
    hits.forEach((b) => {
      const li = document.createElement("li");
      li.setAttribute("role", "presentation");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "model-opt";
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(b === brandSel.value));
      const name = document.createElement("span");
      name.textContent = b;
      const count = document.createElement("small");
      count.textContent = `${D[b].length} models`;
      btn.append(name, count);
      btn.addEventListener("click", () => {
        setBrand(b);
        track("select_brand", { brand: b });
        openSheet("model"); // go straight to picking the model
      });
      li.appendChild(btn);
      modelList.appendChild(li);
    });
    // "Can't find your phone?" box: always under the brand list
    const box = requestBox("", hits.length ? "" : raw);
    if (box) modelList.appendChild(box);
  }

  function renderModelList() {
    if (sheetMode === "brand") return renderBrandList();
    const raw = searchInput.value.trim();
    const words = raw.toLowerCase().split(/\s+/).map(norm).filter(Boolean);
    const brand = brandSel.value;
    const list = D[brand];
    const hits = list.map((d, i) => ({ d, i })).filter(({ d }) => {
      const idx = indexName(d.model);
      return words.every((w) => matches(w, idx));
    });

    $("#search-clear").hidden = !raw;
    $("#sheet-count").textContent = raw ? `${hits.length} / ${list.length}` : `${list.length} models`;
    modelList.innerHTML = "";

    if (!hits.length) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = "ဒီအမည်နဲ့ မော်ဒယ် မတွေ့ပါ။ စာလုံးပေါင်း ပြန်စစ်ကြည့်ပါ။";
      modelList.appendChild(li);
      return;
    }
    let lastGroup;
    hits.forEach(({ d, i }) => {
      if (d.group && d.group !== lastGroup) {
        lastGroup = d.group;
        const g = document.createElement("li");
        g.className = "group";
        g.setAttribute("role", "presentation");
        g.textContent = d.group;
        modelList.appendChild(g);
      }
      const li = document.createElement("li");
      li.setAttribute("role", "presentation");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "model-opt";
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(i === modelIdx));
      const name = document.createElement("span");
      // highlight the typed text when it appears as-is in the name
      const at = raw ? d.model.toLowerCase().indexOf(raw.toLowerCase()) : -1;
      if (at >= 0) {
        const mark = document.createElement("mark");
        mark.textContent = d.model.slice(at, at + raw.length);
        name.append(d.model.slice(0, at), mark, d.model.slice(at + raw.length));
      } else name.textContent = d.model;
      const ram = document.createElement("small");
      ram.textContent = d.rams.map(fmt).join(" / ") + " GB";
      btn.append(name, ram);
      btn.addEventListener("click", () => {
        setModel(i);
        closeSheet();
      });
      li.appendChild(btn);
      modelList.appendChild(li);
    });
  }

  function openSheet(mode) {
    sheetMode = mode === "brand" ? "brand" : "model";
    if (sheetMode === "model" && !brandSel.value) return;
    $("#sheet-title").textContent = sheetMode === "brand" ? C.requestForm.brandTitle : brandSel.value;
    searchInput.placeholder = sheetMode === "brand" ? C.requestForm.brandSearch : MODEL_SEARCH;
    searchInput.value = "";
    renderModelList();
    sheet.hidden = false;
    document.body.classList.add("sheet-open");
    modelList.scrollTop = 0;
    const sel = modelList.querySelector('[aria-selected="true"]');
    if (sel) sel.scrollIntoView({ block: "center" });
    // Only auto-focus where it won't pop a keyboard over the list
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) searchInput.focus();
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true;
    document.body.classList.remove("sheet-open");
    (sheetMode === "brand" ? brandBtn : modelBtn).focus({ preventScroll: true });
  }

  brandBtn.addEventListener("click", () => openSheet("brand"));
  modelBtn.addEventListener("click", () => openSheet("model"));
  $("#sheet-close").addEventListener("click", closeSheet);
  sheet.addEventListener("click", (e) => e.target === sheet && closeSheet());
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeSheet());
  searchInput.addEventListener("input", () => {
    renderModelList();
    modelList.scrollTop = 0;
  });
  searchInput.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const first = modelList.querySelector(".model-opt");
    if (first) first.click();
  });
  $("#search-clear").addEventListener("click", () => {
    searchInput.value = "";
    renderModelList();
    searchInput.focus();
  });

  function renderRams() {
    const device = currentDevice();
    ramChoice = null;
    ramOptions.innerHTML = "";
    ramGroup.hidden = !device;
    if (device) {
      device.rams.forEach((gb) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ram-btn";
        b.setAttribute("aria-pressed", "false");
        b.dataset.gb = gb;
        b.innerHTML = `${fmt(gb)}<small>GB</small>`;
        b.addEventListener("click", () => chooseRam(gb));
        ramOptions.appendChild(b);
      });
      if (device.rams.length === 1) chooseRam(device.rams[0]);
    }
    updateBtn();
  }
  function chooseRam(gb) {
    ramChoice = gb;
    ramOptions.querySelectorAll(".ram-btn").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.gb) === gb)));
    updateBtn();
  }
  function updateBtn() {
    checkBtn.disabled = !(currentDevice() && ramChoice);
  }

  /* ---------------- evaluation ---------------- */
  function evaluate(device, ram) {
    if (typeof device.ok === "boolean") return { ok: device.ok, reasons: [] };
    const req = C.requirements[device.os];
    const reasons = [];
    if (device.ver < req.minVersion) reasons.push(`${req.label} ${fmt(device.ver)} — ${req.label} ${fmt(req.minVersion)} နှင့်အထက် လိုအပ်ပါတယ်`);
    if (ram < req.minRam) reasons.unshift(C.ramFailMessage);
    return { ok: reasons.length === 0, reasons };
  }

  $("#check-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (checkBtn.disabled) return;
    const brand = brandSel.value;
    const device = currentDevice();
    const ram = ramChoice;
    const { ok, reasons } = evaluate(device, ram);
    const lead = brand.split(" ")[0].toLowerCase();
    showResult({
      brand, source: "listed",
      name: device.model.toLowerCase().startsWith(lead)
        ? device.model
        : `${brand.split(" ").filter((w) => !device.model.toLowerCase().startsWith(w.toLowerCase())).join(" ")} ${device.model}`,
      ram, ok, reasons,
    });
  });

  // Builds the result (sticker, notes) and shows it after the short loading screen.
  function showResult({ brand, source, name, ram, ramText, ok, reasons }) {
    const k = ok ? "pass" : "fail";
    track("check_result", { result: ok ? "compatible" : "not_compatible", brand, model_name: name, ram_gb: ram, source });
    current = {
      name, ram, ramText, ok, reasons,
      notes: ok ? C.cautions : [],
      sticker: pick("s" + k, C.stickers[k]),
      caption: pick("c" + k, C.captions[k]) || "",
    };

    const loading = $("#loading");
    loading.hidden = false;
    const preload = new Promise((res) => {
      const im = new Image();
      im.onload = im.onerror = res;
      im.src = current.sticker;
    });
    Promise.all([preload, new Promise((r) => setTimeout(r, 900))]).then(() => {
      loading.hidden = true;
      renderResult();
    });
  }

  function renderResult() {
    const { name, ram, ramText, ok, reasons, notes, sticker, caption } = current;
    result.classList.toggle("pass", ok);
    result.classList.toggle("fail", !ok);
    document.body.dataset.result = ok ? "pass" : "fail";

    $("#sticker-img").src = sticker;
    $("#sticker-caption").textContent = caption;
    const card = $(".sticker-card");
    card.classList.remove("pop");
    void card.offsetWidth;
    card.classList.add("pop");

    const dline = $("#device-line");
    dline.innerHTML = "";
    const b = document.createElement("b");
    b.textContent = name;
    dline.append(b, ` · RAM ${ramText || fmt(ram) + "GB"}`);

    const ul = $("#reasons");
    ul.innerHTML = "";
    reasons.forEach((t) => {
      const li = document.createElement("li");
      li.textContent = t;
      ul.appendChild(li);
    });
    if (notes.length) {
      const li = document.createElement("li");
      li.className = "info caution";
      const h = document.createElement("b");
      h.textContent = C.cautionTitle;
      li.appendChild(h);
      notes.forEach((t) => {
        const p = document.createElement("span");
        p.textContent = t;
        li.appendChild(p);
      });
      ul.appendChild(li);
    }

    showScreen("screen-result");
    // Pre-render the share image so Share/Save respond instantly
    // (mobile browsers require navigator.share to run right after the tap).
    cardPromise = buildCard().catch((err) => {
      console.error(err);
      return null;
    });
  }

  $("#retry-btn").addEventListener("click", () => {
    setBrand(null);
    showScreen("screen-check");
  });

  /* ---------------- share image (canvas) ---------------- */
  function loadImage(src) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = src;
    });
  }

  const segmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("my", { granularity: "word" }) : null;
  const segments = (text) => (segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : text.split(/(\s+)/));
  // Wraps Burmese/English text to fit maxW. Respects explicit \n.
  function wrap(ctx, text, maxW) {
    const lines = [];
    text.split("\n").forEach((para) => {
      let line = "";
      for (const seg of segments(para)) {
        const test = line + seg;
        if (ctx.measureText(test).width > maxW && line.trim()) {
          lines.push(line.trim());
          line = seg.trimStart();
        } else line = test;
      }
      lines.push(line.trim());
    });
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  async function buildCard() {
    const { name, ok, sticker, caption, reasons } = current;
    const MY = '"Z06 Walone", "Noto Sans Myanmar", "Myanmar Text", "Pyidaungsu", sans-serif';
    const TITLE = '"Z08 Strong", "Z06 Walone", "Noto Sans Myanmar", sans-serif';
    const EN = '"Roboto Condensed", "Arial Narrow", sans-serif';
    try {
      await Promise.all([
        document.fonts.load(`700 40px "Z06 Walone"`, "မြန်မာ"),
        document.fonts.load(`700 40px "Z08 Strong"`, "မြန်မာ"),
        document.fonts.load(`800 40px "Roboto Condensed"`),
      ]);
    } catch (_) {}

    const W = 1080, H = 1350;
    const accent = ok ? "#1aa3ff" : "#ff4d4d";
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext("2d");

    // background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#4b525d");
    bg.addColorStop(1, "#2f353e");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W / 2, H * 0.7, 50, W / 2, H * 0.7, W * 0.8);
    glow.addColorStop(0, "rgba(255,255,255,.08)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // title with brackets
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const parts = titleParts(C.text.resultTitle).map((p) => {
      const font = p.en ? `700 46px ${EN}` : `700 66px ${TITLE}`;
      ctx.font = font;
      return { text: p.text, font, w: ctx.measureText(p.text).width };
    });
    const tw = parts.reduce((a, p) => a + p.w, 0);
    const tg = ctx.createLinearGradient(0, 50, 0, 120);
    tg.addColorStop(0, "#ffffff");
    tg.addColorStop(1, "#c9d0d9");
    ctx.fillStyle = tg;
    ctx.textAlign = "left";
    let tx = W / 2 - tw / 2;
    parts.forEach((p) => {
      ctx.font = p.font;
      ctx.fillText(p.text, tx, 110);
      tx += p.w;
    });
    ctx.textAlign = "center";
    ctx.strokeStyle = "#1aa3ff";
    ctx.lineWidth = 6;
    const bx1 = W / 2 - tw / 2 - 30, bx2 = W / 2 + tw / 2 + 30, by1 = 56, by2 = 132;
    ctx.beginPath();
    ctx.moveTo(bx1 + 18, by1); ctx.lineTo(bx1, by1); ctx.lineTo(bx1, by2); ctx.lineTo(bx1 + 18, by2);
    ctx.moveTo(bx2 - 18, by1); ctx.lineTo(bx2, by1); ctx.lineTo(bx2, by2); ctx.lineTo(bx2 - 18, by2);
    ctx.stroke();

    // sticker with glowing frame
    const sx = 90, sy = 180, ss = 900;
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 50;
    ctx.fillStyle = accent;
    roundRect(ctx, sx - 6, sy - 6, ss + 12, ss + 12, 14);
    ctx.fill();
    ctx.restore();
    ctx.save();
    roundRect(ctx, sx, sy, ss, ss, 8);
    ctx.clip();
    try {
      const im = await loadImage(sticker);
      const iw = im.naturalWidth || 800, ih = im.naturalHeight || 800;
      const s = Math.max(ss / iw, ss / ih);
      ctx.drawImage(im, sx + (ss - iw * s) / 2, sy + (ss - ih * s) / 2, iw * s, ih * s);
    } catch (_) {
      ctx.fillStyle = "#222";
      ctx.fillRect(sx, sy, ss, ss);
    }
    ctx.restore();

    // caption
    ctx.font = `900 50px ${MY}`;
    const capLines = caption ? wrap(ctx, caption, ss - 60) : [];
    const lh = 92;
    let cy = sy + ss - 50 - (capLines.length - 1) * lh;
    ctx.lineJoin = "round";
    capLines.forEach((l) => {
      ctx.lineWidth = 16;
      ctx.strokeStyle = "#000";
      ctx.strokeText(l, W / 2, cy);
      ctx.fillStyle = "#fff";
      ctx.fillText(l, W / 2, cy);
      cy += lh;
    });

    // device + first reason
    ctx.fillStyle = "#fff";
    ctx.font = `700 42px ${EN}, ${MY}`;
    ctx.fillText(name, W / 2, sy + ss + 92);
    if (!ok && reasons[0]) {
      ctx.fillStyle = "#ffc2c2";
      ctx.font = `400 30px ${MY}`;
      ctx.fillText(wrap(ctx, reasons[0], W - 160)[0], W / 2, sy + ss + 148);
    }

    // footer
    ctx.fillStyle = "#29a3ff";
    ctx.font = `800 36px ${EN}`;
    ctx.fillText(C.hashtag, W / 2, H - 44);

    return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/png"));
  }

  const fileName = () => `flash-check-${current.ok ? "pass" : "fail"}.png`;

  /* ---------------- save ---------------- */
  $("#save-btn").addEventListener("click", async () => {
    track("save_image", { result: current && current.ok ? "compatible" : "not_compatible" });
    if (!current) return;
    const blob = await cardPromise;
    if (!blob) return toast("ပုံ ဖန်တီးလို့ မရပါ။ ထပ်စမ်းကြည့်ပါ။");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast("ပုံကို သိမ်းဆည်းပြီးပါပြီ ✓");
  });

  /* ---------------- share ---------------- */
  $("#share-btn").addEventListener("click", async () => {
    track("share", { method: navigator.share ? "native" : "fallback", result: current && current.ok ? "compatible" : "not_compatible" });
    if (!current) return;
    const text = `${current.ok ? C.text.sharePass : C.text.shareFail} ${C.hashtag}`;
    const url = C.shareUrl || location.href.split("#")[0];
    const blob = await cardPromise;
    const copyFallback = async () => {
      try {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        toast("မျှဝေရန် စာသားနဲ့ လင့်ခ်ကို ကူးယူပြီးပါပြီ ✓");
      } catch (_) {
        toast("မျှဝေလို့ မရပါ။ ပုံသိမ်းပြီး မျှဝေကြည့်ပါ။");
      }
    };
    try {
      if (blob && navigator.canShare) {
        const file = new File([blob], fileName(), { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: C.shareTitle, text: `${text}\n${url}` });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({ title: C.shareTitle, text, url });
        return;
      }
      await copyFallback();
    } catch (err) {
      if (err && err.name === "AbortError") return;
      await copyFallback();
    }
  });
})();
