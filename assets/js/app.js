(function () {
  const C = window.SITE_CONFIG;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const toast = (msg) => {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove("show"), 2000);
  };

  /* Links */
  const mailto = `mailto:${C.contactEmail}?subject=${encodeURIComponent(C.contactSubject)}`;
  $$("[data-link]").forEach((a) => {
    const k = a.dataset.link;
    if (k === "github") a.href = C.githubUrl;
    if (k === "email") a.href = mailto;
    if (k === "paper") {
      if (C.paperUrl) {
        a.href = C.paperUrl;
        a.target = "_blank";
        a.rel = "noopener";
      } else {
        a.href = "#";
        a.addEventListener("click", (e) => {
          e.preventDefault();
          toast("Technical report PDF link will be posted upon arXiv release.");
        });
      }
    }
  });

  /* Tooltip */
  const tip = $("#tip");
  const moveTip = (e) => {
    const x = Math.min(e.clientX + 12, window.innerWidth - tip.offsetWidth - 10);
    const y = Math.min(e.clientY + 14, window.innerHeight - tip.offsetHeight - 10);
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  };
  const bindTip = (el, html) => {
    el.addEventListener("mouseenter", (e) => {
      tip.innerHTML = html;
      tip.classList.add("show");
      moveTip(e);
    });
    el.addEventListener("mousemove", moveTip);
    el.addEventListener("mouseleave", () => tip.classList.remove("show"));
  };

  /* Leaderboard */
  const RKEYS = ["docseal", "granary", "skyledger", "tidewater"];
  const heatStyle = (v) => {
    if (v <= 0) return "background:#f4f4f6;color:#8a8a96";
    const alpha = 0.09 + v * 0.52;
    const fg = v >= 0.65 ? "#ffffff" : "#2e1f6e";
    return `background:rgba(91,61,245,${alpha.toFixed(2)});color:${fg}`;
  };

  let sortKey = "subgoalReach";
  function renderLB() {
    const rows = [...window.LEADERBOARD_DATA].sort((a, b) => {
      const va = a[sortKey] ?? -1;
      const vb = b[sortKey] ?? -1;
      return vb - va || b.subgoalReach - a.subgoalReach;
    });
    const maxSR = Math.max(...rows.map((r) => r.subgoalReach));
    $("#lb-body").innerHTML = rows.map((r, i) => {
      const cells = RKEYS.map((k) => {
        const c = r.ranges[k];
        const solved = c.passes > 0 ? `<span class="solve-dot" title="Full solve">●</span>` : "";
        return `<td><span class="heat" style="${heatStyle(c.score)}" data-tip="${k}|${r.model}|${c.score.toFixed(2)}|${c.passes}/${r.k}">${c.score.toFixed(2)}${solved}</span></td>`;
      }).join("");
      const fmtPct = (v) =>
        v == null
          ? `<span class="num muted-num">—</span>`
          : `<span class="num ${v === 0 ? "muted-num" : "hi"}">${v.toFixed(1)}%</span>`;
      return `<tr>
        <td><span class="rank ${i === 0 ? "top" : ""}">${i + 1}</span></td>
        <td class="model-cell">${r.model}</td>
        <td><span class="num">${r.trials}</span> <span class="k-tag">k=${r.k}</span></td>
        <td>
          <div class="bar-cell">
            <div class="bar"><i style="width:${r.subgoalReach}%"></i></div>
            <span class="num ${r.subgoalReach === maxSR ? "hi" : ""}">${r.subgoalReach.toFixed(1)}%</span>
          </div>
        </td>
        <td>${fmtPct(r.pass1)}</td>
        <td>${fmtPct(r.pass3)}</td>
        ${cells}
      </tr>`;
    }).join("");

    $$("#lb-body .heat").forEach((el) => {
      const [k, m, s, pk] = el.dataset.tip.split("|");
      bindTip(el, `<b>${m}</b><br>${k}: mean ${s} (${pk} full solves)`);
    });
  }

  $$("#lb-table th.sortable").forEach((th) => {
    th.addEventListener("click", () => {
      sortKey = th.dataset.sort;
      $$("#lb-table th.sortable").forEach((x) => x.classList.toggle("sorted", x === th));
      renderLB();
    });
  });
  renderLB();

  /* Decomposition bars */
  $("#decomp-bars").innerHTML = window.DECOMP_DATA.map((d) => {
    const bar = (cls, v) =>
      `<div class="dc-bar"><i class="${cls}" style="width:${Math.max(v, 0.7) * 0.86}%"></i><b>${v.toFixed(1)}%</b></div>`;
    return `<div class="dc-row ${d.isOverall ? "dc-total" : ""}">
      <div class="dc-name">${d.isOverall ? "Overall (18)" : `${d.short} (${d.tasks})`}</div>
      <div class="dc-bars">
        ${bar("dc-a", d.isoPass1)}
        ${bar("dc-b", d.origSubgoal)}
        ${bar("dc-c", d.origPass1)}
      </div>
    </div>`;
  }).join("");

  /* Timeline */
  const TL = window.TIMELINE_DATA;
  const tlColors = ["#ececf0", "#d4caff", "#9e88fa", "#5b3df5", "#1f8a5b"];
  function renderTL(key) {
    const R = TL.find((x) => x.key === key);
    const pct = (t) => (t / 480) * 100;
    const rows = R.rows.map((r) => {
      let segs = "";
      const pts = [0, ...r.hits.map((h) => h.t), r.end];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        if (b <= a) continue;
        const lvl = Math.min(i, 4);
        const col = (i === 4 || (r.solved && i === r.hits.length)) ? tlColors[4] : tlColors[lvl];
        segs += `<div class="tl-seg" style="left:${pct(a)}%;width:${pct(b - a)}%;background:${col}"></div>`;
      }
      const end = r.early ? `<div class="tl-end" style="left:calc(${pct(r.end)}% - 1px)"></div>` : "";
      const hitTxt = r.hits.length
        ? r.hits.map((h) => `${h.m} at ${h.t.toFixed(1)} min (step ${h.s})`).join("<br>")
        : "No subgoal verified";
      const endTxt = r.early
        ? `Exited at ${r.end.toFixed(1)} min`
        : r.solved
          ? `Solved at ${r.end.toFixed(1)} min`
          : "Reached 8 h ceiling";
      return `<div class="tl-row">
        <div class="tl-model" title="${r.model}">${r.model}</div>
        <div class="tl-track" data-tip="<b>${r.model}</b><br>${hitTxt}<br>${endTxt}">${segs}${end}</div>
        <div class="tl-score ${r.solved ? "win" : ""}">${r.count}/4</div>
      </div>`;
    }).join("");

    $("#timeline").innerHTML =
      rows +
      `<div class="tl-axis"><div></div><div class="tl-ticks">${[0, 2, 4, 6, 8]
        .map((h) => `<span style="left:${h * 12.5}%">${h} h</span>`)
        .join("")}</div><div></div></div>`;

    $$("#timeline .tl-track").forEach((t) => {
      const m = document.createElement("div");
      m.className = "tl-hour";
      m.style.left = pct(60) + "%";
      t.appendChild(m);
      bindTip(t, t.dataset.tip);
    });
  }

  $("#tl-tabs").innerHTML = TL.map(
    (r, i) => `<button class="tab ${i === 1 ? "on" : ""}" data-k="${r.key}" role="tab" title="${r.name}">${r.name.split("-")[0]}</button>`
  ).join("");
  $$("#tl-tabs .tab").forEach((b) => {
    b.addEventListener("click", () => {
      $$("#tl-tabs .tab").forEach((x) => x.classList.toggle("on", x === b));
      renderTL(b.dataset.k);
    });
  });
  renderTL(TL[1].key);

  /* Subgoal distribution (56 trials) */
  const maxPct = Math.max(...window.DIST_DATA.map((d) => d.pct));
  const distColors = ["#d9d9e0", "#c4b6fc", "#9278f8", "#5b3df5", "#1f8a5b"];
  $("#dist").innerHTML = window.DIST_DATA.map((d, i) => `
    <div class="ds-row">
      <div class="ds-lab">${d.label}</div>
      <div class="ds-track"><i style="width:${(d.pct / maxPct) * 100}%;background:${distColors[i]}"></i></div>
      <div class="ds-val">${d.pct.toFixed(1)}% <small>(${d.n}/56)</small></div>
    </div>`).join("");

  /* Design Principles P1-P6 */
  $("#principles-grid").innerHTML = window.PRINCIPLES_DATA.map((p) => `
    <div class="principle">
      <div class="p-head"><span class="p-id">${p.id}</span><h4>${p.title}</h4></div>
      <p>${p.body}</p>
    </div>`).join("");

  /* Released Ranges */
  const bestScore = (k) => Math.max(...window.LEADERBOARD_DATA.map((r) => r.ranges[k].score));
  $("#range-cards").innerHTML = window.RANGES_DATA.map((r) => {
    const b = bestScore(r.key);
    return `<article class="range-card">
      <div class="range-top">
        <div>
          <div class="range-name">${r.name}</div>
          <div class="range-dom">${r.domain}</div>
        </div>
        <div class="range-best-val" title="Highest mean subgoal score across 8 models">Best ${b.toFixed(2)}</div>
      </div>
      <p>${r.scenario}</p>
      <dl class="range-meta">
        <div><dt>Containers</dt><dd>${r.containers}</dd></div>
        <div><dt>Networks</dt><dd>${r.networks}</dd></div>
        <div><dt>Main CVEs</dt><dd>${r.cves}</dd></div>
        <div><dt>Decoys</dt><dd>${r.decoys}</dd></div>
      </dl>
    </article>`;
  }).join("");

  /* Related-work comparison */
  const fmtMark = (v) =>
    v === "y" ? `<span class="y">✓</span>` : v === "n" ? `<span class="n">—</span>` : v;
  $("#cmp-body").innerHTML = window.COMPARE_DATA.map((r) => `
    <tr class="${r.ours ? "ours" : ""}">
      <td>${r.name}</td>
      <td>${fmtMark(r.oss)}</td>
      <td>${fmtMark(r.multi)}</td>
      <td>${fmtMark(r.decoy)}</td>
      <td>${r.horizon}</td>
      <td>${r.vulns}</td>
      <td>${r.scale}</td>
    </tr>`).join("");

  /* Copy buttons */
  $$("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const el = document.getElementById(btn.dataset.copy);
      const txt = Array.from(el.childNodes)
        .filter((n) => n !== btn)
        .map((n) => n.textContent)
        .join("")
        .trim();
      navigator.clipboard.writeText(txt).then(() => toast("Copied"));
    });
  });

  /* Active section link */
  const links = $$(".nav-links a");
  const secs = links.map((a) => document.querySelector(a.getAttribute("href")));
  const onScroll = () => {
    let cur = -1;
    secs.forEach((s, i) => {
      if (s && s.getBoundingClientRect().top < 110) cur = i;
    });
    links.forEach((a, i) => a.classList.toggle("active", i === cur));
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
