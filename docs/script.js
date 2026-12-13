(() => {
  "use strict";

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- tiny syntax highlighter ---------- */
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const span = (cls, s) => `<span class="tk-${cls}">${esc(s)}</span>`;

  const CS_KEYWORDS = "public|private|protected|internal|class|record|struct|interface|var|await|async|new|using|override|partial|return|true|false|required|static|string|long|int|bool|void|null|is|namespace|readonly|abstract|sealed|this|base|where|get|set|foreach|in|yield|const|out|default|not";
  const rules = {
    cs: new RegExp(
      [
        "(\\/\\/[^\\n]*)",                                       // 1 comment
        "(@?\"(?:[^\"\\\\\\n]|\\\\.)*\")",                       // 2 string
        `(\\b(?:${CS_KEYWORDS})\\b)`,                            // 3 keyword
        "(\\b(?:Add|Use|Map|With)[A-Za-z]*(?=[<(]))",            // 4 registration methods
        "(\\b[A-Z][A-Za-z0-9_]*(?=(?:<[^<>()\\n]*>)?\\())",      // 5 method call, optionally generic
        "(\\b[A-Z][A-Za-z0-9_]*\\b)",                            // 6 type
        "(\\b\\d+(?:\\.\\d+)?\\b)"                               // 7 number
      ].join("|"), "g"),
    sh: new RegExp(
      [
        "(#[^\\n]*)",
        "((?:^|\\n)[ \\t]*(?:dotnet|npm))",
        "(\"(?:[^\"\\\\\\n]|\\\\.)*\")"
      ].join("|"), "g"),
    err: new RegExp(
      [
        "(System\\.[A-Za-z.]*Exception)",
        "(https?:\\/\\/[^\\s]*[^\\s.])"
      ].join("|"), "g"),
  };
  const classes = {
    cs: [null, "c", "s", "k", "f", "f", "t", "n"],
    sh: [null, "c", "cmd", "s"],
    err: [null, "err", "s"],
  };

  function highlight(code, lang) {
    const re = rules[lang];
    if (!re) return esc(code);
    re.lastIndex = 0;
    let out = "", last = 0, m;
    while ((m = re.exec(code))) {
      if (m[0] === "") { re.lastIndex++; continue; }
      out += esc(code.slice(last, m.index));
      let idx = 1;
      while (idx < m.length && m[idx] === undefined) idx++;
      out += span(classes[lang][idx] || "p", m[0]);
      last = m.index + m[0].length;
    }
    return out + esc(code.slice(last));
  }

  function render(el, code, lang) {
    el.innerHTML = `<pre><code>${highlight(code.replace(/^\n/, ""), lang)}</code></pre>`;
  }

  // line counts must be read before the script elements are replaced by rendered code
  const snips = {};
  document.querySelectorAll("script[data-snip]").forEach((s) => {
    snips[s.dataset.snip] = s.textContent.split("\n").filter((l) => l.trim() !== "").length;
  });
  document.querySelectorAll(".code[data-lang]").forEach((el) => {
    const src = el.querySelector("script[type='text/plain']");
    if (src) render(el, src.textContent, el.dataset.lang);
  });

  /* ---------- tabs ---------- */
  document.querySelectorAll("[data-tabs]").forEach((group) => {
    const buttons = [...group.querySelectorAll("[data-tab]")];
    buttons.forEach((b) =>
      b.addEventListener("click", () => {
        buttons.forEach((x) => {
          const on = x === b;
          x.classList.toggle("active", on);
          x.setAttribute("aria-selected", on);
          document.getElementById(x.dataset.tab)?.classList.toggle("active", on);
        });
      })
    );
  });

  /* ---------- copy buttons ---------- */
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = document.querySelector(btn.dataset.copy)?.textContent ?? "";
      try { await navigator.clipboard.writeText(text); btn.textContent = "COPIED"; }
      catch { btn.textContent = "PRESS CTRL+C"; }
      setTimeout(() => (btn.textContent = "COPY"), 1600);
    });
  });

  /* ---------- honest line counts ---------- */
  document.querySelectorAll("em.count[data-count]").forEach((el) => {
    el.textContent = `${snips[el.dataset.count]} lines`;
  });

  const board = document.getElementById("scoreboard");
  if (board) {
    const pairs = [
      ["Three queries", "three"], ["Parent + children", "children"], ["Fan-out over ids", "fan"],
      ["Async stream", "stream"], ["DI scopes", "scope"], ["Own helper", "helper"],
    ];
    const max = Math.max(...Object.values(snips));
    board.innerHTML = pairs.map(([name, key]) => {
      const n = snips[`${key}-normal`], l = snips[`${key}-lib`];
      const diff = n - l;
      const pct = Math.round((diff / n) * 100);
      return `<div class="score-row"><span class="nm">${name}</span>` +
        `<span class="bars"><span class="bar n" style="--w:${(n / max) * 100}"></span><span class="bar l" style="--w:${(l / max) * 100}"></span></span>` +
        `<span class="save">${n} → ${l} · ${diff > 0 ? "−" + diff + " (−" + pct + "%)" : diff === 0 ? "same" : "+" + -diff}</span></div>`;
    }).join("") +
      `<div class="score-row" style="margin-top:6px"><span></span><span style="display:flex;gap:18px"><span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:var(--coral);margin-right:6px"></i>without</span><span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:var(--amber);margin-right:6px"></i>with .Parallel()</span></span><span></span></div>`;
  }

  /* ---------- animated logo ---------- */
  const EFP = {
    tile: "#14161f",
    width: 2.8,
    // the bars of F and P run underneath the letters in front of them
    masks: {
      F: ["M43.46 20 L25.07 20 L18.14 32 L25.07 44 L44.46 44"],
      P: ["M43.46 12 L20.45 12 L8.91 32 L20.45 52 L46.57 52", "M43.46 16 L22.76 16 L13.52 32 L22.76 48", "M43.46 20 L25.07 20 L18.14 32 L25.07 44 L44.46 44"],
    },
    // document order = stacking order
    segs: [
      { id: "Pbar", L: "P", c: "#b05cff", m: "P", d: "M55.09 24 H8.91" },
      { id: "Fbar", L: "F", c: "#ff9a3b", m: "F", d: "M15.83 28 H41.46" },
      { id: "Pspine", L: "P", c: "#b05cff", d: "M18.14 56 L4.29 32 L18.14 8 L45.86 8 L55.09 24" },
      { id: "C", L: "C", c: "#ff4f7b", d: "M43.46 12 L20.45 12 L8.91 32 L20.45 52 L46.57 52" },
      { id: "F1", L: "F", c: "#ff9a3b", d: "M22.76 48 L13.52 32 L15.83 28" },
      { id: "F2", L: "F", c: "#ff9a3b", d: "M15.83 28 L22.76 16 L43.46 16" },
      { id: "E1", L: "E", c: "#ffd24a", d: "M18.14 32 L25.07 20 L43.46 20" },
      { id: "E2", L: "E", c: "#ffd24a", d: "M18.14 32 L25.07 44 L44.46 44" },
      { id: "E3", L: "E", c: "#ffd24a", d: "M18.14 32 H58.31" },
    ],
    // E: three lines from the left centre. F: bottom to centre, then spine and middle bar. C: from the top right. P: up, right, down, then back along the bar.
    plan: [["E1", "E2", "E3"], ["F1"], ["F2", "Fbar"], ["C"], ["Pspine"], ["Pbar"]],
  };

  let efpUid = 0;
  function createLogo(host, opts = {}) {
    const uid = `efp${++efpUid}`;
    const masks = Object.entries(EFP.masks).map(([k, ds]) =>
      `<mask id="${uid}-${k}" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><rect width="64" height="64" fill="#fff"/>` +
      ds.map((d) => `<path d="${d}" fill="none" stroke="#000" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`).join("") + `</mask>`).join("");
    // the drawing point sits right after its own line in the stacking order, so lines drawn earlier cover it; the bars use the same mask as the bars themselves
    const head = (g) => !opts.heads ? "" :
      `<g${g.m ? ` mask="url(#${uid}-${g.m})"` : ""}><g data-head="${g.id}" visibility="hidden">` +
      `<circle r="4.6" fill="${g.c}" filter="url(#${uid}-g2)"/><circle r="2.4" fill="#fff" opacity=".9" filter="url(#${uid}-g1)"/><circle r="1.3" fill="#fff"/></g></g>`;
    const paths = EFP.segs.map((g) => `<path data-id="${g.id}" d="${g.d}" stroke="${g.c}"${g.m ? ` mask="url(#${uid}-${g.m})"` : ""}/>${head(g)}`).join("");
    const filters = opts.heads
      ? `<filter id="${uid}-g1" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="0.8"/></filter>` +
        `<filter id="${uid}-g2" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2"/></filter>`
      : "";
    host.innerHTML =
      `<svg viewBox="0 0 64 64" role="img" aria-label="EntityFrameworkCore.Parallel logo"><defs>${masks}${filters}</defs>` +
      `<rect width="64" height="64" rx="14" fill="${EFP.tile}"/>` +
      `<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${EFP.width}">${paths}</g></svg>`;

    const segs = {};
    EFP.segs.forEach((g) => {
      const el = host.querySelector(`path[data-id="${g.id}"]`);
      segs[g.id] = { ...g, el, len: el.getTotalLength(), head: host.querySelector(`[data-head="${g.id}"]`) };
    });
    // constant drawing speed; steps run one after another, a short pause separates the letters
    const PAUSE = 3;
    const starts = {};
    let cursor = 0;
    EFP.plan.forEach((step, i) => {
      const letter = segs[step[0]].L;
      if (!(letter in starts)) starts[letter] = cursor;
      step.forEach((id) => { segs[id].s = cursor; segs[id].e = cursor + segs[id].len; });
      cursor += Math.max(...step.map((id) => segs[id].len));
      const next = EFP.plan[i + 1];
      if (next && segs[next[0]].L !== letter) cursor += PAUSE;
    });
    const k = 0.92 / cursor;
    Object.values(segs).forEach((g) => { g.s *= k; g.e *= k; });
    Object.keys(starts).forEach((l) => { starts[l] *= k; });

    function render(t) {
      for (const g of Object.values(segs)) {
        const p = Math.min(1, Math.max(0, (t - g.s) / (g.e - g.s)));
        g.el.style.strokeDasharray = p >= 1 ? "none" : String(g.len);
        g.el.style.strokeDashoffset = p >= 1 ? "0" : String(g.len * (1 - p));
        g.el.style.visibility = p > 0 ? "visible" : "hidden";
        if (g.head) {
          if (p > 0 && p < 1) {
            const pt = g.el.getPointAtLength(g.len * p);
            g.head.setAttribute("transform", `translate(${pt.x.toFixed(2)} ${pt.y.toFixed(2)})`);
            g.head.setAttribute("visibility", "visible");
          } else {
            g.head.setAttribute("visibility", "hidden");
          }
        }
      }
    }
    render(1);
    return { render, starts };
  }

  // nav: draws once on load and again on hover; footer: draws on hover. The letters E F C P take their colour as they are drawn.
  document.querySelectorAll("[data-efp='once'], [data-efp='hover']").forEach((host) => {
    const logo = createLogo(host);
    const link = host.closest("a");
    const letters = link ? [...link.querySelectorAll("[data-letter]")] : [];
    const paint = (t) => letters.forEach((b) => b.classList.toggle("off", t < 1 && !(t > logo.starts[b.dataset.letter])));
    let playing = false;
    const play = () => {
      if (playing || reduceMotion) return;
      playing = true;
      const t0 = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - t0) / 1700);
        logo.render(t);
        paint(t);
        if (t < 1) requestAnimationFrame(step); else playing = false;
      };
      logo.render(0);
      paint(0);
      requestAnimationFrame(step);
    };
    if (host.dataset.efp === "once") play();
    link?.addEventListener("pointerenter", play);
    link?.addEventListener("focus", play);
  });
  // hero: driven by the same timeline as the lanes
  const heroLogoHost = document.querySelector("[data-efp='loop']");
  const heroLogo = heroLogoHost ? createLogo(heroLogoHost, { heads: true }) : null;
  const heroLetters = [...document.querySelectorAll(".logo-name [data-letter]")];
  /* ---------- lanes (hero animation + timeline lab) ---------- */
  const QUERIES = [
    { n: "Orders", ms: 120, c: "var(--lane-1)" },
    { n: "Details", ms: 180, c: "var(--lane-2)" },
    { n: "Count", ms: 60, c: "var(--lane-3)" },
    { n: "Sum", ms: 90, c: "var(--lane-4)" },
  ];

  const clamp01 = (x) => Math.min(1, Math.max(0, x));

  // mode "seq": each bar starts when the previous one ends. mode "par": all start at 0.
  function createGroup(host, title, code, mode, queries) {
    const g = document.createElement("div");
    g.className = "lane-group";
    g.innerHTML =
      `<div class="lane-title"><code>${esc(code)}</code><span class="total"></span></div>` +
      `<div class="lane-wrap">` +
      queries.map((q) => `<div class="lane-row"><span class="lbl">${q.n}</span><div class="lane-track"><div class="lane-bar"><i style="--c:${q.c}"></i><b></b></div></div></div>`).join("") +
      `<div class="playhead"></div></div>`;
    host.appendChild(g);
    const bars = [...g.querySelectorAll(".lane-bar")];
    const total = g.querySelector(".total");
    const wrap = g.querySelector(".lane-wrap");

    const layout = (qs, axisMax) => {
      let start = 0, end = 0;
      qs.forEach((q, i) => {
        const s = mode === "seq" ? start : 0;
        bars[i].style.left = `${(s / axisMax) * 100}%`;
        bars[i].style.width = `${(q.ms / axisMax) * 100}%`;
        bars[i].dataset.s = s;
        bars[i].dataset.d = q.ms;
        bars[i].querySelector("b").textContent = `${q.ms}ms`;
        start += q.ms;
        end = Math.max(end, s + q.ms);
      });
      total.textContent = mode === "seq" ? `await one by one: Σ ${end} ms` : `Task.WhenAll: max ${end} ms`;
      total.classList.toggle("win", mode === "par");
      g.dataset.end = end;
    };
    // t: 0..1 of the axis
    const progress = (t, axisMax) => {
      bars.forEach((b) => {
        const s = +b.dataset.s, d = +b.dataset.d;
        b.querySelector("i").style.setProperty("--p", clamp01((t * axisMax - s) / d));
      });
      wrap.style.setProperty("--t", clamp01(t));
      wrap.classList.toggle("done", t >= 1);
    };
    return { el: g, layout, progress, title };
  }

  function ticks(axisMax, step) {
    let h = "";
    for (let v = 0; v <= axisMax; v += step) h += `<span style="left:${(v / axisMax) * 100}%">${v}${v === 0 ? " ms" : ""}</span>`;
    return `<div class="lane-axis">${h}</div>`;
  }

  // hero: looping animation
  const hero = document.querySelector("#hero-lanes [data-lanes-host]");
  if (hero) {
    const total = QUERIES.reduce((a, q) => a + q.ms, 0);
    const seq = createGroup(hero, "seq", "await a; await b; await c; await d;", "seq", QUERIES);
    const par = createGroup(hero, "par", "Task.WhenAll(a, b, c, d)", "par", QUERIES);
    hero.insertAdjacentHTML("beforeend", ticks(total, 100));
    seq.layout(QUERIES, total);
    par.layout(QUERIES, total);
    const set = (t) => {
      seq.progress(t, total);
      par.progress(t, total);
      if (heroLogo) {
        heroLogo.render(t);
        heroLetters.forEach((b) => b.classList.toggle("on", t > heroLogo.starts[b.dataset.letter] || t >= 1));
      }
    };
    if (reduceMotion) {
      set(1);
    } else {
      const IDLE = 800, RUN = 4600, HOLD = 1800;
      let t0 = performance.now();
      const tick = (now) => {
        const e = (now - t0) % (IDLE + RUN + HOLD);
        set(clamp01((e - IDLE) / RUN));
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  // lab: sliders
  const labChart = document.getElementById("lab-chart");
  if (labChart) {
    const controls = document.getElementById("lab-controls");
    const qs = QUERIES.map((q) => ({ ...q }));
    controls.innerHTML = qs.map((q, i) =>
      `<div class="ctl"><label for="s${i}">${q.n}</label><input type="range" id="s${i}" min="20" max="400" step="10" value="${q.ms}" style="--c:${q.c}"><output id="o${i}">${q.ms} ms</output></div>`).join("");

    const seq = createGroup(labChart, "seq", "await a; await b; await c; await d;", "seq", qs);
    const par = createGroup(labChart, "par", "Task.WhenAll(a, b, c, d)", "par", qs);
    const axisHost = document.createElement("div");
    labChart.appendChild(axisHost);

    let axisMax = 450, anim = 0;
    const apply = (t = 1) => {
      const sum = qs.reduce((a, q) => a + q.ms, 0);
      const max = Math.max(...qs.map((q) => q.ms));
      axisMax = Math.max(200, Math.ceil(sum / 100) * 100);
      seq.layout(qs, axisMax);
      par.layout(qs, axisMax);
      axisHost.innerHTML = ticks(axisMax, axisMax > 700 ? 200 : 100);
      seq.progress(t, axisMax);
      par.progress(t, axisMax);
      document.getElementById("v-seq").textContent = `${sum} ms`;
      document.getElementById("v-par").textContent = `${max} ms`;
    };
    qs.forEach((q, i) => {
      document.getElementById(`s${i}`).addEventListener("input", (e) => {
        q.ms = +e.target.value;
        document.getElementById(`o${i}`).textContent = `${q.ms} ms`;
        cancelAnimationFrame(anim);
        apply(1);
      });
    });
    apply(1);

    document.getElementById("lab-replay")?.addEventListener("click", () => {
      cancelAnimationFrame(anim);
      const dur = reduceMotion ? 1 : 2600, start = performance.now();
      const step = (now) => {
        const t = clamp01((now - start) / dur);
        seq.progress(t, axisMax);
        par.progress(t, axisMax);
        if (t < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    });
  }

  /* ---------- benchmark bars (numbers from three runs of PerformanceTests) ---------- */
  const bench = document.getElementById("bench");
  if (bench) {
    const rows = [
      { nm: "One query with Include", sub: "context.Orders.Include(o => o.Details)", v: 12.6, lo: 12.2, hi: 12.8, c: "var(--lane-4)" },
      { nm: "Sequential on one context", sub: "await orders; await details;", v: 4.6, lo: 4.2, hi: 5.0, c: "var(--lane-2)" },
      { nm: "Library: two factory queries", sub: "Set<OrderContext, Order>() + Task.WhenAll", v: 3.9, lo: 3.4, hi: 4.6, c: "var(--lane-1)" },
      { nm: "Hand-written parallel contexts", sub: "two CreateDbContext() + Task.WhenAll", v: 3.6, lo: 3.3, hi: 3.8, c: "var(--lane-3)" },
    ];
    bench.innerHTML = rows.map((r) =>
      `<div class="bench-row"><div class="nm">${esc(r.nm)}<small>${esc(r.sub)}</small></div>` +
      `<div class="bench-track"><div class="bench-fill" style="--v:${r.v};--c:${r.c}"></div><div class="bench-range" style="--lo:${r.lo};--hi:${r.hi}"></div></div>` +
      `<div class="bench-val">${r.v.toFixed(1)} s<small>min–max ${r.lo.toFixed(1)}–${r.hi.toFixed(1)} s</small></div></div>`).join("");
  }

  /* ---------- API explorer ---------- */
  const api = [
    {
      name: "Parallel()", kind: "extension · IDbContextFactory<TContext>",
      sig: "IDbContextFactory<DbContext> Parallel<TContext>(this IDbContextFactory<TContext> contextFactory)\n    where TContext : DbContext",
      text: "Wraps a typed factory as IDbContextFactory<DbContext> (a DbContextFactoryWrapper<TContext>). Set<TEntity>() on the result needs no context type.",
      file: "usage", code: "var orders = await _factory.Parallel()\n    .Set<Order>()\n    .Where(o => o.Id > 3)\n    .ToListAsync();"
    },
    {
      name: "Set<TContext, TEntity>()", kind: "extension · IDbContextFactory<TContext>",
      sig: "IQueryable<TEntity> Set<TContext, TEntity>(this IDbContextFactory<TContext> contextFactory)\n    where TContext : DbContext where TEntity : class",
      text: "Starting point without Parallel(). TEntity must be exposed as a DbSet<TEntity> on the context. No context is created until the query executes.",
      file: "usage", code: "var orders = await _factory.Set<OrderContext, Order>()\n    .Where(o => o.Id > 3)\n    .ToListAsync();"
    },
    {
      name: "Set<TEntity>()", kind: "extension · IDbContextFactory<DbContext>",
      sig: "IQueryable<TEntity> Set<TEntity>(this IDbContextFactory<DbContext> contextFactory)\n    where TEntity : class",
      text: "Starting point on a factory typed as IDbContextFactory<DbContext>, i.e. the result of Parallel() or Cast(). Allows code that does not depend on a concrete context type.",
      file: "usage", code: "IDbContextFactory<DbContext> db = _factory.Parallel();\n\nvar order = await db.Set<Order>().FirstAsync();\nvar detail = await db.Set<Detail>().FirstAsync();"
    },
    {
      name: "Cast<TContextIn, TContextOut>()", kind: "extension · IDbContextFactory<TContextIn>",
      sig: "IDbContextFactory<TContextOut> Cast<TContextIn, TContextOut>(this IDbContextFactory<TContextIn> contextFactory)\n    where TContextIn : TContextOut where TContextOut : DbContext",
      text: "Down-casts the type parameter of the factory, because IDbContextFactory<TContext> is not covariant since EF Core 6 (dotnet/efcore#26630). Parallel() corresponds to TContextOut = DbContext.",
      file: "usage", code: "IDbContextFactory<DbContext> db = _factory.Cast<OrderContext, DbContext>();\n\nvar order = await db.Set<Order>().FirstAsync();"
    },
    {
      name: "QueryProvider + IQueryContext", kind: "public types",
      sig: "class QueryProvider : IAsyncQueryProvider { QueryProvider(IQueryContext queryContext) }\ninterface IQueryContext {\n    TResult Execute<TResult>(Expression query);\n    TResult ExecuteAsync<TResult>(Expression query, CancellationToken cancellationToken);\n}",
      text: "QueryProvider hands every execution to an IQueryContext. DbContextFactoryQueryContext<TContext, TEntity> implements it: it creates the context from the factory and runs the query on it.",
      file: "how the pieces connect", code: "new EntityQueryable<TEntity>(\n    new QueryProvider(\n        new DbContextFactoryQueryContext<TContext, TEntity>(contextFactory)),\n    new EntityType<TEntity>());"
    },
    {
      name: "DisposeAfterEnumeration()", kind: "extension · IEnumerable<T> / IAsyncEnumerable<T>",
      sig: "IEnumerable<T> DisposeAfterEnumeration<T>(this IEnumerable<T> source, IDisposable dbSet)\nIAsyncEnumerable<T> DisposeAfterEnumeration<T>(this IAsyncEnumerable<T> source, IAsyncDisposable dbSet)",
      text: "Wraps a sequence so that a disposable (here: the DbContext) is released when enumeration finishes. The library uses it for streamed results; it is public.",
      file: "usage", code: "using EntityFrameworkCore.Parallel;\n\nvar context = await _factory.CreateDbContextAsync();\n\nIAsyncEnumerable<Order> orders = context.Orders\n    .AsNoTracking()\n    .AsAsyncEnumerable()\n    .DisposeAfterEnumeration(context);"
    },
    {
      name: "EntityQueryRootExpressionReplaceVisitor", kind: "public static class",
      sig: "static Expression ReplaceProvider<TEntity>(Expression query, DbSet<TEntity> set, IQueryProvider provider)\n    where TEntity : class",
      text: "Replaces the EF root expression of a query with that of a given DbSet and provider. Throws ArgumentException if the query has no EntityQueryRootExpression.",
      file: "usage", code: "var replaced = EntityQueryRootExpressionReplaceVisitor\n    .ReplaceProvider(query, set, provider);"
    },
  ];

  const apiList = document.getElementById("api-list");
  const apiDetail = document.getElementById("api-detail");
  if (apiList && apiDetail) {
    api.forEach((a, i) => {
      const b = document.createElement("button");
      b.className = "api-item" + (i === 0 ? " active" : "");
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === 0);
      b.innerHTML = `<span class="nm">${esc(a.name)}</span><span class="kind">${esc(a.kind)}</span>`;
      apiList.appendChild(b);

      const p = document.createElement("div");
      p.className = "panel" + (i === 0 ? " active" : "");
      p.innerHTML =
        `<div class="card"><h3>${esc(a.name)}</h3><div class="sig">${esc(a.sig)}</div><p>${esc(a.text)}</p></div>` +
        `<div class="window good"><div class="window-bar"><i></i><i></i><i></i><span>${esc(a.file)}</span></div><div class="code"></div></div>`;
      apiDetail.appendChild(p);
      render(p.querySelector(".code"), a.code, "cs");

      b.addEventListener("click", () => {
        [...apiList.children].forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-selected", x === b); });
        [...apiDetail.children].forEach((x) => x.classList.toggle("active", x === p));
      });
    });
  }

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
})();
