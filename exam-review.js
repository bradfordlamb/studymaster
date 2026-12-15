(function () {
  "use strict";
  const INK = "#e7eefc";
  const GRID = "#3c5278";
  const LINE = "#81e6ca";
  const DOT = "#f9d875";
  const ALT = "#e6a0ff";

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function fmt(n) {
    if (Object.is(n, -0)) return "0";
    if (Math.abs(n - Math.round(n)) < 1e-6) return String(Math.round(n));
    const t = Math.round(n * 100) / 100;
    return String(t);
  }
  function plane(o) {
    const x0 = o.x0, x1 = o.x1, y0 = o.y0, y1 = o.y1;
    const w = o.w || 340, h = o.h || 280;
    const title = o.title || "", xlabel = o.xlabel || "", ylabel = o.ylabel || "";
    const padL = o.padL || (ylabel ? 52 : 42), padR = o.padR || 16;
    const padT = title ? 26 : 12, padB = xlabel ? 34 : 20;
    const iw = w - padL - padR, ih = h - padT - padB;
    const X = x => padL + (x - x0) / (x1 - x0) * iw;
    const Y = y => padT + (y1 - y) / (y1 - y0) * ih;
    const xStep = o.xStep || 1, yStep = o.yStep || 1;
    const xEvery = o.xEvery || xStep, yEvery = o.yEvery || yStep;
    let s = "";
    for (let x = Math.ceil((x0 - 1e-8) / xStep) * xStep; x <= x1 + 1e-6; x += xStep) {
      s += `<line x1="${X(x).toFixed(1)}" y1="${Y(y0).toFixed(1)}" x2="${X(x).toFixed(1)}" y2="${Y(y1).toFixed(1)}" stroke="${GRID}" stroke-width="1"/>`;
    }
    for (let y = Math.ceil((y0 - 1e-8) / yStep) * yStep; y <= y1 + 1e-6; y += yStep) {
      s += `<line x1="${X(x0).toFixed(1)}" y1="${Y(y).toFixed(1)}" x2="${X(x1).toFixed(1)}" y2="${Y(y).toFixed(1)}" stroke="${GRID}" stroke-width="1"/>`;
    }
    const yOn = y0 <= 0 && 0 <= y1, xOn = x0 <= 0 && 0 <= x1;
    if (o.axis !== false && yOn) s += `<line x1="${X(x0).toFixed(1)}" y1="${Y(0).toFixed(1)}" x2="${X(x1).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="${INK}" stroke-width="1.5"/>`;
    if (o.axis !== false && xOn) s += `<line x1="${X(0).toFixed(1)}" y1="${Y(y0).toFixed(1)}" x2="${X(0).toFixed(1)}" y2="${Y(y1).toFixed(1)}" stroke="${INK}" stroke-width="1.5"/>`;
    s += `<rect x="${X(x0).toFixed(1)}" y="${Y(y1).toFixed(1)}" width="${iw.toFixed(1)}" height="${ih.toFixed(1)}" fill="none" stroke="${INK}" stroke-width="1.3"/>`;
    const yBase = yOn ? 0 : y0, xBase = xOn ? 0 : x0;
    for (let x = Math.ceil((x0 - 1e-8) / xEvery) * xEvery; x <= x1 + 1e-6; x += xEvery) {
      if (Math.abs(x) < 1e-6 && yOn) continue;
      s += `<text x="${X(x).toFixed(1)}" y="${(Y(yBase) + 12).toFixed(1)}" text-anchor="middle" font-size="10" fill="${INK}">${o.xFmt ? o.xFmt(x) : fmt(x)}</text>`;
    }
    for (let y = Math.ceil((y0 - 1e-8) / yEvery) * yEvery; y <= y1 + 1e-6; y += yEvery) {
      if (Math.abs(y) < 1e-6 && xOn) continue;
      s += `<text x="${(X(xBase) - 5).toFixed(1)}" y="${(Y(y) + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="${INK}">${o.yFmt ? o.yFmt(y) : fmt(y)}</text>`;
    }
    if (title) s += `<text x="${(w / 2).toFixed(1)}" y="15" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">${esc(title)}</text>`;
    if (xlabel) s += `<text x="${(padL + iw / 2).toFixed(1)}" y="${h - 6}" text-anchor="middle" font-size="11" fill="${INK}">${esc(xlabel)}</text>`;
    if (ylabel) {
      const cy = padT + ih / 2;
      s += `<text x="14" y="${cy.toFixed(1)}" text-anchor="middle" font-size="10" fill="${INK}" transform="rotate(-90 14 ${cy.toFixed(1)})">${esc(ylabel)}</text>`;
    }
    if (o.draw) s += o.draw(X, Y);
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.label || title || xlabel || "Graph")}">${s}</svg>`;
  }
  function seg(X, Y, a, b, c, d, color, sw) {
    return `<line x1="${X(a).toFixed(1)}" y1="${Y(b).toFixed(1)}" x2="${X(c).toFixed(1)}" y2="${Y(d).toFixed(1)}" stroke="${color || LINE}" stroke-width="${sw || 2.6}" stroke-linecap="round"/>`;
  }
  function dots(X, Y, pts, color) {
    return pts.map(([x, y]) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="3.5" fill="${color || DOT}" stroke="#121e34" stroke-width="0.8"/>`).join("");
  }
  function tag(X, Y, x, y, text, dx, dy) {
    return `<text x="${(X(x) + (dx || 6)).toFixed(1)}" y="${(Y(y) + (dy || -6)).toFixed(1)}" font-size="11" font-weight="700" fill="#fff">${esc(text)}</text>`;
  }
  function fnLine(X, Y, x0, x1, y0, y1, fn, color) {
    const n = 100, out = [];
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n;
      const y = fn(x);
      const inside = y >= y0 - 1e-9 && y <= y1 + 1e-9;
      if (inside) {
        if (prev && (prev.y < y0 || prev.y > y1)) {
          const yb = prev.y < y0 ? y0 : y1;
          const t = (yb - prev.y) / (y - prev.y);
          out.push([prev.x + (x - prev.x) * t, yb]);
        }
        out.push([x, Math.min(y1, Math.max(y0, y))]);
      } else if (prev && prev.y >= y0 && prev.y <= y1) {
        const yb = y < y0 ? y0 : y1;
        const t = (yb - prev.y) / (y - prev.y);
        out.push([prev.x + (x - prev.x) * t, yb]);
      }
      prev = { x, y };
    }
    if (out.length < 2) return "";
    return `<polyline points="${out.map(([x, y]) => X(x).toFixed(1) + "," + Y(y).toFixed(1)).join(" ")}" fill="none" stroke="${color || LINE}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  function xyPlane(extra) {
    return plane(Object.assign({ x0: -9, x1: 9, y0: -9, y1: 9, xEvery: 1, yEvery: 1, w: 340, h: 320, padL: 36 }, extra));
  }
  function stack(items) {
    return `<div class="fig-stack">${items.map(([lab, html]) => `<figure><figcaption>${esc(lab)}</figcaption>${html}</figure>`).join("")}</div>`;
  }
  function gridChoice(items) {
    return `<div class="fig-grid">${items.map(([lab, html]) => `<figure><figcaption>${esc(lab)}</figcaption>${html}</figure>`).join("")}</div>`;
  }
  function table(headers, rows, caption) {
    return `<table class="qtable">${caption ? `<caption>${esc(caption)}</caption>` : ""}<thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  function numberLine(o) {
    const min = o.min, max = o.max, w = 520, h = 86, L = 26, R = 22, y = 34;
    const X = v => L + (v - min) / (max - min) * (w - L - R);
    let s = `<polygon points="${L},${y} ${L + 9},${y - 5} ${L + 9},${y + 5}" fill="${INK}"/><polygon points="${w - R},${y} ${w - R - 9},${y - 5} ${w - R - 9},${y + 5}" fill="${INK}"/>`;
    s += `<line x1="${L + 8}" y1="${y}" x2="${w - R - 8}" y2="${y}" stroke="${INK}" stroke-width="2"/>`;
    for (let v = min; v <= max; v++) {
      s += `<line x1="${X(v).toFixed(1)}" y1="${y - 7}" x2="${X(v).toFixed(1)}" y2="${y + 7}" stroke="${INK}"/>`;
      s += `<text x="${X(v).toFixed(1)}" y="${y + 24}" text-anchor="middle" font-size="12" fill="${INK}">${v}</text>`;
    }
    const thick = (a, b) => { if (a == null || b == null || a === b) return; s += `<line x1="${X(a).toFixed(1)}" y1="${y}" x2="${X(b).toFixed(1)}" y2="${y}" stroke="${LINE}" stroke-width="7"/>`; };
    (o.spans || []).forEach(([a, b]) => thick(a, b));
    const mark = (v, open) => { s += `<circle cx="${X(v).toFixed(1)}" cy="${y}" r="6" fill="${open ? "#121e34" : LINE}" stroke="${LINE}" stroke-width="2.4"/>`; };
    (o.opens || []).forEach(v => mark(v, true));
    (o.closes || []).forEach(v => mark(v, false));
    return `<svg class="nline" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.label || "Number line")}">${s}</svg>`;
  }
  function boxplots(series, min, max, step, xlabel) {
    const w = 560, rowH = 48, top = 16, axisY = top + series.length * rowH + 8, h = axisY + 40, L = 118, R = 18;
    const X = v => L + (v - min) / (max - min) * (w - L - R);
    let s = "";
    series.forEach((r, i) => {
      const y = top + i * rowH + 20;
      s += `<text x="6" y="${y + 4}" font-size="13" fill="${INK}">${esc(r.name)}</text>`;
      s += `<line x1="${X(r.min)}" y1="${y}" x2="${X(r.q1)}" y2="${y}" stroke="${INK}" stroke-width="2"/>`;
      s += `<line x1="${X(r.q3)}" y1="${y}" x2="${X(r.max)}" y2="${y}" stroke="${INK}" stroke-width="2"/>`;
      s += `<line x1="${X(r.min)}" y1="${y - 7}" x2="${X(r.min)}" y2="${y + 7}" stroke="${INK}" stroke-width="2"/>`;
      s += `<line x1="${X(r.max)}" y1="${y - 7}" x2="${X(r.max)}" y2="${y + 7}" stroke="${INK}" stroke-width="2"/>`;
      s += `<rect x="${X(r.q1).toFixed(1)}" y="${y - 13}" width="${(X(r.q3) - X(r.q1)).toFixed(1)}" height="26" fill="none" stroke="${LINE}" stroke-width="2.2"/>`;
      s += `<line x1="${X(r.med)}" y1="${y - 13}" x2="${X(r.med)}" y2="${y + 13}" stroke="${DOT}" stroke-width="3"/>`;
    });
    s += `<line x1="${L}" y1="${axisY}" x2="${w - R}" y2="${axisY}" stroke="${INK}" stroke-width="1.5" marker-end=""/>`;
    s += `<polygon points="${w - R},${axisY} ${w - R - 8},${axisY - 4} ${w - R - 8},${axisY + 4}" fill="${INK}"/>`;
    for (let v = min; v <= max; v += step) {
      s += `<text x="${X(v).toFixed(1)}" y="${axisY + 16}" text-anchor="middle" font-size="11" fill="${INK}">${v}</text>`;
    }
    s += `<text x="${((L + w - R) / 2).toFixed(1)}" y="${h - 6}" text-anchor="middle" font-size="12" fill="${INK}">${esc(xlabel)}</text>`;
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Box and whisker plots">${s}</svg>`;
  }
  function vennPair(left, mid, right, note) {
    return `<svg viewBox="0 0 250 150" role="img" aria-label="Venn diagram, ${esc(note || "")}"><rect x="6" y="6" width="238" height="138" fill="none" stroke="${INK}" rx="6"/><text x="125" y="22" text-anchor="middle" font-size="11" fill="${INK}">Eighth Graders</text><text x="78" y="40" text-anchor="middle" font-size="11" fill="${LINE}">Band</text><text x="172" y="40" text-anchor="middle" font-size="11" fill="${DOT}">Math club</text><circle cx="100" cy="88" r="46" fill="none" stroke="${LINE}" stroke-width="2"/><circle cx="150" cy="88" r="46" fill="none" stroke="${DOT}" stroke-width="2"/><text x="78" y="93" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${left}</text><text x="125" y="93" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${mid}</text><text x="172" y="93" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${right}</text></svg>`;
  }
  function setVenn(mode, caption) {
    const box = `<rect x="8" y="8" width="220" height="130" fill="none" stroke="${INK}" rx="4"/>`;
    let body = "";
    if (mode === "RinW") body = `<circle cx="118" cy="78" r="50" fill="none" stroke="${DOT}" stroke-width="2"/><circle cx="118" cy="86" r="22" fill="none" stroke="${LINE}" stroke-width="2"/><text x="118" y="48" text-anchor="middle" fill="${DOT}" font-size="14">W</text><text x="118" y="90" text-anchor="middle" fill="${LINE}" font-size="14">R</text>`;
    if (mode === "WinR") body = `<circle cx="118" cy="78" r="50" fill="none" stroke="${LINE}" stroke-width="2"/><circle cx="118" cy="86" r="22" fill="none" stroke="${DOT}" stroke-width="2"/><text x="118" y="48" text-anchor="middle" fill="${LINE}" font-size="14">R</text><text x="118" y="90" text-anchor="middle" fill="${DOT}" font-size="14">W</text>`;
    if (mode === "overlap") body = `<circle cx="96" cy="78" r="40" fill="none" stroke="${LINE}" stroke-width="2"/><circle cx="142" cy="78" r="40" fill="none" stroke="${DOT}" stroke-width="2"/><text x="78" y="74" fill="${LINE}" font-size="14">R</text><text x="150" y="74" fill="${DOT}" font-size="14">W</text>`;
    if (mode === "apart") body = `<circle cx="78" cy="78" r="36" fill="none" stroke="${LINE}" stroke-width="2"/><circle cx="160" cy="78" r="36" fill="none" stroke="${DOT}" stroke-width="2"/><text x="78" y="82" text-anchor="middle" fill="${LINE}" font-size="14">R</text><text x="160" y="82" text-anchor="middle" fill="${DOT}" font-size="14">W</text>`;
    return `<svg viewBox="0 0 236 168" role="img" aria-label="${esc(caption)}">${box}${body}<text x="118" y="158" text-anchor="middle" font-size="11" fill="${INK}">${esc(caption)}</text></svg>`;
  }
  let mapCount = 0;
  function mapping(pairs, bad) {
    const mid = "mh" + (++mapCount);
    const xs = [...new Set(pairs.map(p => p[0]))];
    const ys = [...new Set(pairs.map(p => p[1]))];
    const h = Math.max(xs.length, ys.length) * 28 + 36;
    const yOf = (arr, v) => 28 + arr.indexOf(v) * 28;
    let s = `<ellipse cx="54" cy="${h / 2}" rx="36" ry="${h / 2 - 10}" fill="none" stroke="${LINE}" stroke-width="2"/><ellipse cx="176" cy="${h / 2}" rx="36" ry="${h / 2 - 10}" fill="none" stroke="${DOT}" stroke-width="2"/><text x="54" y="16" text-anchor="middle" font-size="12" fill="${LINE}">x</text><text x="176" y="16" text-anchor="middle" font-size="12" fill="${DOT}">y</text>`;
    xs.forEach(v => { s += `<text x="54" y="${yOf(xs, v) + 4}" text-anchor="middle" font-size="14" fill="#fff">${v}</text>`; });
    ys.forEach(v => { s += `<text x="176" y="${yOf(ys, v) + 4}" text-anchor="middle" font-size="14" fill="#fff">${v}</text>`; });
    pairs.forEach(([a, b]) => { s += `<line x1="72" y1="${yOf(xs, a)}" x2="158" y2="${yOf(ys, b)}" stroke="${INK}" stroke-width="1.4" marker-end="url(#${mid})"/>`; });
    return `<svg viewBox="0 0 230 ${h}" role="img" aria-label="${bad ? "Mapping that is not a function" : "Mapping diagram"}"><defs><marker id="${mid}" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6" fill="${INK}"/></marker></defs>${s}</svg>`;
  }

  const Q = [];
  function add(n, topic, q, a, choices, explanation, figure) {
    Q.push({
      id: "exam-q-" + n,
      number: n,
      kind: "review",
      source: "Dec. Semester Exam Review Part I · Q" + n,
      topic, q, a, choices, explanation,
      figure: figure || ""
    });
  }

  add(1, "Slope",
    "The graph models the value of a machine over a 10-year period. Which equation best represents the relationship between x, the age of the machine in years, and y, the value of the machine in dollars over this 10-year period?",
    "B. y = −500x + 8,000",
    ["A. y = −0.002x + 2,500", "B. y = −500x + 8,000", "C. y = 500x + 8,000", "D. y = 0.002x + 2,500"],
    "The y-axis is in thousands of dollars, so the line starts at 8 thousand ($8,000) and ends at 3 thousand ($3,000) when the machine is 10 years old. Slope = rise/run = (3,000 − 8,000) / 10 = −500 dollars per year. A new machine (x = 0) is worth $8,000, so y = −500x + 8,000.",
    plane({ x0: 0, x1: 10, y0: 0, y1: 10, title: "Value of a Machine", xlabel: "Age of Machine (years)", ylabel: "Value (thousands of dollars)", label: "Line from (0, 8) down to (10, 3)", draw: (X, Y) => seg(X, Y, 0, 8, 10, 3) + dots(X, Y, [[0, 8], [10, 3]]) }));

  add(2, "Rational Numbers",
    "Four students are each trying to raise the same amount of money for a class trip. The table below shows how much of each student’s goal has been met. Which list shows the numbers in the table in order from least to greatest?",
    "C. 5/8, 65%, 2/3, 0.7",
    ["A. 0.7, 65%, 2/3, 5/8", "B. 0.7, 5/8, 65%, 2/3", "C. 5/8, 65%, 2/3, 0.7", "D. 5/8, 2/3, 65%, 0.7"],
    "Turn every number into a decimal. 5/8 = 0.625. 65% = 0.65. 2/3 ≈ 0.667. Chelsea’s 0.7 = 0.700. From least to greatest: 0.625, 0.65, 0.667, 0.700, which is 5/8, 65%, 2/3, 0.7.",
    table(["Student", "Part of Goal Met"], [["Chelsea", "0.7"], ["Devon", "2/3"], ["Huang", "5/8"], ["Marcela", "65%"]], "Fund-Raiser Progress"));

  add(3, "Linear Relationships",
    "The graph below shows the balance remaining on Jason’s loan after he makes each payment. Based on this graph, what will be the balance remaining on Jason’s loan after he makes the 12th payment?",
    "$300",
    ["$300", "$450", "$150", "$0"],
    "The dots fall in a straight line: $2,100 before any payment, then $150 less after each payment (2,100 to 1,950 to 1,800…). After 12 payments, subtract 12 × 150 = $1,800. 2,100 − 1,800 = $300. The graph lands on the $300 line at payment 12.",
    plane({ x0: 0, x1: 12, y0: 0, y1: 2100, xEvery: 2, yStep: 300, yEvery: 300, title: "Jason’s Loan Balance", xlabel: "Number of Payments Made", ylabel: "Balance Remaining (dollars)", w: 380, h: 300, label: "Loan balance falling $150 per payment to $300", draw: (X, Y) => seg(X, Y, 0, 2100, 12, 300) + dots(X, Y, Array.from({ length: 13 }, (_, i) => [i, 2100 - 150 * i])) }));

  const t4 = (rows) => table(["x", "y"], rows);
  add(4, "Linear Relationships",
    "Which table contains only corresponding x-values and y-values where the value of y is 3 more than the quotient of x and 2?",
    "B",
    ["A", "B", "C", "D"],
    "“The quotient of x and 2” means x ÷ 2. Then add 3: y = x/2 + 3. Check x = 7: 7/2 + 3 = 3.5 + 3 = 6.5. x = 10 gives 8, x = 14 gives 10, and x = 17 gives 11.5. That is table B. Table C forgot the +3. Table A added 3 before dividing.",
    gridChoice([
      ["A", t4([["7", "5"], ["10", "6.5"], ["14", "8.5"], ["17", "10"]])],
      ["B", t4([["7", "6.5"], ["10", "8"], ["14", "10"], ["17", "11.5"]])],
      ["C", t4([["7", "3.5"], ["10", "5"], ["14", "7"], ["17", "8.5"]])],
      ["D", t4([["7", "0.5"], ["10", "2"], ["14", "4"], ["17", "5.5"]])]
    ]));

  add(5, "Equations",
    "Which situation can be represented by this equation? 340 + 5x = 650 − 8x",
    "A. Sierra has a bucket that originally contained 340 fl oz of water and is being filled at a rate of 5 fl oz per minute. Brian has a bucket that originally contained 650 fl oz of water and is being drained at a rate of 8 fl oz per minute. What is x, the number of minutes that need to pass in order for the two buckets to contain the same amount of water?",
    [
      "A. Sierra has a bucket that originally contained 340 fl oz of water and is being filled at a rate of 5 fl oz per minute. Brian has a bucket that originally contained 650 fl oz of water and is being drained at a rate of 8 fl oz per minute. What is x, the number of minutes that need to pass in order for the two buckets to contain the same amount of water?",
      "B. Sierra started with savings of $340 and spends $8 of her savings every week. Brian started with savings of $650 and adds $5 to his savings every week. What is x, the number of weeks that need to pass in order for Sierra and Brian to have the same amount of savings?",
      "C. Sierra started with 340 cans of food for a food drive. She collects 5 more cans every day. Brian started with 650 cans of food for the food drive. He collects 8 more cans every day. What is x, the number of days that need to pass in order for Sierra and Brian to have the same number of cans of food?",
      "D. Sierra earns 345 points on each level of a video game. Brian earns 642 points on each level of the same video game. What is x, the number of levels that Sierra and Brian would have to play in order for them to have an equal number of points?"
    ],
    "340 + 5x starts at 340 and grows by 5 each minute. 650 − 8x starts at 650 and drops by 8 each minute. The equals sign means the two amounts match after x minutes. That is Sierra’s bucket filling and Brian’s bucket draining. Choice B swaps the +5 and the −8.");

  function slopeGraph(fn, label) {
    return xyPlane({ label, draw: (X, Y) => fnLine(X, Y, -9, 9, -9, 9, fn) });
  }
  add(6, "Slope",
    "Which graph best represents the equation y = 1.4x + 2?",
    "D",
    ["A", "B", "C", "D"],
    "In y = mx + b, b is the y-intercept and m is the slope. This line crosses the y-axis at 2, and the slope 1.4 = 7/5, so from (0, 2) go right 5 and up 7 to (5, 9). Graph D does both. Graph B has the same steepness but crosses near 1, not 2. Graphs A and C go through the origin, so their intercept is 0.",
    gridChoice([
      ["A", slopeGraph(x => x, "Line through the origin with slope 1")],
      ["B", slopeGraph(x => 1.4 * x + 1, "Line with y-intercept 1 and slope 1.4")],
      ["C", slopeGraph(x => 2 * x, "Steeper line through the origin")],
      ["D", slopeGraph(x => 1.4 * x + 2, "Line with y-intercept 2 and slope 1.4")]
    ]));

  add(7, "Percentages",
    "The graph below shows the number of students at Collins Middle School enrolled in Spanish classes over a 6-year period. Based on the graph, which statement is true?",
    "1. The number of students enrolled in Spanish increased by about 300% from Year 1 to Year 6.",
    [
      "1. The number of students enrolled in Spanish increased by about 300% from Year 1 to Year 6.",
      "2. The number of students enrolled in Spanish during Year 6 was about 7½ times the number enrolled in Spanish in Year 1.",
      "3. The number of students enrolled in Spanish increased the most from Year 5 to Year 6.",
      "4. The number of eighth-grade students enrolled in Spanish increased by about 25% each year."
    ],
    "Year 1 is about 25 students and Year 6 is about 100. The increase is 100 − 25 = 75. Percent increase = 75 / 25 = 3 = 300%. Year 6 is 100/25 = 4 times Year 1, not 7½ times. The biggest jump is about 25 students (Year 1 to 2, and Year 2 to 3), bigger than Year 5 to Year 6. The graph is all Spanish students, not only eighth graders.",
    plane({ x0: 0.4, x1: 6.6, y0: 0, y1: 110, xStep: 1, yStep: 10, xEvery: 1, yEvery: 10, title: "Spanish Class Enrollment", xlabel: "Year", ylabel: "Number of Students", w: 380, h: 280, axis: false, label: "Bar chart about 25, 50, 75, 72, 88, and 100 students", draw: (X, Y) => [[1, 25], [2, 50], [3, 75], [4, 72], [5, 88], [6, 100]].map(([x, h]) => `<rect x="${(X(x) - 14).toFixed(1)}" y="${Y(h).toFixed(1)}" width="28" height="${(Y(0) - Y(h)).toFixed(1)}" fill="${LINE}"/>`).join("") }));

  add(8, "Slope",
    "Triangles PQR and RST are similar right triangles. Which proportion can be used to show that the slope of PR is equal to the slope of RT?",
    "A. (3 − 7) / (−4 − (−7)) = (−5 − 3) / (2 − (−4))",
    [
      "A. (3 − 7) / (−4 − (−7)) = (−5 − 3) / (2 − (−4))",
      "B. (3 − (−4)) / (7 − (−7)) = (−5 − 2) / (3 − (−4))",
      "C. (−4 − (−7)) / (3 − 7) = (2 − (−4)) / (−5 − 3)",
      "D. (−4 − (−3)) / (−7 − 7) = (2 − (−5)) / (−4 − 3)"
    ],
    "Slope is rise over run: (y2 − y1) / (x2 − x1). P is (−7, 7), R is (−4, 3), and T is (2, −5). Slope of PR = (3 − 7) / (−4 − (−7)) = −4/3. Slope of RT = (−5 − 3) / (2 − (−4)) = −8/6 = −4/3. Choice A sets those two slopes equal. Choice C flips each fraction, so it is run/rise, not slope.",
    xyPlane({ w: 340, h: 300, label: "Similar right triangles PQR and RST. P(-7,7), Q(-7,3), R(-4,3), S(-4,-5), T(2,-5)", draw: (X, Y) => seg(X, Y, -7, 7, -7, 3, INK, 2) + seg(X, Y, -7, 3, -4, 3, INK, 2) + seg(X, Y, -7, 7, -4, 3, LINE, 2.6) + seg(X, Y, -4, 3, -4, -5, INK, 2) + seg(X, Y, -4, -5, 2, -5, INK, 2) + seg(X, Y, -4, 3, 2, -5, LINE, 2.6) + dots(X, Y, [[-7, 7], [-7, 3], [-4, 3], [-4, -5], [2, -5]], "#fff") + tag(X, Y, -7, 7, "P", -16, -6) + tag(X, Y, -7, 3, "Q", -18, 14) + tag(X, Y, -4, 3, "R", 6, -6) + tag(X, Y, -4, -5, "S", -16, 14) + tag(X, Y, 2, -5, "T", 6, 4) }));

  add(9, "Slope",
    "Which function is best represented by this graph?",
    "D. y = −½x + 3",
    ["A. y = ½x + 6", "B. y = −2x + 3", "C. y = 2x + 6", "D. y = −½x + 3"],
    "The line crosses the y-axis at 3, so b = 3. It also crosses the x-axis at 6. Slope = rise/run = (0 − 3) / (6 − 0) = −3/6 = −1/2. The line falls, so the slope is negative: y = −½x + 3. Choice B has the right intercept but a slope of −2, which would hit the x-axis at 1.5, not 6.",
    xyPlane({ w: 340, h: 300, xEvery: 3, yEvery: 3, label: "Line through (0, 3) and (6, 0)", draw: (X, Y) => fnLine(X, Y, -9, 9, -9, 9, x => -0.5 * x + 3) + dots(X, Y, [[0, 3], [6, 0]]) + tag(X, Y, 0, 3, "(0, 3)", 8, -4) + tag(X, Y, 6, 0, "(6, 0)", -28, 16) }));

  function scatter(pts, label, trend) {
    return xyPlane({ x0: 0, x1: 9, y0: 0, y1: 9, xEvery: 1, yEvery: 1, w: 250, h: 230, label, draw: (X, Y) => (trend ? fnLine(X, Y, 0, 9, 0, 9, trend, ALT) : "") + dots(X, Y, pts) });
  }
  add(10, "Scatterplots",
    "Which scatterplot suggests a linear relationship between x and y?",
    "C",
    ["A", "B", "C", "D"],
    "A linear relationship follows one straight line. Plot C’s points climb in a straight band. Plot A rises and then falls (a hill). Plot B falls and then rises (a valley). Plot D is a cloud with no direction. Only C suggests a straight-line relationship.",
    gridChoice([
      ["A", scatter([[1, 2], [2, 3], [3, 4], [4, 5], [5, 4.2], [6, 3.2], [7, 2.4], [8, 1.6]], "Points rise to a peak and then fall")],
      ["B", scatter([[1, 7], [2, 5], [3, 3], [4, 1.5], [5, 2.2], [6, 3], [7, 3.6], [8, 4.2], [9, 4.6]], "Points fall to a valley and then rise")],
      ["C", scatter([[1, 3.2], [2, 3.8], [3, 4.6], [4, 5], [5, 5.8], [6, 6.2], [7, 7], [8, 7.6], [9, 8.4]], "Points follow a straight rising line", x => 0.65 * x + 2.5)],
      ["D", scatter([[1, 2], [2, 8], [3, 3], [4, 6], [5, 1.5], [5, 8], [6, 4], [7, 8], [7, 3], [8, 5], [9, 2]], "Points with no pattern")]
    ]));

  add(11, "Scatterplots",
    "Julie made 25 international long-distance phone calls to London last month. The scatterplot below shows the length and cost of each phone call she made. Which conclusion is best supported by the scatterplot?",
    "D. There is no relationship between the length of a call and the cost of a call.",
    [
      "A. As the length of a call increases, the cost of the call increases.",
      "B. As the length of a call increases, the cost of the call remains the same.",
      "C. As the length of a call increases, the cost of the call decreases.",
      "D. There is no relationship between the length of a call and the cost of a call."
    ],
    "A relationship would make the dots climb, fall, or sit on a flat line. These dots are scattered: short calls and long calls are both sometimes cheap and sometimes expensive. There is no upward trend, no downward trend, and the cost is not constant. The plot supports no relationship.",
    plane({ x0: 0, x1: 30, y0: 0, y1: 5, xStep: 6, yStep: 1, xEvery: 6, yEvery: 1, title: "Cost of International Long-Distance Phone Calls", xlabel: "Length of Call (minutes)", ylabel: "Cost of Call (dollars)", w: 380, h: 280, label: "Scattered points with no trend", draw: (X, Y) => dots(X, Y, [[3, 0.4], [4, 4.8], [6, 2.2], [8, 1.2], [9, 3.6], [11, 4.7], [12, 0.6], [13, 3.1], [15, 1.7], [16, 4.6], [18, 1.6], [19, 4.2], [21, 0.8], [22, 2.3], [24, 4.7], [25, 1.1], [27, 2.2], [8, 4.9], [14, 2.6], [20, 3.4], [5, 1.5], [17, 0.5], [23, 3.8], [10, 2.8], [26, 4.1]]) }));

  add(12, "Statistics",
    "The table shows the number of contacts six people each have stored in their cell phone. What is the mean absolute deviation for this set of data?",
    "4",
    ["4", "71", "24", "6"],
    "First find the mean: (68 + 72 + 77 + 64 + 69 + 76) / 6 = 426 / 6 = 71. Then find how far each value is from 71: 3, 1, 6, 7, 2, and 5. Add those distances: 3 + 1 + 6 + 7 + 2 + 5 = 24. The mean absolute deviation is 24 / 6 = 4. The mean, 71, is only step 1.",
    table(["Person", "Number of Contacts"], [["Mary", "68"], ["Wes", "72"], ["Keith", "77"], ["Julie", "64"], ["Anthony", "69"], ["Lan", "76"]], "Cell Phone Contacts"));

  add(13, "Equations",
    "Anita has a collection of postage stamps from different countries. She has one book that contains 35 stamps. She has a second book that has 7 stamps on each page. The equation below can be used to find t, the total number of postage stamps Anita has if the second book has p pages. t = 35 + 7p. How many postage stamps does Anita have in all if the second book has 14 pages?",
    "133",
    ["133", "98", "49", "245"],
    "The second book has 14 pages with 7 stamps on each page: 7 × 14 = 98. Add the 35 stamps already in the first book: t = 35 + 98 = 133. Stopping at 98 leaves out the first book.",
    "");

  add(14, "Rates and Proportions",
    "The value of y varies directly with x. When y = 75, x = ½. What is the value of y when x is 2¼?",
    "337.5",
    ["337.5", "33750", "168.75", "150"],
    "Direct variation means y = kx. Use the pair you know: 75 = k × ½, so k = 75 × 2 = 150. Then y = 150x. 2¼ = 2.25, and 150 × 2.25 = 337.5. If you multiply 150 × 225 and forget to put the decimal back, you get 33,750, which is 100 times too big.",
    "");

  add(15, "Slope",
    "Triangle DEF and triangle GHI are similar right triangles. Based on this information, which statement is true?",
    "D. The slope of the hypotenuse of triangle DEF is equal to the slope of the hypotenuse of triangle GHI.",
    [
      "A. The relationship between the slope of the hypotenuse of triangle DEF and the slope of the hypotenuse of triangle GHI cannot be determined.",
      "B. The slope of the hypotenuse of triangle DEF is greater than the slope of the hypotenuse of triangle GHI.",
      "C. The slope of the hypotenuse of triangle DEF is less than the slope of the hypotenuse of triangle GHI.",
      "D. The slope of the hypotenuse of triangle DEF is equal to the slope of the hypotenuse of triangle GHI."
    ],
    "Both hypotenuses lie on the same straight line. Every piece of one straight line has the same rise/run, so the slopes are equal. Similar triangles match that picture: corresponding angles are equal, and these hypotenuses are on one line. A smaller triangle can have the same slope as a larger one.",
    xyPlane({ w: 340, h: 300, label: "Two similar right triangles whose hypotenuses lie on the same line", draw: (X, Y) => fnLine(X, Y, -8, 8, -8, 8, x => -x + 1, "#5a7194") + seg(X, Y, -6, 7, -6, 5, INK, 2) + seg(X, Y, -6, 5, -4, 5, INK, 2) + seg(X, Y, -6, 7, -4, 5, LINE, 2.6) + seg(X, Y, -1, 2, -1, -2, INK, 2) + seg(X, Y, -1, -2, 3, -2, INK, 2) + seg(X, Y, -1, 2, 3, -2, LINE, 2.6) + tag(X, Y, -6, 7, "D", -14, -4) + tag(X, Y, -6, 5, "E", -14, 12) + tag(X, Y, -4, 5, "F", 4, 12) + tag(X, Y, -1, 2, "G", -14, -4) + tag(X, Y, -1, -2, "H", -14, 14) + tag(X, Y, 3, -2, "I", 4, 12) }));

  function propGraph(fn, label) {
    return xyPlane({ label, draw: (X, Y) => fnLine(X, Y, -9, 9, -9, 9, fn) });
  }
  add(16, "Rates and Proportions",
    "Which graph shows a proportional relationship between x and y?",
    "A",
    ["A", "B", "C", "D"],
    "A proportional relationship has the form y = kx. Its graph is a straight line through the origin (0, 0). Graph A does that. Graph B crosses the y-axis at 2. Graph C crosses below the origin. Graph D is the horizontal line y = −2, which never passes through (0, 0).",
    gridChoice([
      ["A", propGraph(x => 2 * x, "Steep line through the origin")],
      ["B", propGraph(x => 0.5 * x + 2, "Rising line with y-intercept 2")],
      ["C", propGraph(x => -1.5 * x - 1, "Falling line with y-intercept -1")],
      ["D", propGraph(() => -2, "Horizontal line y = -2")]
    ]));

  add(17, "Venn diagrams",
    "At Travis Middle School, 61 eighth graders are members of the band, and 35 eighth graders are members of the math club. There are 24 eighth graders who are members of both groups. Which Venn diagram best represents this information?",
    "C",
    ["A", "B", "C", "D"],
    "The 24 students in both groups are already counted inside each total. Band only = 61 − 24 = 37. Math club only = 35 − 24 = 11. The overlap stays 24. Diagram C shows 37, 24, and 11. Diagram A writes the full totals in the outside regions, which counts the 24 students twice.",
    gridChoice([
      ["A", vennPair(61, 24, 35, "61 band only, 24 both, 35 math only")],
      ["B", vennPair(61, 24, 11, "61 band only, 24 both, 11 math only")],
      ["C", vennPair(37, 24, 11, "37 band only, 24 both, 11 math only")],
      ["D", vennPair(37, 24, 35, "37 band only, 24 both, 35 math only")]
    ]));

  add(18, "Scientific Notation",
    "Jamie used a microscope to measure the diameter of a hair. She found that the diameter of the hair was 0.000072 meter. How is this number written in scientific notation?",
    "7.2 × 10⁻⁵",
    ["7.2 × 10⁻⁵", "7.2 × 10⁻⁴", "7.2 × 10⁻⁶", "7.2 × 10⁵"],
    "Scientific notation uses a number from 1 up to 10, times a power of 10. Move the decimal in 0.000072 five places right to get 7.2. Because the original number is smaller than 1, the exponent is negative: 7.2 × 10⁻⁵. The exponent counts the moves; it does not sit on the 7.2.",
    "");

  add(19, "Rational Numbers",
    "Which list shows the numbers below in order from least to greatest? 5.78, −5.9, 58%, −23/4",
    "C. −5.9, −23/4, 58%, 5.78",
    [
      "A. −5.9, −23/4, 5.78, 58%",
      "B. −23/4, −5.9, 58%, 5.78",
      "C. −5.9, −23/4, 58%, 5.78",
      "D. 58%, −23/4, 5.78, −5.9"
    ],
    "Convert first. −23/4 = −5.75. 58% = 0.58. Now compare: −5.9 is farther left than −5.75, and both negatives are less than the positives. Then 0.58 < 5.78. Least to greatest: −5.9, −23/4, 58%, 5.78.",
    "");

  add(20, "Functions",
    "Which statement describes the mapping?",
    "C. The mapping represents y as a function of x, because each x-value corresponds to exactly one y-value.",
    [
      "A. The mapping represents y as a function of x, because each y-value corresponds to exactly one x-value.",
      "B. The mapping does not represent y as a function of x, because two of the x-values correspond to the same y-value.",
      "C. The mapping represents y as a function of x, because each x-value corresponds to exactly one y-value.",
      "D. The mapping does not represent y as a function of x, because there are more x-values than different corresponding y-values."
    ],
    "A function gives every input exactly one output. Here −1 goes only to 1, 0 goes only to 4, 2 goes only to 7, and 3 goes only to 7. Each x has one arrow. Two inputs are allowed to share the output 7. That still is a function.",
    mapping([[-1, 1], [0, 4], [2, 7], [3, 7]], false));

  add(21, "Rates and Proportions",
    "A baseball coach bought some bats and gloves for the school’s baseball team. The bats cost $20 to $35, and the gloves cost $30 to $60. Which of these does not represent a reasonable total purchase price for 15 bats and 12 gloves?",
    "A. $1,350",
    ["A. $1,350", "B. $890", "C. $1,200", "D. $705"],
    "Find the lowest and highest possible totals. Lowest: 15 × $20 + 12 × $30 = $300 + $360 = $660. Highest: 15 × $35 + 12 × $60 = $525 + $720 = $1,245. A reasonable total is from $660 to $1,245. $890, $1,200, and $705 are inside that range. $1,350 is above $1,245, so it is not reasonable.",
    "");

  add(22, "Linear Relationships",
    "Sal purchased some art supplies and card stock in order to make greeting cards. The graph below shows the relationship between the number of cards Sal makes and the total cost of the materials used to make the cards. Based on the graph, what will be the total cost of making 25 greeting cards?",
    "$15",
    ["$15", "$12.50", "$17.50", "$27.50"],
    "The line passes through (3, 4) and (7, 6). Slope = (6 − 4) / (7 − 3) = 2/4 = $0.50 per card. The starting cost is the y-intercept: from (3, 4), go back 3 cards, which subtracts 3 × 0.50 = $1.50, so b = 4 − 1.50 = $2.50. Cost = 0.50x + 2.50. For 25 cards: 0.50 × 25 + 2.50 = 12.50 + 2.50 = $15.",
    plane({ x0: 0, x1: 10, y0: 0, y1: 10, title: "Cost of Making Greeting Cards", xlabel: "Number of Cards Made", ylabel: "Total Cost (dollars)", label: "Line through (3, 4) and (7, 6)", draw: (X, Y) => fnLine(X, Y, 0, 10, 0, 10, x => 0.5 * x + 2.5) + dots(X, Y, [[3, 4], [7, 6]]) + tag(X, Y, 3, 4, "(3, 4)", 6, -8) + tag(X, Y, 7, 6, "(7, 6)", 6, -8) }));

  add(23, "Scatterplots",
    "Mrs. Collins made a scatterplot to show the relationship between the number of absences a student in her class has and the student’s final exam score. Based on this scatterplot, approximately what score should a student with 6 absences expect to receive on the final exam?",
    "78",
    ["78", "65", "90", "100"],
    "Follow the trend line, not a single dot. The line starts near 105 when absences are 0 and falls to about 55 at 11 absences. Six is a little past halfway. A drop of about 4.5 points per absence gives 105 − 6 × 4.5 ≈ 78. A score from about 76 to 78 matches the line. 77.5 is a good reading of that same line.",
    plane({ x0: 0, x1: 12, y0: 40, y1: 110, xEvery: 2, yEvery: 10, title: "Absences vs. Exam Scores", xlabel: "Number of Absences", ylabel: "Exam Score", w: 380, h: 300, label: "Downward trend; the line is near 78 at 6 absences", draw: (X, Y) => fnLine(X, Y, 0, 12, 40, 110, x => 105 - 4.55 * x, ALT) + dots(X, Y, [[1, 98], [1, 92], [2, 96], [2, 86], [3, 90], [3, 82], [4, 88], [5, 84], [5, 78], [6, 76], [7, 74], [8, 66], [8, 70], [9, 64], [10, 62], [11, 58]]) }));

  add(24, "Inequalities",
    "Which number line shows the solution to the inequality −6 < x < 4?",
    "B",
    ["A", "B", "C", "D"],
    "The inequality says x is greater than −6 and less than 4. Both signs are strict, so −6 and 4 are not included: use open circles. Shade between them, because x has to be in the middle. Closed circles would mean ≤ or ≥. Shading outside the circles is the opposite inequality.",
    stack([
      ["A", numberLine({ min: -8, max: 6, closes: [-6, 4], spans: [[-8, 6]], label: "Whole number line shaded, closed circles at -6 and 4" })],
      ["B", numberLine({ min: -8, max: 6, opens: [-6, 4], spans: [[-6, 4]], label: "Open circles at -6 and 4, shaded between" })],
      ["C", numberLine({ min: -8, max: 6, closes: [-6, 4], spans: [[-6, 4]], label: "Closed circles at -6 and 4, shaded between" })],
      ["D", numberLine({ min: -8, max: 6, opens: [-6, 4], spans: [[-8, -6], [4, 6]], label: "Open circles at -6 and 4, shaded outside" })]
    ]));

  add(25, "Scatterplots",
    "The scatterplot shows the average number of hours each of 13 people spends at work every week and the average number of hours each of them spends on recreational activities every week. Based on the scatterplot, what is the best prediction of the average number of hours a person spends at work every week if that person spends an average of 10 hours on recreational activities every week?",
    "60",
    ["60", "50", "40", "10"],
    "The dots trend downward: more work hours go with fewer recreation hours. A reasonable line passes near (10, 34) and (50, 15). That is a drop of about 19 recreation hours over 40 work hours, about 0.5 recreation hour per extra work hour. From 15 down to 10 is 5 more recreation hours below the last dots, which is about 10 extra work hours past 50. 50 + 10 = 60. The last plotted point is 50, but the question asks you to extend the trend to 10 recreation hours.",
    plane({ x0: 0, x1: 90, y0: 0, y1: 40, xStep: 10, yStep: 5, xEvery: 10, yEvery: 5, title: "Working and Relaxing", xlabel: "Work (hours)", ylabel: "Recreational Activities (hours)", w: 400, h: 300, label: "Downward trend from about (10, 34) to (50, 14)", draw: (X, Y) => dots(X, Y, [[10, 35], [10, 30], [15, 33], [20, 32], [20, 27], [25, 25], [30, 30], [30, 25], [35, 22], [40, 21], [40, 18], [45, 18], [50, 14]]) }));

  function cake(to, label) {
    return plane({ x0: 0, x1: 10, y0: 0, y1: 30, xEvery: 2, yEvery: 3, yStep: 3, title: "Cake Decorating", xlabel: "Time (hours)", ylabel: "Number of Cakes", w: 260, h: 240, label, draw: (X, Y) => seg(X, Y, 0, 0, to[0], to[1]) + dots(X, Y, [[0, 0], to]) });
  }
  add(26, "Slope",
    "Judy can decorate 3 cakes in 5 hours. Which graph has a slope that best represents the number of cakes per hour Judy can decorate?",
    "A",
    ["A", "B", "C", "D"],
    "Cakes per hour is the slope: rise/run = 3 cakes / 5 hours = 0.6. In 10 hours she decorates 6 cakes, so the line goes through (0, 0) and (10, 6). That is graph A. Graph B is much steeper (about 18 cakes in 10 hours). Graph C hits 30 cakes in 10 hours. Graph D hits 30 cakes in about 5 hours.",
    gridChoice([
      ["A", cake([10, 6], "Line through (10, 6), slope 3/5")],
      ["B", cake([10, 18], "Line through (10, 18)")],
      ["C", cake([10, 30], "Line through (10, 30)")],
      ["D", cake([5, 30], "Line through (5, 30)")]
    ]));

  add(27, "Equations",
    "What value of x makes this equation true? 0.6x − 5 = 0.1x + 7",
    "24",
    ["24", "12", "4", "2.4"],
    "Get the x terms on one side and the numbers on the other. Subtract 0.1x from both sides: 0.5x − 5 = 7. Add 5 to both sides: 0.5x = 12. Divide by 0.5 (or multiply by 2): x = 24. Check: 0.6 × 24 − 5 = 14.4 − 5 = 9.4, and 0.1 × 24 + 7 = 2.4 + 7 = 9.4.",
    "");

  add(28, "Scatterplots",
    "The scatterplot below shows movie theaters with different numbers of screens and their average weekly attendance. Based on the trend in the scatterplot, approximately how many people will be in attendance at a movie theater with 8 screens?",
    "120",
    ["120", "110", "90", "150"],
    "The trend line climbs about 15 people per extra screen and passes through the point at 8 screens, which sits on the 120 line. Extending the same line from about 90 people at 6 screens gives about 90 + 2 × 15 = 120. Reading one grid line lower gives 110, which is close but under the line.",
    plane({ x0: 0, x1: 9, y0: 0, y1: 130, xEvery: 1, yEvery: 20, yStep: 10, title: "Movie Attendance", xlabel: "Number of Screens", ylabel: "People in Attendance", w: 380, h: 300, label: "Upward trend through about (8, 120)", draw: (X, Y) => fnLine(X, Y, 0, 9, 0, 130, x => 15 * x + 2, ALT) + dots(X, Y, [[1, 15], [1, 25], [2, 48], [2, 62], [3, 60], [4, 52], [4, 66], [5, 78], [5, 88], [6, 90], [8, 120]]) }));

  add(29, "Slope",
    "The graph of a linear function is shown on the coordinate grid. What is the y-intercept of the graph of the linear function?",
    "(0, −5)",
    ["(0, −5)", "(−5, 0)", "(0, 5)", "(0, −7.5)"],
    "The line goes through (−4, 5) and (1, −7.5). Slope = (−7.5 − 5) / (1 − (−4)) = −12.5 / 5 = −2.5. From x = 1 back to x = 0 is one step left, so y changes by −2.5 × (−1) = +2.5. −7.5 + 2.5 = −5. The graph crosses the y-axis at (0, −5). The point (1, −7.5) is on the line, but it is not the intercept.",
    xyPlane({ w: 340, h: 320, label: "Line through (-4, 5) and (1, -7.5), crossing at (0, -5)", draw: (X, Y) => fnLine(X, Y, -9, 9, -9, 9, x => -2.5 * x - 5) + dots(X, Y, [[-4, 5], [1, -7.5], [0, -5]]) + tag(X, Y, -4, 5, "(−4, 5)", 6, -4) + tag(X, Y, 1, -7.5, "(1, −7.5)", 6, 4) + tag(X, Y, 0, -5, "(0, −5)", 8, -6) }));

  add(30, "Geometry",
    "The width of the rectangle below is represented by a certain positive number y. Its length is represented by y + 3. Which expression represents the area of the rectangle?",
    "B. y(y + 3)",
    ["A. y + (y + 3)", "B. y(y + 3)", "C. 2y + 2(y + 3)", "D. 2y + (y + 3)"],
    "Area of a rectangle is length times width. Width is y and length is y + 3, so the area is y(y + 3). Adding the sides, or doubling them, gives the perimeter. Choice C, 2y + 2(y + 3), is the perimeter, not the area.",
    `<svg viewBox="0 0 280 90" role="img" aria-label="Rectangle with width y and length y + 3"><rect x="70" y="28" width="140" height="40" fill="none" stroke="${LINE}" stroke-width="2"/><text x="140" y="22" text-anchor="middle" font-size="14" fill="#fff">y + 3</text><text x="58" y="52" text-anchor="end" font-size="14" fill="#fff">y</text></svg>`);

  add(31, "Expressions",
    "Simplify the expression below. (3x²y − 5xy + 12xy²) − (5xy² + 4xy)",
    "3x²y + 7xy² − 9xy",
    ["3x²y + 7xy² − 9xy", "3x²y + 17xy² − 9xy", "3x²y + 7xy² − xy", "3x²y − 7xy² − 9xy"],
    "Subtracting a group means subtract every term inside it. The expression becomes 3x²y − 5xy + 12xy² − 5xy² − 4xy. Combine like terms. xy²: 12 − 5 = 7, so 7xy². xy: −5 − 4 = −9, so −9xy. The 3x²y term has nothing to combine with. Result: 3x²y + 7xy² − 9xy. Adding the 12 and the 5 instead of subtracting makes 17xy².",
    "");

  add(32, "Scatterplots",
    "The scatterplot below shows the relationship between the daily high temperature and the number of snow cones sold at a concession stand on that day. Based on the scatterplot, approximately how many snow cones will be sold on a day when the high temperature is 82°F?",
    "51",
    ["51", "30", "82", "15"],
    "The trend line rises about 3 snow cones for each degree. It is near (70°F, 15 sold) and (85°F, 60 sold): (60 − 15) / (85 − 70) = 45/15 = 3. Using y − 15 = 3(x − 70) gives y = 3x − 195. At 82°F: 3 × 82 − 195 = 246 − 195 = 51. About 50 is the same reading.",
    plane({ x0: 70, x1: 100, y0: 0, y1: 100, xStep: 5, yStep: 10, xEvery: 5, yEvery: 10, title: "Snow-Cone Sales", xlabel: "High Temperature (°F)", ylabel: "Number Sold", w: 380, h: 300, axis: false, label: "Upward trend, about 51 cones at 82 degrees", draw: (X, Y) => fnLine(X, Y, 70, 100, 0, 100, x => 3 * x - 195, ALT) + dots(X, Y, [[72, 15], [75, 30], [78, 20], [80, 40], [83, 48], [85, 55], [88, 70], [90, 90], [92, 78], [95, 88], [98, 95]]) }));

  add(33, "Percentages",
    "Seth uses a school camera to take pictures for the yearbook and for the school paper. Last month he took 270 pictures for the yearbook and 180 pictures for the school paper with this camera. Which proportion can be used to determine p, the percentage of the total number of pictures he took that were for the yearbook?",
    "A. p/100 = 270/450",
    ["A. p/100 = 270/450", "B. p/100 = 180/450", "C. p/100 = 450/270", "D. p/100 = 270/180"],
    "A percentage compares a part to the whole, out of 100. The yearbook part is 270. The whole is 270 + 180 = 450. So p/100 = 270/450. Choice B would find the school-paper percentage. Choice C flips the fraction, and choice D compares the two parts to each other instead of to the total.",
    "");

  add(34, "Functions",
    "Which representation does not show y as a function of x?",
    "D",
    ["A", "B", "C", "D"],
    "A function gives each x-value only one y-value. The table, the straight non-vertical line, and the ordered pairs all do that. In the pairs, every x is different, so repeating y = −2 is allowed. In the mapping, x = 3 points to both 2 and 6, and x = 5 points to both 6 and 8. One input with two outputs is not a function.",
    gridChoice([
      ["A", table(["x", "1", "3", "5", "7"], [["y", "−6", "−18", "−30", "−42"]])],
      ["B", xyPlane({ label: "Rising straight line", draw: (X, Y) => fnLine(X, Y, -9, 9, -9, 9, x => x + 1) })],
      ["C", `<p class="muted">Ordered pairs</p><p>(2, −2), (3, −2), (7, −2), (11, −2)</p>`],
      ["D", mapping([[3, 2], [3, 6], [5, 6], [5, 8], [7, 8], [9, 10]], true)]
    ]));

  add(35, "Number Sets",
    "Which Venn diagram correctly describes the relationship between Set R and Set W? R = {real numbers} W = {whole numbers}",
    "B. because all whole numbers are real numbers",
    [
      "A. because all real numbers are whole numbers",
      "B. because all whole numbers are real numbers",
      "C. because some whole numbers are not real numbers",
      "D. because whole numbers and real numbers have no elements in common"
    ],
    "Whole numbers (0, 1, 2, 3, …) are real numbers, so the whole-number circle sits entirely inside the real-number circle. Some real numbers are not whole numbers, such as −3 and ½, so the real circle is bigger. The circles are not separate, and they do not overlap with part of the whole numbers outside the reals.",
    gridChoice([
      ["A", setVenn("RinW", "R inside W")],
      ["B", setVenn("WinR", "W inside R")],
      ["C", setVenn("overlap", "R and W overlap")],
      ["D", setVenn("apart", "R and W separate")]
    ]));

  add(36, "Equations",
    "Leonard had t tickets for the rides at a county fair. He kept 9 of the tickets and gave an equal number of the remaining tickets to 6 of his friends. There were no tickets left over. Which equation can be used to find f, the number of tickets Leonard gave to each of his friends?",
    "D. f = (t − 9) / 6",
    ["A. f = t/6 + 9", "B. f = (t + 9) / 6", "C. f = t/6 − 9", "D. f = (t − 9) / 6"],
    "Leonard keeps 9 tickets first, so the tickets to share are t − 9. Those are split equally among 6 friends, so divide by 6: f = (t − 9) / 6. Choice C divides all t tickets first and then subtracts 9, which takes 9 extra tickets away from each friend.",
    "");

  add(37, "Expressions",
    "Which mathematical expression is equivalent to the expression “nine less than six times the number t”?",
    "A. 6t − 9",
    ["A. 6t − 9", "B. 6 − 9t", "C. 9 − 6t", "D. 9t − 6"],
    "“Six times the number t” is 6t. “Nine less than” that amount means start with 6t and subtract 9: 6t − 9. It does not mean 9 − 6t. “Less than” tells you which quantity you start with.",
    "");

  add(38, "Linear Relationships",
    "The two lines graphed on the coordinate grid each represent an equation. Which ordered pair represents a solution to both equations?",
    "B. (−2, 1)",
    ["A. (−4, 0)", "B. (−2, 1)", "C. (0, −4)", "D. (1, −2)"],
    "The rising line goes through (−8, −2) and (0, 2). Its slope is 4/8 = 1/2, so y = ½x + 2. The falling line goes through (−4, 6) and (0, −4). Its slope is (−4 − 6) / 4 = −10/4 = −5/2, so y = −(5/2)x − 4. Set them equal: ½x + 2 = −(5/2)x − 4. Then 3x = −6, so x = −2. y = ½(−2) + 2 = 1. The solution is (−2, 1). It is the crossing point, not a labeled intercept.",
    xyPlane({ w: 340, h: 320, label: "Lines cross at (-2, 1). Rising line through (-8,-2) and (0,2). Falling line through (-4,6) and (0,-4).", draw: (X, Y) => fnLine(X, Y, -9, 9, -9, 9, x => 0.5 * x + 2, LINE) + fnLine(X, Y, -9, 9, -9, 9, x => -2.5 * x - 4, ALT) + dots(X, Y, [[-8, -2], [0, 2], [-4, 6], [0, -4], [-2, 1]]) + tag(X, Y, -8, -2, "(−8, −2)", 8, 16) + tag(X, Y, 0, 2, "(0, 2)", 10, -12) + tag(X, Y, -4, 6, "(−4, 6)", -78, 4) + tag(X, Y, 0, -4, "(0, −4)", 10, 16) + tag(X, Y, -2, 1, "(−2, 1)", -62, -12) }));

  add(39, "Rates and Proportions",
    "To make 6 glasses of lemonade, Karla uses ½ cup of sugar, ½ cup of lemon juice, and 5½ cups of water. If Karla wants to make 10 glasses of lemonade, which proportion can she use to determine how many cups of water, w, she will need?",
    "D. 6/5.5 = 10/w",
    ["A. 6.5/6 = 10/w", "B. 6/6.5 = 10/w", "C. 10/5.5 = 6/w", "D. 6/5.5 = 10/w"],
    "The question asks for water, not for all the ingredients. Six glasses use 5½ = 5.5 cups of water. Keep glasses over cups of water: 6/5.5 = 10/w. Sugar plus lemon juice plus water is 6.5 cups, but that is not w. Solving gives w = 5.5 × 10 / 6 ≈ 9.17 cups of water.",
    "");

  add(40, "Rates and Proportions",
    "Which situation represents a proportional relationship?",
    "D. The cost of purchasing apples for $1.75 per pound plus a shipping fee of $0.16 per pound",
    [
      "A. The cost of purchasing a basket of oranges for $1.30 per pound plus $5.00 for the basket",
      "B. The cost of purchasing peaches for $7.00 per box of peaches with a delivery charge of $3.00",
      "C. The cost of purchasing grapefruit for $1.80 per pound with a coupon for $1.00 off the total cost",
      "D. The cost of purchasing apples for $1.75 per pound plus a shipping fee of $0.16 per pound"
    ],
    "A proportional relationship is y = kx, with no flat fee added or subtracted. Apples cost $1.75 per pound and shipping is also per pound, $0.16. Total cost = (1.75 + 0.16) × pounds = 1.91p, which is proportional to the pounds. The other choices add or subtract a fixed amount, so the cost is not a constant times the amount bought.",
    "");

  add(41, "Geometry",
    "How does the perimeter of a rectangle change when each side is increased by 2 units?",
    "The perimeter increases by 8 units.",
    ["The perimeter increases by 8 units.", "The perimeter increases by 4 units.", "The perimeter increases by 2 units.", "The perimeter increases by 16 units."],
    "A rectangle has 4 sides. Each side grows by 2, so the perimeter grows by 4 × 2 = 8. You can also write the new perimeter as 2(L + 2) + 2(W + 2) = old perimeter + 8. Adding 2 only twice gives 4, which counts only two sides.",
    `<svg viewBox="0 0 260 110" role="img" aria-label="Rectangle with each side increased by 2"><rect x="50" y="30" width="140" height="60" fill="none" stroke="${INK}" stroke-width="2"/><text x="20" y="64" fill="${DOT}" font-size="14">+2</text><text x="200" y="64" fill="${DOT}" font-size="14">+2</text><text x="105" y="22" fill="${DOT}" font-size="14">+2</text><text x="105" y="106" fill="${DOT}" font-size="14">+2</text></svg>`);

  add(42, "Linear Relationships",
    "Which equation can be used to describe the relationship between x and y shown in the graph below?",
    "C. y = 3x − 6",
    ["A. y = 3x + 2", "B. y = −3x − 6", "C. y = 3x − 6", "D. y = −3x + 2"],
    "The line crosses the y-axis at −6, so b = −6. It crosses the x-axis at 2. Slope = (0 − (−6)) / (2 − 0) = 6/2 = 3. The line rises, so the slope is positive: y = 3x − 6. Check x = 2: 3 × 2 − 6 = 0. Writing +6 would put the intercept above the x-axis.",
    xyPlane({ w: 340, h: 300, label: "Rising line through (0, -6) and (2, 0)", draw: (X, Y) => fnLine(X, Y, -9, 9, -9, 9, x => 3 * x - 6) + dots(X, Y, [[0, -6], [2, 0]]) + tag(X, Y, 0, -6, "(0, −6)", 8, 4) + tag(X, Y, 2, 0, "(2, 0)", 6, -8) }));

  add(43, "Slope",
    "What are the slope and the y-intercept of the graph of the linear function shown on the grid?",
    "Slope −1/4 and y-intercept −1.5",
    ["Slope −1/4 and y-intercept −1.5", "Slope 1/4 and y-intercept −1.5", "Slope −4 and y-intercept −1.5", "Slope −1/4 and y-intercept −6"],
    "The line passes through (−6, 0) and (2, −2). Slope = (−2 − 0) / (2 − (−6)) = −2/8 = −1/4. The line falls, so the slope is negative. From x = −6 to x = 0 is 6 steps right. The y-change is 6 × (−1/4) = −1.5. Starting from y = 0, the intercept is (0, −1.5). (−6, 0) is the x-intercept, not the y-intercept.",
    xyPlane({ w: 340, h: 320, label: "Line through (-6, 0) and (2, -2), y-intercept (0, -1.5)", draw: (X, Y) => fnLine(X, Y, -9, 9, -9, 9, x => -0.25 * x - 1.5) + dots(X, Y, [[-6, 0], [2, -2], [0, -1.5]]) + tag(X, Y, -6, 0, "(−6, 0)", 6, -8) + tag(X, Y, 2, -2, "(2, −2)", 6, 14) + tag(X, Y, 0, -1.5, "(0, −1.5)", 8, -8) }));

  add(44, "Linear Relationships",
    "Mr. Leonard is renting a car for one day. The table below shows the total amount he will be charged for the car based on the number of miles he drives. Which equation best represents c, the number of dollars Mr. Leonard should be charged for driving m miles?",
    "A. c = 0.10m + 30",
    ["A. c = 0.10m + 30", "B. c = 30m + 0.10", "C. c = 0.50m + 30", "D. c = 30m + 0.50"],
    "From 5 miles to 10 miles, the charge goes from $30.50 to $31.00. That is $0.50 for 5 miles, or $0.10 per mile. The flat fee is the cost at 0 miles: $30.50 − 0.10 × 5 = $30. So c = 0.10m + 30. Check 20 miles: 0.10 × 20 + 30 = $32.00, which matches the table.",
    table(["Number of Miles, m", "Total Amount Charged, c"], [["5", "$30.50"], ["10", "$31.00"], ["15", "$31.50"], ["20", "$32.00"]], "Car Rental"));

  add(45, "Inequalities",
    "Renting video games from Store S costs $2.50 per game plus a monthly fee of $5.00. Renting video games from Store T costs $5.00 per game with no monthly fee. The monthly cost to rent video games depends on the number of video games, v, rented. Which inequality represents the situation when the monthly cost at Store S is less than the monthly cost at Store T?",
    "A. 2.5v + 5 < 5v",
    ["A. 2.5v + 5 < 5v", "B. 2.5v + 5 > 5v", "C. 7.5v < 5v", "D. 7.5v > 5v"],
    "Store S costs 2.50 per game plus $5, which is 2.5v + 5. Store T costs 5v. “Less than” is the symbol <. Put Store S on the left: 2.5v + 5 < 5v. Adding the 2.5 and the 5 into 7.5v treats the monthly fee as if it were also charged per game.",
    "");

  add(46, "Statistics",
    "The number of students in each of 2 exercise classes was the same. The box and whisker plots below represent the average amount of time the students in each class spent exercising daily outside class. Based on the information in the box and whisker plots, which statement about the time spent exercising outside class appears to be true?",
    "C. The interquartile range for the first class was less than the interquartile range for the second class.",
    [
      "A. The median amount of time the first class spent exercising was greater than the median amount of time the second class spent exercising.",
      "B. The range for the second class was less than the range for the first class.",
      "C. The interquartile range for the first class was less than the interquartile range for the second class.",
      "D. The minimum amount of time the second class spent exercising was greater than the minimum amount of time the first class spent exercising."
    ],
    "Read each plot as minimum, Q1, median, Q3, maximum. First class: 30, 45, 60, 75, 90. Second class: 30, 45, 75, 90, 105. Interquartile range is Q3 − Q1. First: 75 − 45 = 30. Second: 90 − 45 = 45. 30 < 45, so C is true. The first median (60) is less than the second (75). The second range (75) is greater than the first (60). Both minimums are 30.",
    boxplots([
      { name: "First class", min: 30, q1: 45, med: 60, q3: 75, max: 90 },
      { name: "Second class", min: 30, q1: 45, med: 75, q3: 90, max: 105 }
    ], 15, 120, 15, "Time Spent Exercising (minutes)"));

  add(47, "Rates and Proportions",
    "Gabriel can type 90 words in 65 seconds. Which equation can be used to find w, the number of words Gabriel can type at this rate in 125 seconds?",
    "A. w = (90/65)(125)",
    ["A. w = (90/65)(125)", "B. w = (65/90)(125)", "C. w = 90(65)/125", "D. w = 125/(90(65))"],
    "Words per second is 90/65. Multiply that rate by 125 seconds: w = (90/65) × 125. The seconds cancel and w is a number of words. Choice B uses seconds per word, which would not give words. You can also write the proportion 90/65 = w/125 and solve for w.",
    "");

  function trip(points, label) {
    return plane({ x0: 0, x1: 150, y0: 0, y1: 10, xStep: 30, yStep: 1, xEvery: 30, yEvery: 1, w: 260, h: 230, label, draw: (X, Y) => {
      let s = "";
      for (let i = 0; i < points.length - 1; i++) s += seg(X, Y, points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
      return s + dots(X, Y, points);
    } });
  }
  add(48, "Rates and Proportions",
    "On a field trip, there are 3 adults for every 45 students. Which graph models a relationship with the same unit rate?",
    "C",
    ["A", "B", "C", "D"],
    "The unit rate is 3 adults / 45 students = 1/15 adult per student. The graph should go through the origin and through (45, 3), (90, 6), and (150, 10). Graph C hits (150, 10) and climbs 2 adults every 30 students, which is 1/15. Graph A is much flatter. Graph B climbs 3 adults every 30 students (1/10). Graph D stays near 1 adult no matter how many students there are.",
    gridChoice([
      ["A", trip([[0, 0], [30, 0.4], [60, 0.8], [90, 1.2], [120, 1.6], [150, 2]], "Shallow line ending near (150, 2)")],
      ["B", trip([[0, 0], [30, 3], [60, 6], [90, 9]], "Steep line through (30, 3) and (60, 6)")],
      ["C", trip([[0, 0], [30, 2], [60, 4], [90, 6], [120, 8], [150, 10]], "Line through (150, 10), slope 1/15")],
      ["D", trip([[0, 1], [30, 1], [60, 1], [90, 1], [120, 1], [150, 1]], "Horizontal line at 1 adult")]
    ]));

  add(49, "Functions",
    "Which set of ordered pairs represents y as a function of x?",
    "A. {(2, −1), (4, −2), (6, −3), (8, −4)}",
    [
      "A. {(2, −1), (4, −2), (6, −3), (8, −4)}",
      "B. {(0, 0), (1, 1), (1, 0), (2, 1)}",
      "C. {(3, 3), (3, 4), (4, 3), (4, 4)}",
      "D. {(1, −5), (1, 5), (2, −10), (2, −15)}"
    ],
    "Look only at the x-values. In set A, the inputs 2, 4, 6, and 8 are all different, so each x has one y. That is a function. Set B uses x = 1 twice, with y = 1 and y = 0. Set C repeats both 3 and 4. Set D repeats 1 and repeats 2. A repeated x with a different y is not a function.",
    "");

  add(50, "Statistics",
    "Five students take a test. The list below shows their scores. 82, 94, 85, 90, 86. What is the mean absolute deviation of the students’ scores?",
    "3.68",
    ["3.68", "87.4", "18.4", "12"],
    "Step 1 is the mean, not the final answer: (82 + 94 + 85 + 90 + 86) / 5 = 437 / 5 = 87.4. Step 2 is the distance of each score from 87.4: 5.4, 6.6, 2.4, 2.6, and 1.4. Step 3 averages those distances: (5.4 + 6.6 + 2.4 + 2.6 + 1.4) / 5 = 18.4 / 5 = 3.68. The mean absolute deviation is 3.68.",
    "");

  const root = typeof window !== "undefined" ? window : globalThis;
  root.STUDY_EXAM_BANK = {
    id: "math-exam",
    title: "Math • Semester Exam Review",
    revision: 1,
    archived: false,
    questions: Q
  };
})();
