/* Auva download site — live download metadata and interactive previews. */
(() => {
  const REPO = "zeen112/Auva";
  const API = `https://api.github.com/repos/${REPO}`;
  const WORKFLOW = `${API}/actions/workflows/android.yml/runs?status=success&per_page=1`;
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
    const res = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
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
      const arch = apk.name.match(/arm64-v8a|armeabi-v7a|x86_64|universal/)?.[0];
      const version = cleanVersion(release.tag_name);
      if (btn) { btn.href = apk.browser_download_url; btn.setAttribute("download", ""); }
      if (hero) hero.href = apk.browser_download_url;
      if (meta) meta.textContent = [version && `v${version}`, mb(apk.size), arch].filter(Boolean).join(" · ");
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
    { title: "About You", artist: "Reality Club", album: "2112", a1: "#fa2d48", a2: "#ff9a5c", a3: "#2bd9c7" },
    { title: "To the Bone", artist: "Pamungkas", album: "Walk the Talk", a1: "#ff9a5c", a2: "#b46bff", a3: "#2b5cd9" },
    { title: "Evaluasi", artist: "Hindia", album: "Menari dengan Bayangan", a1: "#2bd9c7", a2: "#b46bff", a3: "#fa2d48" },
  ];
  let trackIndex = 0;
  function applyTrack(index) {
    const t = TRACKS[index % TRACKS.length];
    document.querySelectorAll(".island-title").forEach((el) => { el.textContent = t.title; });
    document.querySelectorAll(".island-artist").forEach((el) => { el.textContent = t.artist; });
    document.querySelectorAll(".island-art").forEach((el) => {
      el.style.background = `conic-gradient(from 220deg, ${t.a1}, ${t.a2}, ${t.a3}, ${t.a1})`;
    });
    const art = $("heroArt");
    if (art) {
      art.style.setProperty("--a1", t.a1);
      art.style.setProperty("--a2", t.a2);
      art.style.setProperty("--a3", t.a3);
    }
    const title = $("heroTrackTitle");
    const artist = $("heroTrackArtist");
    const album = $("heroArtTitle");
    if (title) title.textContent = t.title;
    if (artist) artist.textContent = t.artist;
    if (album) album.textContent = t.album;
  }
  document.querySelectorAll("#heroIsland, #sceneIsland").forEach((btn) => {
    btn.addEventListener("click", () => applyTrack(++trackIndex));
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
    if (!activeLine) return;
    activeLine.innerHTML = LINES[index % LINES.length]
      .map(([chord, text]) => `<span class="w"><b>${chord}</b>${text}</span>`)
      .join(" ");
  }
  function tick() {
    percent = (percent + 0.7) % 100;
    if (progress) progress.style.width = `${percent}%`;
    if (time) {
      const seconds = Math.round((percent / 100) * 198);
      time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    }
  }
  function setPlaying(on) {
    playing = on;
    if (play) {
      play.setAttribute("aria-pressed", String(on));
      play.setAttribute("aria-label", on ? "Jeda" : "Putar");
      const use = play.querySelector("use");
      if (use) use.setAttribute("href", on ? "#i-pause" : "#i-play");
    }
    clearInterval(progressTimer);
    clearInterval(lineTimer);
    if (on) {
      progressTimer = setInterval(tick, 600);
      lineTimer = setInterval(() => renderLine(++lineIndex), 4200);
    }
  }
  play?.addEventListener("click", () => setPlaying(!playing));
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
      const on = card.dataset.ratio === ratio;
      card.classList.toggle("is-active", on);
      card.classList.toggle("is-dim", !on);
    });
    document.querySelector(".share-visual")?.classList.toggle("wide", ratio === "169");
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
  if (qrisImage) {
    const unavailable = () => {
      qrisImage.hidden = true;
      if (qrisMissing) qrisMissing.hidden = false;
      if (qrisSave) {
        qrisSave.classList.add("is-disabled");
        qrisSave.setAttribute("aria-disabled", "true");
        qrisSave.removeAttribute("href");
        qrisSave.removeAttribute("download");
      }
    };
    qrisImage.addEventListener("error", unavailable);
    if (qrisImage.complete && qrisImage.naturalWidth === 0) unavailable();
  }
  const qrisShare = $("qrisShare");
  if (qrisShare && !navigator.share) qrisShare.hidden = true;
  qrisShare?.addEventListener("click", async () => {
    try {
      if (qrisImage?.src) {
        const response = await fetch(qrisImage.src);
        const blob = await response.blob();
        const file = new File([blob], "qris-auva.jpg", { type: blob.type || "image/jpeg" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: "Dukung Auva", text: "QRIS untuk mendukung Auva" });
          return;
        }
      }
    } catch { /* fall back to a text share */ }
    try {
      await navigator.share({ title: "Dukung Auva", text: "Dukung Auva — traktir kopi", url: location.href });
    } catch { /* the user cancelled */ }
  });

  applyTrack(0);
  setPlaying(!reduced);
  initDownload();
})();
