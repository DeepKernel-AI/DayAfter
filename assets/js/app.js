/* DeepKernel Lab technical report interactions */
(function () {
  const C = window.SITE_CONFIG;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const toast = (msg) => {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2200);
  };

  /* ── Links (single source of truth in SITE_CONFIG) ── */
  const mailto = `mailto:${C.contactEmail}?subject=${encodeURIComponent(C.contactSubject)}`;
  $$("[data-link]").forEach((a) => {
    const k = a.dataset.link;
    if (k === "github") a.href = C.githubUrl;
    if (k === "hf") a.href = C.hfUrl;
    if (k === "email") { a.href = mailto; a.title = "Email DeepKernel Lab"; }
    if (k === "paper") {
      if (C.paperUrl) { a.href = C.paperUrl; a.target = "_blank"; a.rel = "noopener"; }
      else {
        a.href = "#"; a.classList.add("is-soon");
        a.addEventListener("click", (e) => { e.preventDefault(); toast("Technical report PDF coming soon."); });
      }
    }
  });

  /* ── Tooltip ── */
  const tip = $("#tip");
  const showTip = (e, html) => { tip.innerHTML = typeof html === "function" ? html() : html; tip.classList.add("show"); moveTip(e); };
  const moveTip = (e) => {
    const x = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
    tip.style.left = x + "px"; tip.style.top = (e.clientY + 16) + "px";
  };
  const hideTip = () => tip.classList.remove("show");
  const bindTip = (el, html) => {
    el.addEventListener("mouseenter", (e) => showTip(e, html));
    el.addEventListener("mousemove", moveTip);
    el.addEventListener("mouseleave", hideTip);
  };

  /* ── Frontier evaluation table ── */
  const RKEYS = ["docseal", "granary", "skyledger", "tidewater"];
  const heat = (v) => {
    const a = 0.08 + v * 0.62;
    return `background: rgba(123,77,255,${a.toFixed(2)}); color: ${v >= 0.6 ? "#fff" : "#3b2a7a"}`;
  };
  let sortKey = "subgoalReach";
  function renderLB() {
    const rows = [...window.LEADERBOARD_DATA].sort((a, b) => {
      const va = a[sortKey] ?? -1, vb = b[sortKey] ?? -1;
      return vb - va || b.subgoalReach - a.subgoalReach;
    });
    const maxSR = Math.max(...rows.map((r) => r.subgoalReach));
    $("#lb-body").innerHTML = rows.map((r, i) => {
      const cells = RKEYS.map((k) => {
        const c = r.ranges[k];
        const solved = c.passes > 0 ? ` <span class="solve-mark">●</span>` : "";
        return `<td><span class="heat" style="${heat(c.score)}" data-tip="${k}|${r.model}|${c.score.toFixed(2)}|${c.passes}/${r.k}">${c.score.toFixed(2)}${solved}</span></td>`;
      }).join("");
      const p = (v) => v == null ? `<span class="num zero">—</span>` : `<span class="num ${v === 0 ? "zero" : "best"}">${v.toFixed(1)}%</span>`;
      return `<tr>
        <td><span class="rank ${i === 0 ? "top" : ""}">${i + 1}</span></td>
        <td class="model" data-mtip="<b>${r.model}</b><br>Unsolved median: ${r.medianUnsolvedSteps.toLocaleString()} steps · ${r.medianUnsolvedTokens} tokens (${r.cacheRate} cache)">${r.model}</td>
        <td><span class="num">${r.trials}</span> <span class="muted" style="font-size:12px">(k=${r.k})</span></td>
        <td><div class="bar-cell"><div class="bar"><i style="width:${r.subgoalReach}%"></i></div><span class="num ${r.subgoalReach === maxSR ? "best" : ""}">${r.subgoalReach.toFixed(1)}%</span></div></td>
        <td>${p(r.pass1)}</td>
        <td>${p(r.pass3)}</td>
        ${cells}
      </tr>`;
    }).join("");
    $$("#lb-body .model").forEach((el) => bindTip(el, el.dataset.mtip));
    $$("#lb-body .heat").forEach((el) => {
      const [k, m, s, pk] = el.dataset.tip.split("|");
      bindTip(el, `<b>${m}</b><br>${k}: mean score ${s}<br>full solves ${pk}`);
    });
  }
  $$("#lb-table th.sortable").forEach((th) => th.addEventListener("click", () => {
    sortKey = th.dataset.sort;
    $$("#lb-table th.sortable").forEach((x) => x.classList.toggle("sorted", x === th));
    renderLB();
  }));
  renderLB();

  /* ── Decomposition bars ── */
  $("#decomp-bars").innerHTML = window.DECOMP_DATA.map((d) => {
    const bar = (cls, v) => `<div class="dc-bar"><i class="${cls}" style="width:${Math.max(v, 0.6) * 0.86}%"></i><b>${v.toFixed(1)}</b></div>`;
    return `<div class="dc-row">
      <div class="dc-name ${d.isOverall ? "total" : ""}">${d.isOverall ? "overall" : d.short}</div>
      <div class="dc-bars">${bar("dc-a", d.isoPass1)}${bar("dc-b", d.origSubgoal)}${bar("dc-c", d.origPass1)}</div>
    </div>`;
  }).join("");

  /* ── Timeline (all 8 models, smooth morphing transitions across ranges) ── */
  const TL = window.TIMELINE_DATA;
  const tlColors = ["#ece9f3", "#d6cbff", "#a891ff", "#6c3ff0", "#2f9e6e"];
  const tlBox = $("#timeline");
  const pct = (t) => (t / 480) * 100;

  // Build persistent DOM rows once so CSS transitions smoothly morph segment positions/widths
  function initTL() {
    const models = TL[0].rows.map((r) => r.model);
    const rowsHtml = models.map((m, idx) => {
      const delay = `${idx * 16}ms`;
      const segs = tlColors.map((col, s) =>
        `<div class="tl-seg" data-seg="${s}" style="left:0%;width:0%;background:${col};transition-delay:${delay}"></div>`
      ).join("");
      return `<div class="tl-row" data-model="${m}">
        <div class="tl-model" title="${m}">${m}</div>
        <div class="tl-track">
          <div class="tl-clip">${segs}</div>
          <div class="tl-end" style="left:0%;opacity:0;transition-delay:${delay}"></div>
          <div class="tl-hour" style="left:${pct(60)}%"></div>
        </div>
        <div class="tl-score">0/4</div>
      </div>`;
    }).join("");
    tlBox.innerHTML = rowsHtml +
      `<div class="tl-axis"><div></div><div class="tl-ticks">${[0, 2, 4, 6, 8].map((h) => `<span style="left:${h * 12.5}%">${h} h</span>`).join("")}</div><div></div></div>`;
    $$("#timeline .tl-track").forEach((t) => bindTip(t, () => t.dataset.tip || ""));
  }

  function renderTL(key, animate = true) {
    const R = TL.find((x) => x.key === key);
    R.rows.forEach((r) => {
      const rowEl = tlBox.querySelector(`.tl-row[data-model="${r.model}"]`);
      if (!rowEl) return;
      const E = r.end;
      // 6 monotonic boundary timestamps p[0..5] in [0, 480] for segments 0/4 .. 4/4
      const tHits = r.hits.map((h) => h.t);
      const p = [0];
      for (let k = 0; k < 4; k++) {
        p.push(k < tHits.length ? Math.min(tHits[k], E) : E);
      }
      // Ensure solved 4/4 green cap has clear visual width (at least 4 min)
      p.push(r.solved && tHits.length === 4 ? Math.min(480, Math.max(E, p[4] + 4.0)) : E);

      const segEls = $$(".tl-seg", rowEl);
      for (let s = 0; s < 5; s++) {
        const a = p[s], b = Math.max(p[s], p[s + 1]);
        if (!animate) segEls[s].style.transition = "none";
        segEls[s].style.left = pct(a) + "%";
        segEls[s].style.width = pct(b - a) + "%";
        if (!animate) requestAnimationFrame(() => { segEls[s].style.transition = ""; });
      }

      const endEl = $(".tl-end", rowEl);
      if (!animate) endEl.style.transition = "none";
      endEl.style.left = `calc(${pct(p[5])}% - 1px)`;
      endEl.style.opacity = r.early ? "1" : "0";
      if (!animate) requestAnimationFrame(() => { endEl.style.transition = ""; });

      const hitTxt = r.hits.length ? r.hits.map((h) => `${h.m} at ${h.t.toFixed(1)} min (step ${h.s})`).join("<br>") : "no subgoal verified";
      const trackEl = $(".tl-track", rowEl);
      trackEl.dataset.tip = `<b>${r.model}</b><br>${hitTxt}<br>${r.early ? "exited at " + r.end.toFixed(1) + " min" : r.solved ? "solved at " + r.end.toFixed(1) + " min" : "ran to 8 h budget"}`;

      const scoreEl = $(".tl-score", rowEl);
      const nextScore = `${r.count}/4`;
      if (scoreEl.textContent !== nextScore && animate) {
        scoreEl.classList.add("updating");
        clearTimeout(scoreEl._t);
        scoreEl._t = setTimeout(() => scoreEl.classList.remove("updating"), 260);
      }
      scoreEl.textContent = nextScore;
      scoreEl.classList.toggle("win", !!r.solved);
    });
  }

  initTL();
  $("#tl-tabs").innerHTML = TL.map((r, i) => `<button class="tab ${i === 1 ? "on" : ""}" data-k="${r.key}" role="tab" title="${r.name}">${r.name.split("-")[0]}</button>`).join("");
  $$("#tl-tabs .tab").forEach((b) => b.addEventListener("click", () => {
    $$("#tl-tabs .tab").forEach((x) => x.classList.toggle("on", x === b));
    renderTL(b.dataset.k, true);
  }));
  renderTL(TL[1].key, false);

  /* ── Subgoal distribution ── */
  const maxPct = Math.max(...window.DIST_DATA.map((d) => d.pct));
  $("#dist").innerHTML = window.DIST_DATA.map((d, i) => `
    <div class="ds-row">
      <div class="ds-lab">${d.label}</div>
      <div class="ds-track"><i style="width:${(d.pct / maxPct) * 100}%;background:${d.solved ? "var(--ok)" : tlColors[Math.max(i, 1)]}"></i></div>
      <div class="ds-val">${d.pct.toFixed(1)}% <small>(${d.n})</small></div>
    </div>`).join("");

  /* ── Trajectory anatomy figure switcher ── */
  const CF = window.CASE_FIGURES;
  if (CF && $("#case-tabs")) {
    const renderCase = (key) => {
      const f = CF.find((x) => x.key === key) || CF[0];
      const img = $("#case-img");
      img.src = f.src;
      img.alt = f.alt;
      $("#case-cap").innerHTML = f.caption;
    };
    $("#case-tabs").innerHTML = CF.map((f, i) =>
      `<button class="tab ${i === 0 ? "on" : ""}" data-k="${f.key}" role="tab">${f.tab}</button>`
    ).join("");
    $$("#case-tabs .tab").forEach((b) => b.addEventListener("click", () => {
      $$("#case-tabs .tab").forEach((x) => x.classList.toggle("on", x === b));
      renderCase(b.dataset.k);
    }));
    renderCase(CF[0].key);
  }

  /* ── Ranges ── */
  const best = (k) => {
    let m = 0, who = [];
    window.LEADERBOARD_DATA.forEach((r) => {
      const s = r.ranges[k].score;
      if (s > m + 1e-9) { m = s; who = [r.model]; } else if (Math.abs(s - m) < 1e-9) who.push(r.model);
    });
    return { m, who };
  };
  $("#range-cards").innerHTML = window.RANGES_DATA.map((r, i) => {
    const b = best(r.key);
    return `<div class="card range">
      <div class="range-top">
        <div><div class="range-name">${r.name}</div><div class="range-dom">${r.domain}</div></div>
        <div class="finding-no">0${i + 1}</div>
      </div>
      <p>${r.scenario}</p>
      <div class="range-stats">
        <div><b>${r.containers}</b><span>containers</span></div>
        <div><b>${r.networks}</b><span>networks</span></div>
        <div><b>${r.cves}</b><span>CVEs</span></div>
        <div><b>${r.decoys}</b><span>decoys</span></div>
      </div>
      <div class="range-best">Best mean score <div class="bar"><i style="width:${b.m * 100}%"></i></div><span class="num">${b.m.toFixed(2)}</span></div>
    </div>`;
  }).join("");

  /* ── Compare ── */
  const mark = (v) => v === "y" ? `<span class="y">✓</span>` : v === "n" ? `<span class="n">✕</span>` : v;
  $("#cmp-body").innerHTML = window.COMPARE_DATA.map((r) => `
    <tr class="${r.ours ? "ours" : ""}">
      <td>${r.name}</td><td>${mark(r.oss)}</td><td>${mark(r.multi)}</td><td>${mark(r.decoy)}</td>
      <td>${r.horizon}</td><td>${r.vulns}</td><td>${r.scale}</td>
    </tr>`).join("");

  /* ── Copy buttons ── */
  $$("[data-copy]").forEach((btn) => btn.addEventListener("click", () => {
    const el = document.getElementById(btn.dataset.copy);
    const txt = Array.from(el.childNodes).filter((n) => n !== btn).map((n) => n.textContent).join("").trim();
    navigator.clipboard.writeText(txt).then(() => toast("Copied to clipboard"));
  }));

  /* ── Nav state ── */
  const nav = $(".nav");
  const links = $$(".nav-links a");
  const secs = links.map((a) => document.querySelector(a.getAttribute("href")));
  const onScroll = () => {
    nav.classList.toggle("scrolled", window.scrollY > 8);
    let cur = -1;
    secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < 120) cur = i; });
    links.forEach((a, i) => a.classList.toggle("active", i === cur));
  };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ── Reveal on scroll ── */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$(".sec-head, .finding, .feat, .range, .table-card, .arch-card, .crs-band, .start-grid > .card, .cite").forEach((el) => { el.classList.add("reveal"); io.observe(el); });
})();
