/* Auva download site — live download metadata and interactive previews. */
(() => {
  const REPO = "zeen112/Auva-downloads";
  const API = `https://api.github.com/repos/${REPO}`;
  const WORKFLOW = `${API}/actions/runs?status=success&per_page=1`;
  const $ = (id) => document.getElementById(id);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- reveal ---------------- */
  const reveal = document.querySelectorAll(".reveal");
  if (reduced || !("IntersectionObserver" in window)) {
    reveal.forEach((el) => el.classList.add("is-visible"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const siblings = [...(el.parentElement?.children ?? [])].filter((n) => n.classList.contains("reveal"));
          el.style.transitionDelay = `${Math.min(Math.max(0, siblings.indexOf(el)) * 70, 280)}ms`;
          el.classList.add("is-visible");
          io.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveal.forEach((el) => io.observe(el));
  }

  /* ---------------- helpers ---------------- */
  const mb = (bytes) => `${(bytes / 1e6).toFixed(1).replace(".", ",")} MB`;
  const sha = (value) => (value ? value.slice(0, 7) : "");
  const date = (iso) => {
    if (!iso) return "";
    try {
      return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
    } catch {
      return "";
    }
  };
  const cleanVersion = (tag) => (tag || "").replace(/^v/, "").replace(/\.\d{10}$/, "");
  async function json(url) {
    const res = await fetch(url, { headers: { Accept: "application/vnd.github+json" }, cache: "no-store" });
    if (!res.ok) throw new Error(`GitHub ${res.status}`);
    return res.json();
  }

  /* ---------------- live download ---------------- */
  async function initDownload() {
    const btn = $("downloadBtn");
    const meta = $("downloadMeta");
    const hero = $("downloadHero");
    const badge = $("versionBadge");
    const status = $("buildStatusText");
    const dot = document.querySelector("#buildStatus .status-dot");

    let release = null;
    let run = null;
    try { release = await json(`${API}/releases/latest`); } catch { /* offline or rate-limited */ }
    try { run = (await json(WORKFLOW))?.workflow_runs?.[0] ?? null; } catch { /* offline or rate-limited */ }

    const apk = release?.assets?.find((a) => a.name.endsWith(".apk"));
    if (apk) {
      const version = cleanVersion(release.tag_name);
      if (btn) { btn.href = apk.browser_download_url; btn.setAttribute("download", ""); }
      if (hero) hero.href = apk.browser_download_url;
      if (meta) meta.textContent = [version && `v${version}`, mb(apk.size)].filter(Boolean).join(" · ");
      if (badge && version) badge.textContent = `v${version}`;
    } else if (meta) {
      meta.textContent = "Ketuk untuk mengunduh APK terbaru";
    }

    if (run) {
      if (status) status.textContent = `Build terakhir ${sha(run.head_sha)} · ${date(run.created_at)}`;
      dot?.classList.remove("pending", "error");
    } else if (release) {
      if (status) status.textContent = `Rilis ${cleanVersion(release.tag_name)} · ${date(release.published_at)}`;
      dot?.classList.remove("pending", "error");
    } else {
      if (status) status.textContent = "Info build belum tersedia. Tombol tetap mengunduh APK terbaru.";
      dot?.classList.remove("pending");
      dot?.classList.add("error");
    }
  }

  /* ---------------- tracks ---------------- */
  const TRACKS = [
    { title: "2112", artist: "Reality Club", album: "What Do You Really Know?", cover: "assets/covers/2112.jpg", a1: "#fa2d48", a2: "#ff9a5c", a3: "#2bd9c7" },
    { title: "To the Bone", artist: "Pamungkas", album: "Flying Solo", cover: "assets/covers/to-the-bone.jpg", a1: "#ff9a5c", a2: "#b46bff", a3: "#2b5cd9" },
    { title: "Evaluasi", artist: "Hindia", album: "Menari Dengan Bayangan", cover: "assets/covers/evaluasi.jpg", a1: "#2bd9c7", a2: "#b46bff", a3: "#fa2d48" },
  ];
  let trackIndex = 0;
  function applyTrack(index) {
    const t = TRACKS[index % TRACKS.length];
    document.querySelectorAll(".island-title").forEach((el) => { el.textContent = t.title; });
    document.querySelectorAll(".island-artist").forEach((el) => { el.textContent = t.artist; });
    document.querySelectorAll(".island-art").forEach((el) => {
      el.style.backgroundImage = `url(${t.cover})`;
    });
    const art = $("heroArt");
    if (art) {
      art.style.setProperty("--a1", t.a1);
      art.style.setProperty("--a2", t.a2);
      art.style.setProperty("--a3", t.a3);
    }
    const cover = $("heroCover");
    if (cover) cover.src = t.cover;
    const title = $("heroTrackTitle");
    const artist = $("heroTrackArtist");
    const artTitle = $("heroArtTitle");
    const artArtist = $("heroArtArtist");
    if (title) title.textContent = t.title;
    if (artist) artist.textContent = t.artist;
    if (artTitle) artTitle.textContent = t.title;
    if (artArtist) artArtist.textContent = t.artist;
  }

  function stepTrack(delta) {
    trackIndex = (trackIndex + delta + TRACKS.length) % TRACKS.length;
    applyTrack(trackIndex);
  }
  $("phonePrev")?.addEventListener("click", () => stepTrack(-1));
  $("phoneNext")?.addEventListener("click", () => stepTrack(1));
  document.querySelectorAll("[data-track]").forEach((button) => {
    button.addEventListener("click", () => stepTrack(Number(button.dataset.track)));
  });

  /* ---------------- expanded Dynamic Island, inside the mockup ---------------- */
  const islandExpanded = [...document.querySelectorAll(".island-expanded")];
  function closeIslands() {
    islandExpanded.forEach((panel) => { panel.hidden = true; });
    document.querySelectorAll(".island-demo.is-expanded, .island-live.is-expanded").forEach((el) => el.classList.remove("is-expanded"));
    document.querySelectorAll(".island-main[aria-expanded]").forEach((button) => button.setAttribute("aria-expanded", "false"));
  }
  function toggleIsland(trigger, panel) {
    if (!trigger || !panel) return;
    const willOpen = panel.hidden;
    closeIslands();
    if (!willOpen) return;
    panel.hidden = false;
    trigger.classList.add("is-expanded");
    trigger.querySelector(".island-main")?.setAttribute("aria-expanded", "true");
  }
  document.querySelectorAll(".island-main[aria-controls]").forEach((button) => {
    button.addEventListener("click", () => toggleIsland(button.closest(".island-demo, .island-live"), $(button.getAttribute("aria-controls"))));
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest(".island-demo") || event.target.closest(".island-live")) return;
    closeIslands();
  });

  /* ---------------- island presets ---------------- */
  const presets = $("islandPresets");
  presets?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-preset]");
    if (!button) return;
    presets.querySelectorAll("button").forEach((b) => {
      const on = b === button;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    document.querySelectorAll(".island-demo, .island-live").forEach((el) => {
      [...el.classList].filter((c) => c.startsWith("preset-")).forEach((c) => el.classList.remove(c));
      el.classList.add(`preset-${button.dataset.preset}`);
    });
  });

  /* ---------------- chord preview ---------------- */
  const CHORDS = {
    guitar: { name: "C", label: "Gitar · fret 3", frets: 5, strings: 6, dots: [[1, 3], [2, 2], [4, 1]] },
    piano: { name: "C", label: "Piano · C mayor" },
    ukulele: { name: "C", label: "Ukulele · fret 3", frets: 4, strings: 4, dots: [[3, 3]] },
    bass: { name: "C", label: "Bass · posisi 3", frets: 4, strings: 4, dots: [[1, 3]] },
  };
  function renderChord(instrument) {
    const svg = $("chordDiagram");
    if (!svg) return;
    const data = CHORDS[instrument] ?? CHORDS.guitar;
    const name = $("chordName");
    const label = $("chordInstrument");
    if (name) name.textContent = data.name;
    if (label) label.textContent = data.label;
    svg.setAttribute("aria-label", `Diagram chord ${data.name} untuk ${data.label.split(" · ")[0]}`);

    if (instrument === "piano") {
      const left = 12, top = 12, keyW = 13.5, keyH = 58;
      let out = "";
      for (let i = 0; i < 7; i++) {
        const x = left + i * keyW;
        const hit = i === 0 || i === 2 || i === 4;
        out += `<rect x="${x}" y="${top}" width="${keyW - 1}" height="${keyH}" rx="2" fill="${hit ? "#fa2d48" : "rgba(255,255,255,.1)"}" stroke="rgba(255,255,255,.32)" stroke-width="1"/>`;
      }
      [0, 1, 3, 4, 5].forEach((i) => {
        const x = left + (i + 1) * keyW - 4;
        out += `<rect x="${x}" y="${top}" width="7" height="${keyH * 0.58}" rx="1.5" fill="#111" stroke="rgba(255,255,255,.25)" stroke-width=".7"/>`;
      });
      out += `<text x="60" y="80" text-anchor="middle" fill="rgba(255,255,255,.55)" font-size="8">C · E · G</text>`;
      svg.innerHTML = out;
      return;
    }

    const left = 16, right = 104, top = 14, bottom = 72;
    const frets = data.frets;
    const strings = data.strings;
    let out = "";
    for (let i = 0; i <= frets; i++) {
      const y = top + ((bottom - top) * i) / frets;
      out += `<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="rgba(255,255,255,${i === 0 ? ".55" : ".22"})" stroke-width="${i === 0 ? 2 : 1}"/>`;
    }
    for (let i = 0; i < strings; i++) {
      const x = left + ((right - left) * i) / (strings - 1);
      out += `<line x1="${x}" y1="${top}" x2="${x}" y2="${bottom}" stroke="rgba(255,255,255,.28)" stroke-width="${instrument === "bass" ? 1.6 : 1}"/>`;
    }
    data.dots.forEach(([string, fret]) => {
      const x = left + ((right - left) * string) / (strings - 1);
      const y = top + ((bottom - top) * (fret - 0.5)) / frets;
      out += `<circle cx="${x}" cy="${y}" r="${instrument === "bass" ? 6 : 5}" fill="#fa2d48"/>`;
    });
    svg.innerHTML = out;
  }
  const tabs = $("instrumentTabs");
  tabs?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-instrument]");
    if (!button) return;
    tabs.querySelectorAll("button").forEach((b) => {
      const on = b === button;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", String(on));
    });
    renderChord(button.dataset.instrument);
  });
  renderChord("guitar");

  /* ---------------- translate toggle ---------------- */
  const translate = $("lyricsTranslate");
  const translation = $("lyricTranslation");
  translate?.addEventListener("click", () => {
    const on = translate.getAttribute("aria-pressed") !== "true";
    translate.setAttribute("aria-pressed", String(on));
    translate.classList.toggle("on", on);
    if (translation) translation.hidden = !on;
  });

  /* ---------------- play / progress / lyric cycling ---------------- */
  const LINES = [
    [["C", "I think I"], ["G", "found a"], ["Am", "reason"]],
    [["F", "to stay a"], ["G", "little longer"]],
    [["C", "and hold you"], ["Am", "closer"]],
  ];
  const play = $("playToggle");
  const progress = $("heroProgress");
  const time = $("heroTime");
  const activeLine = $("heroActiveLine");
  let playing = true;
  let percent = 42;
  let lineIndex = 0;
  let progressTimer = null;
  let lineTimer = null;

  function renderLine(index) {
    const parts = LINES[index % LINES.length];
    if (activeLine) {
      activeLine.innerHTML = parts.map(([chord, text]) => `<span class="w"><b>${chord}</b>${text}</span>`).join(" ");
    }
    document.querySelectorAll(".ip-lyric").forEach((el) => { el.textContent = parts.map(([, text]) => text).join(" "); });
  }
  function tick() {
    percent = (percent + 0.7) % 100;
    if (progress) progress.style.width = `${percent}%`;
    document.querySelectorAll(".ip-bar").forEach((el) => { el.style.width = `${percent}%`; });
    const seconds = Math.round((percent / 100) * 198);
    const label = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    if (time) time.textContent = label;
    document.querySelectorAll(".ip-time").forEach((el) => { el.textContent = label; });
  }
  function setPlaying(on) {
    playing = on;
    [$("playToggle"), ...document.querySelectorAll("[data-play]")].filter(Boolean).forEach((button) => {
      button.setAttribute("aria-pressed", String(on));
      button.setAttribute("aria-label", on ? "Jeda" : "Putar");
      const use = button.querySelector("use");
      if (use) use.setAttribute("href", on ? "#i-pause" : "#i-play");
    });
    clearInterval(progressTimer);
    clearInterval(lineTimer);
    if (on) {
      progressTimer = setInterval(tick, 600);
      lineTimer = setInterval(() => renderLine(++lineIndex), 4200);
    }
  }
  play?.addEventListener("click", () => setPlaying(!playing));
  document.querySelectorAll("[data-play]").forEach((button) => {
    button.addEventListener("click", () => setPlaying(!playing));
  });
  if (reduced) setPlaying(false);

  /* ---------------- share ratios ---------------- */
  const ratios = $("ratioRow");
  ratios?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-ratio]");
    if (!button) return;
    const ratio = button.dataset.ratio;
    ratios.querySelectorAll("button").forEach((b) => {
      const on = b === button;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    document.querySelectorAll(".share-card").forEach((card) => {
      card.classList.toggle("is-active", card.dataset.ratio === ratio);
    });
  });
  document.addEventListener("click", (event) => {
    if (!ratios) return;
    if (event.target.closest("#ratioRow") || event.target.closest(".share-visual")) return;
    ratios.querySelectorAll("button").forEach((b) => {
      b.classList.remove("on");
      b.setAttribute("aria-pressed", "false");
    });
    document.querySelectorAll(".share-card").forEach((card) => card.classList.remove("is-active"));
  });

  /* ---------------- audio style chips ---------------- */
  const DURATIONS = { sped: "0.55s", lofi: "1.9s", "8d": "1.05s" };
  const styles = $("styleChips");
  const wave = $("wave");
  styles?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-style]");
    if (!button) return;
    const wasOn = button.getAttribute("aria-pressed") === "true";
    styles.querySelectorAll("button").forEach((b) => {
      const on = b === button && !wasOn;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    if (wave) wave.style.setProperty("--dur", wasOn ? "1.2s" : DURATIONS[button.dataset.style]);
  });

  /* ---------------- theme preview ---------------- */
  const themePreview = $("themePreview");
  const tpPill = $("tpPill");
  let mode = "dark";
  let material = "glass";
  function updateThemePreview() {
    if (!themePreview) return;
    themePreview.classList.toggle("tp-light", mode === "light");
    themePreview.classList.toggle("tp-flat", material === "flat");
    if (tpPill) tpPill.textContent = material === "flat" ? "Datar" : "Kaca";
  }
  $("themeMode")?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-theme]");
    if (!button) return;
    mode = button.dataset.theme;
    $("themeMode").querySelectorAll("button").forEach((b) => {
      const on = b === button;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    updateThemePreview();
  });
  $("themeMaterial")?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-material]");
    if (!button) return;
    material = button.dataset.material;
    $("themeMaterial").querySelectorAll("button").forEach((b) => {
      const on = b === button;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    updateThemePreview();
  });

  /* ---------------- icon shape & size ---------------- */
  const iconGrid = document.querySelector(".icon-grid");
  function wireSeg(containerId, attr, onChange) {
    const container = $(containerId);
    container?.addEventListener("click", (event) => {
      const button = event.target.closest(`button[data-${attr}]`);
      if (!button) return;
      container.querySelectorAll("button").forEach((b) => {
        const on = b === button;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", String(on));
      });
      onChange(button.dataset[attr]);
    });
  }
  wireSeg("iconShape", "shape", (shape) => {
    iconGrid?.classList.toggle("shape-circle", shape === "circle");
    iconGrid?.classList.toggle("shape-rounded", shape === "rounded");
  });
  wireSeg("iconSize", "size", (size) => {
    iconGrid?.classList.toggle("size-sm", size === "sm");
    iconGrid?.classList.toggle("size-lg", size === "lg");
  });

  /* ---------------- recap count-up ---------------- */
  const recap = $("recapMinutes");
  if (recap) {
    const target = Number(recap.dataset.count) || 0;
    const format = new Intl.NumberFormat("id-ID");
    if (reduced || !("IntersectionObserver" in window)) {
      recap.textContent = format.format(target);
    } else {
      const observer = new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const duration = 1200;
        const step = (now) => {
          const p = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          recap.textContent = format.format(Math.round(target * eased));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, { threshold: 0.4 });
      observer.observe(recap);
    }
  }

  /* ---------------- donation popup ---------------- */
  const donateModal = $("donateModal");
  let donateReturnFocus = null;
  function openDonate(event) {
    if (!donateModal) return;
    donateReturnFocus = event?.currentTarget ?? document.activeElement;
    donateModal.hidden = false;
    requestAnimationFrame(() => donateModal.classList.add("is-open"));
    document.body.classList.add("modal-open");
    donateModal.querySelector(".modal-close")?.focus();
  }
  function closeDonate() {
    if (!donateModal || donateModal.hidden) return;
    donateModal.classList.remove("is-open");
    document.body.classList.remove("modal-open");
    setTimeout(() => {
      donateModal.hidden = true;
      donateReturnFocus?.focus?.();
    }, 240);
  }
  document.querySelectorAll("[data-donate]").forEach((button) => button.addEventListener("click", openDonate));
  donateModal?.querySelectorAll("[data-close-donate]").forEach((el) => el.addEventListener("click", closeDonate));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && donateModal && !donateModal.hidden) closeDonate();
  });
  donateModal?.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusable = [...donateModal.querySelectorAll("a[href], button:not([disabled])")]
      .filter((el) => el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  const qrisImage = $("qrisImage");
  const qrisMissing = $("qrisMissing");
  const qrisSave = $("qrisSave");
  const qrisShare = $("qrisShare");

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = src;
    });
  }
  function roundedRect(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** The QRIS card as one image: code, merchant, and the notes around it. */
  async function donateCardBlob() {
    try {
      const image = await loadImage("assets/qris.jpg");
      const W = 1080;
      const H = 1440;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      const background = ctx.createLinearGradient(0, 0, W, H);
      background.addColorStop(0, "#17171c");
      background.addColorStop(1, "#070708");
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, W, H);
      const glow = ctx.createRadialGradient(W * 0.82, 40, 0, W * 0.82, 40, W * 0.8);
      glow.addColorStop(0, "rgba(250,45,72,.4)");
      glow.addColorStop(1, "rgba(250,45,72,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center";
      const font = (weight, size) => `${weight} ${size}px "SF Pro Display", "Segoe UI", Roboto, sans-serif`;
      ctx.fillStyle = "#f5f5f7";
      ctx.font = font(800, 64);
      ctx.fillText("Dukung Auva", W / 2, 152);
      ctx.fillStyle = "rgba(255,255,255,.55)";
      ctx.font = font(500, 32);
      ctx.fillText("Traktir kopi untuk Auva", W / 2, 204);
      const qx = 120;
      const qy = 258;
      const qs = W - 240;
      ctx.fillStyle = "#fff";
      roundedRect(ctx, qx, qy, qs, qs, 44);
      ctx.fill();
      const inset = 26;
      ctx.drawImage(image, qx + inset, qy + inset, qs - inset * 2, qs - inset * 2);
      let y = qy + qs + 78;
      ctx.fillStyle = "rgba(255,255,255,.5)";
      ctx.font = font(600, 30);
      ctx.fillText("NAMA MERCHANT", W / 2, y);
      y += 64;
      ctx.fillStyle = "#f5f5f7";
      ctx.font = font(800, 56);
      ctx.fillText("who's ky?", W / 2, y);
      y += 78;
      ctx.fillStyle = "rgba(255,255,255,.72)";
      ctx.font = font(500, 34);
      ctx.fillText("Pindai dengan e-wallet atau m-banking.", W / 2, y);
      y += 50;
      ctx.fillText("Nominal bebas.", W / 2, y);
      ctx.fillStyle = "rgba(255,255,255,.42)";
      ctx.font = font(500, 28);
      ctx.fillText("Sukarela, semua fitur tetap gratis.", W / 2, H - 64);
      return await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    } catch {
      return null;
    }
  }

  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  qrisSave?.addEventListener("click", async () => {
    const blob = await donateCardBlob();
    if (blob) {
      downloadBlob(blob, "auva-dukung.png");
      return;
    }
    const link = document.createElement("a");
    link.href = "assets/qris.jpg";
    link.download = "qris-auva.jpg";
    document.body.append(link);
    link.click();
    link.remove();
  });

  if (qrisShare && !navigator.share) qrisShare.hidden = true;
  qrisShare?.addEventListener("click", async () => {
    const blob = await donateCardBlob();
    if (blob) {
      const file = new File([blob], "auva-dukung.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "Dukung Auva", text: "Kartu QRIS Auva" });
          return;
        } catch { /* fall through to a text share */ }
      }
    }
    try {
      await navigator.share({ title: "Dukung Auva", text: "Dukung Auva — traktir kopi", url: location.href });
    } catch { /* the user cancelled */ }
  });

  if (qrisImage) {
    const unavailable = () => {
      qrisImage.hidden = true;
      if (qrisMissing) qrisMissing.hidden = false;
      if (qrisSave) {
        qrisSave.disabled = true;
        qrisSave.classList.add("is-disabled");
        qrisSave.setAttribute("aria-disabled", "true");
      }
    };
    qrisImage.addEventListener("error", unavailable);
    if (qrisImage.complete && qrisImage.naturalWidth === 0) unavailable();
  }

  /* ---------------- feature list from the app README ---------------- */
  const FEATURE_ICONS = [
    [/lirik/i, "i-lyrics"],
    [/chord/i, "i-styles"],
    [/island/i, "i-island"],
    [/spotify/i, "i-spotify"],
    [/recap/i, "i-wave"],
    [/ekualiser|equalizer/i, "i-eq"],
    [/offline|unduh/i, "i-offline"],
    [/kenali|mikrofon/i, "i-mic"],
    [/ikon/i, "i-theme"],
    [/panel/i, "i-panel"],
    [/bagikan|poster/i, "i-styles"],
    [/gaya suara/i, "i-styles"],
    [/terang|gelap|tema/i, "i-theme"],
  ];
  const FALLBACK_FEATURES = [
    "Lirik yang ikut jalan", "Chord gitar yang pas dengan lagunya", "Dynamic Island di atas aplikasi lain",
    "Bagikan lirik sebagai gambar atau video", "Bawa playlist dari Spotify", "Poster lagu yang bisa jadi video",
    "Auva Recap", "Ekualiser yang mudah", "Gaya suara", "Kenali lagu", "Semua dari satu panel",
    "20 pilihan ikon", "Unduh untuk offline", "Terang atau gelap",
  ].map((title) => ({ title }));
  function featureIcon(title) {
    const hit = FEATURE_ICONS.find(([pattern]) => pattern.test(title));
    return hit ? hit[1] : "i-flame";
  }
  async function loadFeatures() {
    const grid = $("featureGrid");
    if (!grid) return;
    let data = null;
    try {
      const res = await fetch("https://raw.githubusercontent.com/zeen112/Auva-downloads/main/features.json", { cache: "no-cache" });
      if (res.ok) data = await res.json();
    } catch { /* offline: the fallback list keeps the section useful */ }
    const features = Array.isArray(data?.features) && data.features.length ? data.features : FALLBACK_FEATURES;
    grid.textContent = "";
    features.forEach((feature, index) => {
      const card = document.createElement("article");
      card.className = "feature-card";
      const top = document.createElement("div");
      top.className = "fc-top";
      const badge = document.createElement("span");
      badge.className = "fc-icon";
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "ic");
      const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
      use.setAttribute("href", `#${featureIcon(feature.title || "")}`);
      svg.append(use);
      badge.append(svg);
      const num = document.createElement("span");
      num.className = "fc-num";
      num.textContent = String(index + 1).padStart(2, "0");
      top.append(badge, num);
      const title = document.createElement("h4");
      title.textContent = feature.title || "";
      card.append(top, title);
      if (feature.description) {
        const desc = document.createElement("p");
        desc.textContent = feature.description;
        card.append(desc);
      }
      grid.append(card);
    });
    const more = $("featureMore");
    if (more) {
      more.textContent = "";
      const extras = Array.isArray(data?.more) ? data.more : [];
      extras.forEach((item) => {
        const chip = document.createElement("span");
        chip.className = "pill";
        chip.textContent = item;
        more.append(chip);
      });
      more.hidden = extras.length === 0;
    }
    const updated = $("featureUpdated");
    if (updated) {
      updated.textContent = data?.updated_at
        ? `Diperbarui otomatis · ${date(data.updated_at)}`
        : "Diperbarui otomatis dari README aplikasi";
    }
  }

  /* ---------------- keep the page out of inspect tools ---------------- */
  document.addEventListener("contextmenu", (event) => event.preventDefault());
  document.addEventListener("keydown", (event) => {
    const key = event.key.toUpperCase();
    const blocked = event.key === "F12"
      || (event.ctrlKey && event.shiftKey && ["I", "J", "C"].includes(key))
      || (event.ctrlKey && key === "U")
      || (event.metaKey && event.altKey && ["I", "J", "C"].includes(key))
      || (event.metaKey && key === "U");
    if (blocked) {
      event.preventDefault();
      event.stopPropagation();
    }
  });

  applyTrack(0);
  setPlaying(!reduced);
  loadFeatures();
  initDownload();

  // Keep the version, download link, and feature list current while the page stays open.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    initDownload();
    loadFeatures();
  });
  setInterval(() => {
    if (!document.hidden) initDownload();
  }, 600000);
})();
