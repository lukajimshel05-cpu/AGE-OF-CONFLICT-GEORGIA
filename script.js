var COLS = 110, ROWS = 0, CELL = 9;
var MAP_URLS = [
  "https://code.highcharts.com/mapdata/countries/ge/ge-all.geo.json",
  "https://cdn.jsdelivr.net/npm/@highcharts/map-collection/countries/ge/ge-all.geo.json"
];

var SHORT = {
  "Samegrelo-Zemo Svaneti": "Samegrelo",
  "Racha-Lechkhumi-Kvemo Svaneti": "Racha",
  "Ajaria": "Adjara"
};

var COLORS = {
  "Abkhazia": "#d9454f",
  "Ajaria": "#f08fc0",
  "Guria": "#c8c23a",
  "Samegrelo-Zemo Svaneti": "#e08a3c",
  "Imereti": "#4a90e2",
  "Kakheti": "#d4a53a",
  "Mtskheta-Mtianeti": "#7a8fa6",
  "Racha-Lechkhumi-Kvemo Svaneti": "#3fb3a6",
  "Tbilisi": "#ff7a59",
  "Kvemo Kartli": "#a35bb8",
  "Samtskhe-Javakheti": "#59b96b",
  "Shida Kartli": "#b5733f"
};

var PALETTE = [
  "#d9454f", "#4a90e2", "#59b96b", "#d4a53a",
  "#a35bb8", "#3fb3a6", "#e08a3c", "#7a8fa6",
  "#c8c23a", "#f08fc0", "#ff7a59", "#b5733f"
];

var KX = Math.cos(42.3 * Math.PI / 180);

/* ---------- REGIONAL GDP ---------- */

// Regional GDP in billions of GEL.
var GDP_2024 = {
  "Tbilisi": 42.98,
  "Ajaria": 7.52,
  "Adjara": 7.52,
  "Guria": 1.36,
  "Samegrelo-Zemo Svaneti": 4.44,
  "Imereti": 6.27,
  "Kakheti": 4.04,
  "Mtskheta-Mtianeti": 2.22,
  "Racha-Lechkhumi-Kvemo Svaneti": 0.48,
  "Samtskhe-Javakheti": 2.49,
  "Kvemo Kartli": 5.78,
  "Shida Kartli": 3.41
};

var cellGDP = [];

/* ---------- GAME DIFFICULTY ---------- */

// 0.5 = HARD, 1.0 = NORMAL, 2.0 = EASY
var GAME_DIFFICULTY = 1.0;

var cv = document.getElementById("map");
var ctx = cv.getContext("2d");
var base = document.createElement("canvas");
var bctx = base.getContext("2d");
var dirty = true;

/* ---------- ZOOM / PAN ---------- */

var mapZoom = 1;
var mapOffsetX = 0;
var mapOffsetY = 0;
var MIN_ZOOM = 1;
var MAX_ZOOM = 8;

var draggingMap = false;
var dragMoved = false;
var dragStartX = 0;
var dragStartY = 0;
var dragOffsetX = 0;
var dragOffsetY = 0;
var suppressClick = false;

/* ---------- AUTOMATIC TURNS ---------- */

var autoTurnTimer = null;
var AUTO_TURN_SPEED = 500;

function stopAutoTurns() {
  if (autoTurnTimer !== null) {
    clearInterval(autoTurnTimer);
    autoTurnTimer = null;
  }
}

function startAutoTurns() {
  stopAutoTurns();

  autoTurnTimer = setInterval(function () {
    if (over || phase !== "play") {
      stopAutoTurns();
      return;
    }

    endTurn();
  }, AUTO_TURN_SPEED);
}

function resetZoom() {
  mapZoom = 1;
  mapOffsetX = 0;
  mapOffsetY = 0;
  markDirty();
  render();
}

function zoomAt(x, y, amount) {
  var oldZoom = mapZoom;
  var newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, oldZoom * amount));

  if (newZoom === oldZoom) return;

  var worldX = (x - mapOffsetX) / oldZoom;
  var worldY = (y - mapOffsetY) / oldZoom;

  mapZoom = newZoom;
  mapOffsetX = x - worldX * newZoom;
  mapOffsetY = y - worldY * newZoom;

  if (mapZoom <= MIN_ZOOM) {
    mapZoom = MIN_ZOOM;
    mapOffsetX = 0;
    mapOffsetY = 0;
  }

  render();
}

function canvasPoint(e) {
  var rect = cv.getBoundingClientRect();

  return {
    x: (e.clientX - rect.left) * cv.width / rect.width,
    y: (e.clientY - rect.top) * cv.height / rect.height
  };
}

cv.addEventListener("wheel", function (e) {
  e.preventDefault();

  // Normal mouse wheel zooms the map.
  var p = canvasPoint(e);
  var amount = e.deltaY < 0 ? 1.15 : 1 / 1.15;

  zoomAt(p.x, p.y, amount);
}, { passive: false });

cv.addEventListener("pointerdown", function (e) {
  if (e.button !== 0) return;

  draggingMap = true;
  dragMoved = false;
  suppressClick = false;

  var p = canvasPoint(e);
  dragStartX = p.x;
  dragStartY = p.y;
  dragOffsetX = mapOffsetX;
  dragOffsetY = mapOffsetY;

  cv.setPointerCapture(e.pointerId);
});

cv.addEventListener("pointerup", function () {
  if (draggingMap && dragMoved) {
    suppressClick = true;
  }

  draggingMap = false;
});

cv.addEventListener("pointercancel", function () {
  draggingMap = false;
});

var geoData = null;
var land = [], owner = [], isCap = [], countries = [];
var phase = "pick", me = -1, turn = 1, moves = 0, over = false;
var hover = -1, logLines = [];

var attacks = [];
var flashes = [];
var animOn = false, lastTick = 0;

function el(id) {
  return document.getElementById(id);
}

function setMsg(t) {
  el("msg").textContent = t;
}

function markDirty() {
  dirty = true;
}

function fmt(n) {
  return Math.floor(n).toLocaleString("en-US");
}

function formatGDP(country) {
  if (!country.gdpKnown) return "N/A";
  return country.gdp.toFixed(2) + "B ₾";
}

/* ---------- MAP LOADING ---------- */

function loadMap(i) {
  if (i >= MAP_URLS.length) {
    setMsg("⚠ Could not load the map of Georgia. Check your internet connection and reload the page.");
    return;
  }

  fetch(MAP_URLS[i])
    .then(function (r) {
      if (!r.ok) throw new Error("bad response");
      return r.json();
    })
    .then(function (d) {
      geoData = d;
      resetGame();
    })
    .catch(function () {
      loadMap(i + 1);
    });
}

/* ---------- MAP BUILDING ---------- */

function inRings(x, y, rings) {
  var inside = false;

  for (var a = 0; a < rings.length; a++) {
    var ring = rings[a];

    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1];
      var xj = ring[j][0], yj = ring[j][1];

      if (
        ((yi > y) !== (yj > y)) &&
        (x < (xj - xi) * (y - yi) / (yj - yi) + xi)
      ) {
        inside = !inside;
      }
    }
  }

  return inside;
}

function ringsOf(geom) {
  var out = [];

  if (!geom) return out;

  if (geom.type === "Polygon") {
    geom.coordinates.forEach(function (r) {
      out.push(r);
    });
  } else if (geom.type === "MultiPolygon") {
    geom.coordinates.forEach(function (p) {
      p.forEach(function (r) {
        out.push(r);
      });
    });
  }

  return out;
}

function buildMap() {
  var rawMinX = 1e18, rawMaxX = -1e18;
  var rawMinY = 1e18, rawMaxY = -1e18;

  geoData.features.forEach(function (f) {
    ringsOf(f.geometry).forEach(function (ring) {
      ring.forEach(function (p) {
        if (p[0] < rawMinX) rawMinX = p[0];
        if (p[0] > rawMaxX) rawMaxX = p[0];
        if (p[1] < rawMinY) rawMinY = p[1];
        if (p[1] > rawMaxY) rawMaxY = p[1];
      });
    });
  });

  var LL = (
    rawMinX >= -180 &&
    rawMaxX <= 180 &&
    rawMinY >= -90 &&
    rawMaxY <= 90 &&
    (rawMaxX - rawMinX) < 30
  );

  var feats = [];

  geoData.features.forEach(function (f) {
    var rings = ringsOf(f.geometry);
    if (!rings.length) return;

    var pr = rings.map(function (ring) {
      return ring.map(function (p) {
        return [LL ? p[0] * KX : p[0], p[1]];
      });
    });

    var bx0 = 1e18, bx1 = -1e18;
    var by0 = 1e18, by1 = -1e18;

    pr.forEach(function (ring) {
      ring.forEach(function (p) {
        if (p[0] < bx0) bx0 = p[0];
        if (p[0] > bx1) bx1 = p[0];
        if (p[1] < by0) by0 = p[1];
        if (p[1] > by1) by1 = p[1];
      });
    });

    feats.push({
      k: feats.length,
      name: (f.properties && f.properties.name) || ("Region " + (feats.length + 1)),
      rings: pr,
      x0: bx0,
      x1: bx1,
      y0: by0,
      y1: by1
    });
  });

  var gMinX = 1e18, gMaxX = -1e18;
  var gMinY = 1e18, gMaxY = -1e18;

  feats.forEach(function (f) {
    if (f.x0 < gMinX) gMinX = f.x0;
    if (f.x1 > gMaxX) gMaxX = f.x1;
    if (f.y0 < gMinY) gMinY = f.y0;
    if (f.y1 > gMaxY) gMaxY = f.y1;
  });

  var dx = (gMaxX - gMinX) / COLS;

  ROWS = Math.max(1, Math.round((gMaxY - gMinY) / dx));

  var dy = (gMaxY - gMinY) / ROWS;

  cv.width = COLS * CELL;
  cv.height = ROWS * CELL;

  base.width = cv.width;
  base.height = cv.height;

  land = [];
  owner = [];
  isCap = [];

  for (var r = 0; r < ROWS; r++) {
    for (var c = 0; c < COLS; c++) {
      var i = r * COLS + c;
      var x = gMinX + (c + 0.5) * dx;
      var y = gMaxY - (r + 0.5) * dy;

      land[i] = false;
      owner[i] = -1;
      isCap[i] = false;

      for (var k = 0; k < feats.length; k++) {
        var f = feats[k];

        if (
          x < f.x0 || x > f.x1 ||
          y < f.y0 || y > f.y1
        ) continue;

        if (inRings(x, y, f.rings)) {
          land[i] = true;
          owner[i] = k;
          break;
        }
      }
    }
  }

  // Create countries and assign GDP.
  countries = feats.map(function (f, k) {
    var hasGDP = typeof GDP_2024[f.name] === "number";

    return {
      name: SHORT[f.name] || f.name,
      color: COLORS[f.name] || PALETTE[k % PALETTE.length],
      cap: -1,
      cells: 0,
      army: 0,
      gold: 40,
      alive: true,
      gdp: hasGDP ? GDP_2024[f.name] : 0,
      gdpKnown: hasGDP,
      aggr: 0.55 + Math.random() * 0.45
    };
  });

  var sx = [], sy = [];

  for (var j = 0; j < land.length; j++) {
    if (!land[j]) continue;

    var o = owner[j];

    countries[o].cells++;

    sx[o] = (sx[o] || 0) + (j % COLS);
    sy[o] = (sy[o] || 0) + Math.floor(j / COLS);
  }

  countries.forEach(function (ct, k) {
    if (ct.cells === 0) {
      ct.alive = false;
      return;
    }

    var cx = sx[k] / ct.cells;
    var cy = sy[k] / ct.cells;

    var best = -1;
    var bd = 1e18;

    for (var m = 0; m < land.length; m++) {
      if (!land[m] || owner[m] !== k) continue;

      var ddx = (m % COLS) - cx;
      var ddy = Math.floor(m / COLS) - cy;
      var d = ddx * ddx + ddy * ddy;

      if (d < bd) {
        bd = d;
        best = m;
      }
    }

    ct.cap = best;

    if (best >= 0) isCap[best] = true;

    ct.army = Math.round(80 + ct.cells * 0.4);
  });

  // Give every map cell its share of the original region GDP.
  cellGDP = [];

  for (var q = 0; q < land.length; q++) {
    if (!land[q]) continue;

    var originalCountry = countries[owner[q]];

    cellGDP[q] = originalCountry.gdpKnown && originalCountry.cells > 0
      ? originalCountry.gdp / originalCountry.cells
      : 0;
  }

  attacks = [];
  flashes = [];

  resetZoom();
  markDirty();
}

/* ---------- HELPER FUNCTIONS ---------- */

function nbrs(i) {
  var r = Math.floor(i / COLS);
  var c = i % COLS;
  var out = [];

  if (r > 0) out.push(i - COLS);
  if (r < ROWS - 1) out.push(i + COLS);
  if (c > 0) out.push(i - 1);
  if (c < COLS - 1) out.push(i + 1);

  return out;
}

function hasNeighbor(i, k) {
  var n = nbrs(i);

  for (var x = 0; x < n.length; x++) {
    if (land[n[x]] && owner[n[x]] === k) return true;
  }

  return false;
}

function adjacentCountriesTo(k) {
    var result = {};

  for (var i = 0; i < land.length; i++) {
    if (!land[i] || owner[i] !== k) continue;

    var n = nbrs(i);

    for (var j = 0; j < n.length; j++) {
      var ni = n[j];

      if (land[ni] && owner[ni] !== k) {
        result[owner[ni]] = true;
      }
    }
  }

  return result;
}

function defStr(t) {
  var D = countries[owner[t]];
  var s = D.army / Math.max(1, D.cells) * 1.6 + 4;

  if (isCap[t]) s *= 2.5;

  return s;
}

function movesFor(k) {
  return 4 + Math.floor(countries[k].cells / 15);
}

function addLog(text) {
  logLines.unshift(text);

  if (logLines.length > 40) {
    logLines.pop();
  }
}

/* ---------- CONQUEST ---------- */

function conquer(a, t, ds) {
  var A = countries[a];
  var D = countries[owner[t]];

  var res = { cap: false, elim: false };

  D.army = Math.max(0, D.army - Math.round(ds * 0.5));

  // Transfer captured cell GDP to the new owner.
  var transferredGDP = cellGDP[t] || 0;

  if (transferredGDP > 0) {
    D.gdp = Math.max(0, D.gdp - transferredGDP);
    A.gdp += transferredGDP;
    A.gdpKnown = true;
  }

  owner[t] = a;

  A.cells++;
  D.cells--;

  flashes.push({
    i: t,
    t: performance.now()
  });

  markDirty();

  if (isCap[t]) {
    res.cap = true;

    D.army = Math.floor(D.army * 0.7);
    A.gold += 30;

    addLog("🏰 " + A.name + " captured the capital of " + D.name);
  }

  if (D.cells <= 0) {
    D.alive = false;
    D.army = 0;
    D.gold = 0;
    D.gdp = 0;

    res.elim = true;

    addLog("☠ " + D.name + " was eliminated by " + A.name);
  }

  return res;
}

/* ---------- PLAYER ATTACK ---------- */

function computeFront(a) {
  var list = [];

  for (var i = 0; i < land.length; i++) {
    if (!land[i] || owner[i] !== a.def) continue;
    if (!hasNeighbor(i, a.att)) continue;

    var r = Math.floor(i / COLS);
    var c = i % COLS;

    var dr = r - a.fr;
    var dc = c - a.fc;

    list.push({
      i: i,
      d: Math.sqrt(dr * dr + dc * dc) + Math.random() * 2.5
    });
  }

  list.sort(function (x, y) {
    return x.d - y.d;
  });

  return list;
}

function updateVisuals(a, front) {
  a.front = front.slice(0, 90);

  var n = Math.min(25, a.front.length);

  if (!n) return;

  var tx = 0, ty = 0;
  var bx = 0, by = 0, bn = 0;

  for (var k = 0; k < n; k++) {
    var i = a.front[k].i;

    tx += (i % COLS) + 0.5;
    ty += Math.floor(i / COLS) + 0.5;

    var nb = nbrs(i);

    for (var m = 0; m < nb.length; m++) {
      if (land[nb[m]] && owner[nb[m]] === a.att) {
        bx += (nb[m] % COLS) + 0.5;
        by += Math.floor(nb[m] / COLS) + 0.5;
        bn++;
      }
    }
  }

  a.tipX = tx / n;
  a.tipY = ty / n;

  if (bn) {
    a.baseX = bx / bn;
    a.baseY = by / bn;
  } else {
    a.baseX = a.tipX - 1;
    a.baseY = a.tipY;
  }
}

function dropAttack(a) {
  var idx = attacks.indexOf(a);

  if (idx >= 0) {
    attacks.splice(idx, 1);
  }
}

function endAttack(a) {
  var A = countries[a.att];

  A.army += Math.floor(a.pool);

  dropAttack(a);

  if (a.gained > 0) {
    addLog(
      "⚔ " +
      (a.att === me ? "You" : A.name) +
      " took " + a.gained +
      " cells from " + countries[a.def].name
    );
  }

  if (a.att === me) {
    setMsg(
      "Attack finished: captured " + a.gained +
      " cells of " + countries[a.def].name +
      ". " + Math.floor(a.pool) + " troops returned."
    );
  }

  checkEnd();
  updateUI();
  markDirty();
}

function stepAttack(a, burst) {
  var A = countries[a.att];

  if (!A.alive || over) {
    dropAttack(a);
    return;
  }

  var front = computeFront(a);

  if (!front.length) {
    updateVisuals(a, front);
    endAttack(a);
    return;
  }

  var per = burst || Math.min(6, 1 + Math.floor(a.total / 80));
  var n = 0;

  for (var s = 0; s < front.length && n < per; s++) {
    var t = front[s].i;

    if (owner[t] !== a.def) continue;

    var ds = defStr(t);
    var cost = Math.max(1, ds * 0.8);

    if (a.pool < cost) {
      updateVisuals(a, front.filter(function (f) {
        return owner[f.i] === a.def;
      }));

      endAttack(a);
      return;
    }

    a.pool -= cost;

    var res = conquer(a.att, t, ds);

    a.gained++;
    n++;

    if (res.cap && a.att === me) {
      setMsg(
        "🏰 You captured the capital of " +
        countries[a.def].name + "!"
      );
    }

    if (res.elim) break;
  }

  updateVisuals(a, front.filter(function (f) {
    return owner[f.i] === a.def;
  }));
}

function finishAttacksNow() {
  var guard = 0;

  while (attacks.length && guard++ < 3000) {
    for (var i = attacks.length - 1; i >= 0; i--) {
      if (attacks[i]) {
        stepAttack(attacks[i], 60);
      }
    }
  }
}

function playerAttack(idx) {
  var A = countries[me];

  if (A.army < 1) {
    setMsg("No troops! Recruit first.");
    return;
  }

  var frac = parseFloat(el("commit").value);
  var commit = Math.max(1, Math.floor(A.army * frac));

  var defI = owner[idx];
  var D = countries[defI];
  var ds = defStr(idx);

  if (commit <= ds) {
    A.army = Math.max(0, A.army - Math.round(commit * 0.5));
    D.army = Math.max(0, D.army - Math.round(commit * 0.25));

    flashes.push({
      i: idx,
      t: performance.now(),
      c: "255,70,70"
    });

    moves--;

    setMsg(
      "❌ Failed: " + commit +
      " troops vs defence " + Math.round(ds) +
      ". Send more!"
    );

    updateUI();
    ensureAnim();

    return;
  }

  A.army -= commit;
  moves--;

  var fr = Math.floor(idx / COLS);
  var fc = idx % COLS;

  var existing = null;

  attacks.forEach(function (x) {
    if (x.att === me && x.def === defI) {
      existing = x;
    }
  });

  if (existing) {
    existing.pool += commit;
    existing.total += commit;
    existing.fr = fr;
    existing.fc = fc;
  } else {
    var a = {
      att: me,
      def: defI,
      pool: commit,
      total: commit,
      fr: fr,
      fc: fc,
      gained: 0,
      front: []
    };

    attacks.push(a);
    updateVisuals(a, computeFront(a));
  }

  setMsg(
    "⚔ Attack launched on " + D.name +
    " with " + commit + " troops!"
  );

  updateUI();
  ensureAnim();
}

/* ---------- AI ---------- */

function aiAttack(a, t, commit) {
  var A = countries[a];
  var ds = defStr(t);

  commit = Math.min(commit, A.army);

  var D = countries[owner[t]];

  if (commit > ds) {
    var cost = Math.min(commit, Math.round(ds * 0.8));

    A.army = Math.max(0, A.army - cost);

    var res = conquer(a, t, ds);

    res.win = true;

    return res;
  }

  A.army = Math.max(0, A.army - Math.round(commit * 0.5));
  D.army = Math.max(0, D.army - Math.round(commit * 0.25));

  return {
    win: false,
    cap: false,
    elim: false
  };
}

function aiTurn(k) {
  var C = countries[k];

  if (C.gold >= 20) {
    var n = Math.floor(C.gold / 20);

    C.army += n * 10;
    C.gold -= n * 20;
  }

  // Lower difficulty value means stronger AI.
  // 0.5 = twice as many moves, 1.0 = normal, 2.0 = half as many.
  var mv = Math.ceil(
    movesFor(k) * C.aggr / GAME_DIFFICULTY
  );

  var cand = [];

  for (var i = 0; i < land.length; i++) {
    if (land[i] && owner[i] === k) {
      var n2 = nbrs(i);

      for (var x = 0; x < n2.length; x++) {
        if (land[n2[x]] && owner[n2[x]] !== k) {
          cand.push(n2[x]);
        }
      }
    }
  }

  var taken = {};

  for (var m = 0; m < mv && cand.length > 0; m++) {
    var best = -1;
    var bs = 1e9;

    for (var s = 0; s < 6; s++) {
      var t = cand[Math.floor(Math.random() * cand.length)];

      if (owner[t] === k) continue;

      var ds = defStr(t);

      if (ds < bs) {
        bs = ds;
        best = t;
      }
    }

    if (best < 0) continue;

    var need = Math.ceil(bs * 1.5) + 2;

    if (C.army < need) break;

    var defIdx = owner[best];
    var res = aiAttack(k, best, need);

    if (res.win) {
      taken[defIdx] = (taken[defIdx] || 0) + 1;

      var nn = nbrs(best);

      for (var y = 0; y < nn.length; y++) {
        if (land[nn[y]] && owner[nn[y]] !== k) {
          cand.push(nn[y]);
        }
      }
    }
  }

  var parts = [];

  for (var d in taken) {
    parts.push(taken[d] + " from " + countries[d].name);
  }

  if (parts.length) {
    addLog("⚔ " + C.name + " took " + parts.join(", "));
  }
}

/* ---------- END TURN ---------- */

function endTurn() {
  if (over || phase !== "play") return;

  finishAttacksNow();

  if (over) {
    updateUI();
    render();
    return;
  }

  var order = [];

  for (var k = 0; k < countries.length; k++) {
    if (k !== me) {
      order.push(k);
    }
  }

  order.sort(function () {
    return Math.random() - 0.5;
  });

  order.forEach(function (k2) {
    if (countries[k2].alive) {
      aiTurn(k2);
    }
  });

  // Income: territory income + GDP income.
  countries.forEach(function (c) {
    if (c.alive) {
      var gdpIncome = c.gdpKnown ? c.gdp * 2 : 0;
                c.gold += Math.floor(
        c.cells * 0.25 + 8 + gdpIncome
      );

      c.army += Math.floor(c.cells * 0.08 + 2);
    }
  });

  turn++;

  if (countries[me].alive) {
    moves = movesFor(me);
  }

  setMsg("Turn " + turn + ": your move.");

  checkEnd();
  updateUI();
  markDirty();
  render();
  ensureAnim();
}

function checkEnd() {
  if (over) return;

  if (!countries[me].alive) {
    over = true;

    stopAutoTurns();
    attacks = [];

    markDirty();

    showOverlay(
      "DEFEAT 💀",
      countries[me].name + " was conquered on turn " + turn + "."
    );

    return;
  }

  var alive = countries.filter(function (c) {
    return c.alive;
  }).length;

  if (alive === 1) {
    over = true;

    stopAutoTurns();
    attacks = [];

    markDirty();

    showOverlay(
      "VICTORY 🏆",
      countries[me].name + " united all of Georgia on turn " + turn + "!"
    );
  }
}

function showOverlay(title, text) {
  el("ovTitle").textContent = title;
  el("ovText").textContent = text;
  el("overlay").classList.remove("hidden");
}

/* ---------- GAME START ---------- */

function resetGame() {
  stopAutoTurns();

  if (!geoData) return;

  buildMap();

  phase = "pick";
  me = -1;
  turn = 1;
  moves = 0;
  over = false;
  hover = -1;
  logLines = [];
  attacks = [];
  flashes = [];

  el("stats").classList.add("hidden");
  el("btns").classList.add("hidden");
  el("overlay").classList.add("hidden");
  el("tip").classList.add("hidden");

  // Hide END TURN button.
  el("btnEnd").style.display = "none";

  setMsg("Choose your country: click any region on the map");

  markDirty();
  updateUI();
  render();
}

function startGame(k) {
  me = k;
  phase = "play";
  turn = 1;
  moves = movesFor(me);

  el("stats").classList.remove("hidden");
  el("btns").classList.remove("hidden");

  // END TURN button is not used.
  el("btnEnd").style.display = "none";

  setMsg(
    "You rule " + countries[me].name +
    ". Turns happen automatically every " +
    (AUTO_TURN_SPEED / 1000) + " seconds!"
  );

  addLog("You are playing as " + countries[me].name);

  markDirty();
  updateUI();
  render();

  startAutoTurns();
}

/* ---------- INTERFACE ---------- */

function updateUI() {
  if (phase === "play" && me >= 0) {
    var A = countries[me];
    var inAtk = 0;

    attacks.forEach(function (a) {
      if (a.att === me) {
        inAtk += Math.floor(a.pool);
      }
    });

    el("sTurn").textContent = turn;
    el("sGold").textContent = A.gold;
    el("sArmy").textContent =
      A.army + (inAtk ? " (+" + inAtk + ")" : "");
    el("sCells").textContent = A.cells;
    el("sMoves").textContent = moves;
  }

  var arr = [];

  countries.forEach(function (c, k) {
    if (c.alive) {
      arr.push({ c: c, k: k });
    }
  });

  arr.sort(function (a, b) {
    return b.c.cells - a.c.cells;
  });

  var html = "";

  arr.forEach(function (x) {
    html +=
      '<div class="row' + (x.k === me ? " me" : "") + '">' +
      '<i style="background:' + x.c.color + '"></i>' +
      "<span>" + x.c.name + "</span>" +
      '<small style="color:#55d99a;font-size:10px;margin-left:5px;white-space:nowrap;">GDP: ' +
      formatGDP(x.c) + "</small>" +
      "<b>" + x.c.cells + "</b>" +
      "<em>⚔" + x.c.army + "</em>" +
      "</div>";
  });

  el("list").innerHTML = html;

  var lh = "";

  logLines.slice(0, 14).forEach(function (t) {
    lh += "<div>" + t + "</div>";
  });

  el("log").innerHTML = lh;

  updateRecruitButton();
}

/* ---------- DRAW BASE MAP ---------- */

function drawBase() {
  var g = bctx;

  g.fillStyle = "#0e2a47";
  g.fillRect(0, 0, base.width, base.height);

  var attackable = (phase === "play" && !over);
  var attackableCountries = attackable ? adjacentCountriesTo(me) : {};

  var i, r, c;

  for (i = 0; i < land.length; i++) {
    if (!land[i]) continue;

    r = Math.floor(i / COLS);
    c = i % COLS;

    g.fillStyle = countries[owner[i]].color;
    g.fillRect(c * CELL, r * CELL, CELL, CELL);

    if (
      attackable &&
      owner[i] !== me &&
      attackableCountries[owner[i]]
    ) {
      g.fillStyle = "rgba(255,255,255,0.20)";
      g.fillRect(c * CELL, r * CELL, CELL, CELL);
    }
  }

  // Borders.
  g.strokeStyle = "rgba(0,0,0,0.55)";
  g.lineWidth = 1.5;
  g.beginPath();

  for (i = 0; i < land.length; i++) {
    if (!land[i]) continue;

    r = Math.floor(i / COLS);
    c = i % COLS;

    if (
      c < COLS - 1 &&
      land[i + 1] &&
      owner[i + 1] !== owner[i]
    ) {
      g.moveTo((c + 1) * CELL, r * CELL);
      g.lineTo((c + 1) * CELL, (r + 1) * CELL);
    }

    if (
      r < ROWS - 1 &&
      land[i + COLS] &&
      owner[i + COLS] !== owner[i]
    ) {
      g.moveTo(c * CELL, (r + 1) * CELL);
      g.lineTo((c + 1) * CELL, (r + 1) * CELL);
    }
  }

  g.stroke();

  // Your country's border.
  if (me >= 0) {
    g.strokeStyle = "rgba(255,255,255,0.95)";
    g.lineWidth = 2.5;
    g.beginPath();

    for (i = 0; i < land.length; i++) {
      if (!land[i]) continue;

      r = Math.floor(i / COLS);
      c = i % COLS;

      if (
        c < COLS - 1 &&
        land[i + 1] &&
        owner[i + 1] !== owner[i] &&
        (owner[i] === me || owner[i + 1] === me)
      ) {
        g.moveTo((c + 1) * CELL, r * CELL);
        g.lineTo((c + 1) * CELL, (r + 1) * CELL);
      }

      if (
        r < ROWS - 1 &&
        land[i + COLS] &&
        owner[i] !== owner[i + COLS] &&
        (owner[i] === me || owner[i + COLS] === me)
      ) {
        g.moveTo(c * CELL, (r + 1) * CELL);
        g.lineTo((c + 1) * CELL, (r + 1) * CELL);
      }
    }

    g.stroke();
  }

  // Coastline.
  g.strokeStyle = "rgba(255,255,255,0.30)";
  g.lineWidth = 1;
  g.beginPath();

  for (i = 0; i < land.length; i++) {
    if (!land[i]) continue;

    r = Math.floor(i / COLS);
    c = i % COLS;

    if (c === 0 || !land[i - 1]) {
      g.moveTo(c * CELL, r * CELL);
      g.lineTo(c * CELL, (r + 1) * CELL);
    }

    if (c === COLS - 1 || !land[i + 1]) {
      g.moveTo((c + 1) * CELL, r * CELL);
      g.lineTo((c + 1) * CELL, (r + 1) * CELL);
    }

    if (r === 0 || !land[i - COLS]) {
      g.moveTo(c * CELL, r * CELL);
      g.lineTo((c + 1) * CELL, r * CELL);
    }

    if (r === ROWS - 1 || !land[i + COLS]) {
      g.moveTo(c * CELL, (r + 1) * CELL);
      g.lineTo((c + 1) * CELL, (r + 1) * CELL);
    }
  }

  g.stroke();

  // Country names.
  var sx = [], sy = [], sn = [];

  for (i = 0; i < land.length; i++) {
    if (!land[i]) continue;

    var o = owner[i];

    r = Math.floor(i / COLS);
    c = i % COLS;

    sx[o] = (sx[o] || 0) + c;
    sy[o] = (sy[o] || 0) + r;
    sn[o] = (sn[o] || 0) + 1;
  }

  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";

  countries.forEach(function (ct, k) {
    if (!ct.alive || !sn[k] || sn[k] < 6) return;

    var fs = Math.max(
      9,
      Math.min(15, 6 + Math.sqrt(sn[k]) * 0.5)
    );

    g.font = "bold " + fs + "px Arial";

    var x = (sx[k] / sn[k] + 0.5) * CELL;
    var y = (sy[k] / sn[k] + 0.5) * CELL;

    g.lineWidth = 3;
    g.strokeStyle = "rgba(0,0,0,0.85)";
    g.strokeText(ct.name, x, y);

    g.fillStyle = "#fff";
    g.fillText(ct.name, x, y);
  });

  // Capitals.
  g.font = "bold 12px Arial";

  countries.forEach(function (ct) {
    if (ct.cap < 0) return;

    var cr = Math.floor(ct.cap / COLS);
    var cc = ct.cap % COLS;

    var x = (cc + 0.5) * CELL;
    var y = (cr + 0.5) * CELL + 12;

    g.lineWidth = 3;
    g.strokeStyle = "rgba(0,0,0,0.9)";
    g.strokeText("★", x, y);

    g.fillStyle = "#ffd45c";
    g.fillText("★", x, y);
  });
}

/* ---------- DRAW ANIMATION ---------- */

function drawArrow(sx, sy, ex, ey, color, w) {
  var dx = ex - sx;
  var dy = ey - sy;
  var len = Math.sqrt(dx * dx + dy * dy) || 1;

  dx /= len;
  dy /= len;

  var px = -dy;
  var py = dx;
  var hs = 11;

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex - dx * hs * 0.6, ey - dy * hs * 0.6);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(
    ex - dx * hs + px * hs * 0.55,
    ey - dy * hs + py * hs * 0.55
  );
  ctx.lineTo(
    ex - dx * hs - px * hs * 0.55,
    ey - dy * hs - py * hs * 0.55
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawFlashes(now) {
  flashes.forEach(function (f) {
    var age = now - f.t;

    if (age < 0 || age > 600) return;

    var alpha = 0.85 * (1 - age / 600);
    var r = Math.floor(f.i / COLS);
    var c = f.i % COLS;

    ctx.fillStyle =
      "rgba(" + (f.c || "255,255,255") + "," + alpha + ")";

    ctx.fillRect(
      c * CELL - 1,
      r * CELL - 1,
      CELL + 2,
      CELL + 2
    );
  });
}

function drawAttacks(now) {
  attacks.forEach(function (a) {
    a.front.forEach(function (f, n) {
      var r = Math.floor(f.i / COLS);
      var c = f.i % COLS;

      if (((r + c) & 1) === 0) {
        var pulse = 0.65 + 0.35 * Math.sin(now / 120 + n);

        ctx.fillStyle = "rgba(255,255,255," + pulse + ")";

        var s = CELL * 0.62;
        var off = (CELL - s) / 2;

        ctx.fillRect(
          c * CELL + off,
          r * CELL + off,
          s,
          s
        );
      } else {
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
      }
    });

    if (a.tipX === undefined) return;

    var tx = a.tipX * CELL;
    var ty = a.tipY * CELL;
    var bx = a.baseX * CELL;
    var by = a.baseY * CELL;

    var dx = tx - bx;
    var dy = ty - by;
    var len = Math.sqrt(dx * dx + dy * dy);

    if (len < 0.5) {
      dx = 1;
      dy = 0;
      len = 1;
    }

    dx /= len;
    dy /= len;

    var wob = (Math.sin(now / 140) + 1) * 3;

    var ex = tx + dx * wob;
    var ey = ty + dy * wob;

    var sx = ex - dx * 38;
    var sy = ey - dy * 38;
        drawArrow(sx, sy, ex, ey, "rgba(0,0,0,0.85)", 6);
    drawArrow(sx, sy, ex, ey, "#ffffff", 3);

    var lx = sx - dx * 18 - dy * 12;
    var ly = sy - dy * 18 + dx * 12;

    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0,0,0,0.9)";
    ctx.strokeText("⚔ " + fmt(a.pool), lx, ly);

    ctx.fillStyle = "#ffffff";
    ctx.fillText("⚔ " + fmt(a.pool), lx, ly);
  });
}

function render() {
  if (!land.length) return;

  if (dirty) {
    drawBase();
    dirty = false;
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);

  ctx.setTransform(
    mapZoom, 0,
    0, mapZoom,
    mapOffsetX, mapOffsetY
  );

  ctx.drawImage(base, 0, 0);

  var now = performance.now();

  drawFlashes(now);
  drawAttacks(now);

  if (hover >= 0) {
    var hr = Math.floor(hover / COLS);
    var hc = hover % COLS;

    ctx.lineWidth = 2 / mapZoom;
    ctx.strokeStyle = "#fff";

    ctx.strokeRect(
      hc * CELL + 1,
      hr * CELL + 1,
      CELL - 2,
      CELL - 2
    );
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/* ---------- ANIMATION LOOP ---------- */

function ensureAnim() {
  if (animOn) return;

  animOn = true;
  requestAnimationFrame(frame);
}

function frame(ts) {
  if (ts - lastTick > 60) {
    lastTick = ts;

    for (var i = attacks.length - 1; i >= 0; i--) {
      if (attacks[i]) {
        stepAttack(attacks[i], 0);
      }
    }

    updateUI();
  }

  render();

  var now = performance.now();

  flashes = flashes.filter(function (f) {
    return now - f.t < 600;
  });

  if (attacks.length || flashes.length) {
    requestAnimationFrame(frame);
  } else {
    animOn = false;
    render();
  }
}

/* ---------- MOUSE ---------- */

function cellFromEvent(e) {
  if (!land.length) return -1;

  var p = canvasPoint(e);

  var x = (p.x - mapOffsetX) / mapZoom;
  var y = (p.y - mapOffsetY) / mapZoom;

  var c = Math.floor(x / CELL);
  var r = Math.floor(y / CELL);

  if (
    c < 0 || r < 0 ||
    c >= COLS || r >= ROWS
  ) return -1;

  var i = r * COLS + c;

  return land[i] ? i : -1;
}

function showTip(e, i) {
  var tip = el("tip");

  if (i < 0) {
    tip.classList.add("hidden");
    return;
  }

  var C = countries[owner[i]];

  var text =
    "<b>" + C.name + "</b><br>" +
    "Cells: " + C.cells +
    " · Army: " + C.army +
    "<br>GDP: " + formatGDP(C);

  if (phase === "pick") {
    text += "<br>Click to play as " + C.name;
  } else if (owner[i] !== me) {
    text += "<br>Defence: " + Math.round(defStr(i));

    if (isCap[i]) {
      text += " (capital)";
    }
  }

  tip.innerHTML = text;
  tip.classList.remove("hidden");

  var box = el("mapBox").getBoundingClientRect();

  var left = e.clientX - box.left + 14;
  var top = e.clientY - box.top + 14;

  if (left > box.width - 190) {
    left = e.clientX - box.left - 190;
  }

  tip.style.left = left + "px";
  tip.style.top = top + "px";
}

cv.addEventListener("pointermove", function (e) {
  var p = canvasPoint(e);

  if (draggingMap) {
    var dx = p.x - dragStartX;
    var dy = p.y - dragStartY;

    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragMoved = true;
    }

    if (dragMoved && mapZoom > 1) {
      mapOffsetX = dragOffsetX + dx;
      mapOffsetY = dragOffsetY + dy;

      render();
      return;
    }
  }

  var i = cellFromEvent(e);

  showTip(e, i);

  if (i !== hover) {
    hover = i;

    if (!animOn) {
      render();
    }
  }
});

cv.addEventListener("pointerleave", function () {
  hover = -1;

  el("tip").classList.add("hidden");

  if (!animOn) {
    render();
  }
});

cv.addEventListener("click", function (e) {
  if (suppressClick) {
    suppressClick = false;
    return;
  }

  var i = cellFromEvent(e);

  if (i < 0) return;

  if (phase === "pick") {
    startGame(owner[i]);
    return;
  }

  if (over) return;

  if (owner[i] === me) {
    setMsg("This is your land (" + countries[me].name + ").");
    return;
  }

  if (moves <= 0) {
    setMsg("No moves left.");
    return;
  }

  var adjacentCountries = adjacentCountriesTo(me);

  if (!adjacentCountries[owner[i]]) {
    setMsg("You can only attack a country that borders your territory.");
    return;
  }

  playerAttack(i);
});

/* ---------- PERCENTAGE-BASED RECRUITMENT ---------- */

var recruitPercent = 50;
var RECRUIT_COST_PER_TROOP = 2;

function getRecruitPlan() {
  if (me < 0 || !countries[me]) {
    return { budget: 0, troops: 0, cost: 0 };
  }

  var gold = Math.max(0, countries[me].gold);
  var budget = Math.floor(gold * recruitPercent / 100);
  var troops = Math.floor(budget / RECRUIT_COST_PER_TROOP);
  var cost = troops * RECRUIT_COST_PER_TROOP;

  return { budget: budget, troops: troops, cost: cost };
}

function updateRecruitButton() {
  var button = el("btnRecruit");
  var preview = el("recruitPreview");

  if (!button) return;

  var plan = getRecruitPlan();

  button.textContent =
    "RECRUIT " + recruitPercent + "% (+" + fmt(plan.troops) + ")";

  button.title =
    "Spend " + fmt(plan.cost) +
    " gold to recruit " + fmt(plan.troops) + " troops.";

  button.disabled =
    phase !== "play" || over || me < 0 || plan.troops < 1;

  if (preview) {
    preview.textContent =
      recruitPercent + "% of gold · Spend " +
      fmt(plan.cost) + " 💰 · Get " +
      fmt(plan.troops) + " troops";
  }
}

function setupRecruitPercentControl() {
  if (el("recruitPercent")) return;

  var button = el("btnRecruit");
  if (!button || !button.parentNode) return;

  var select = document.createElement("select");
  select.id = "recruitPercent";
  select.setAttribute("aria-label", "Gold percentage to spend on recruitment");

  [10, 25, 50, 75, 100].forEach(function (percent) {
    var option = document.createElement("option");
    option.value = percent;
    option.textContent = percent + "%";
    if (percent === recruitPercent) option.selected = true;
    select.appendChild(option);
  });

  select.style.padding = "9px";
  select.style.margin = "5px";
  select.style.borderRadius = "7px";
  select.style.border = "1px solid #6688aa";
  select.style.background = "#16314f";
  select.style.color = "#fff";
  select.style.fontWeight = "bold";
  select.style.cursor = "pointer";

  var preview = document.createElement("span");
  preview.id = "recruitPreview";
  preview.style.display = "inline-block";
  preview.style.margin = "5px";
  preview.style.color = "#ffd45c";
  preview.style.fontSize = "12px";
  preview.style.fontWeight = "bold";

  button.parentNode.insertBefore(select, button);
  button.parentNode.insertBefore(preview, button.nextSibling);

  select.addEventListener("change", function () {
    var value = Number(this.value);

    if ([10, 25, 50, 75, 100].indexOf(value) === -1) return;

    recruitPercent = value;
    updateRecruitButton();

    if (phase === "play" && me >= 0) {
      var plan = getRecruitPlan();
      setMsg(
        "Recruitment set to " + recruitPercent +
        "%. You will spend " + fmt(plan.cost) +
        " gold and receive " + fmt(plan.troops) + " troops."
      );
    }
  });

  updateRecruitButton();
}

function recruitTroops() {
  if (phase !== "play" || over || me < 0) return;

  var A = countries[me];
  var plan = getRecruitPlan();

  if (plan.troops < 1 || plan.cost < RECRUIT_COST_PER_TROOP) {
    setMsg("Not enough gold to recruit troops with the selected percentage.");
    return;
  }

  A.gold -= plan.cost;
  A.army += plan.troops;

  setMsg(
    "Recruited " + fmt(plan.troops) +
    " troops using " + recruitPercent +
    "% of your gold. Spent " + fmt(plan.cost) + " gold."
  );

  updateUI();
}

el("btnRecruit").addEventListener("click", recruitTroops);

setupRecruitPercentControl();
updateRecruitButton();

document.addEventListener("keydown", function (e) {
  var tag = e.target && e.target.tagName
    ? e.target.tagName.toLowerCase()
    : "";

  if (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    (e.target && e.target.isContentEditable) ||
    e.repeat
  ) return;

  if (
    e.code === "Digit1" ||
    e.code === "Numpad1" ||
    e.key === "1"
  ) {
    e.preventDefault();
    recruitTroops();
  }
});

// END TURN button is not used.
el("btnEnd").style.display = "none";

el("btnRestart").addEventListener("click", resetGame);
el("btnAgain").addEventListener("click", resetGame);

/* ---------- LOBBY / MAIN MENU ---------- */

(function createLobby() {
  var style = document.createElement("style");

  style.textContent = `
    #lobbyScreen {
      position: fixed;
      inset: 0;
      z-index: 10000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background:
        radial-gradient(ellipse at 50% 25%, rgba(43,112,174,.30), transparent 55%),
        linear-gradient(135deg, rgba(5,12,24,.98), rgba(11,32,55,.98));
    }

    #lobbyScreen.hidden {
      display: none !important;
    }

    #lobbyCard {
      width: min(520px, 100%);
      padding: 42px 30px;
      text-align: center;
      background: rgba(10,22,38,.94);
      border: 1px solid rgba(120,170,220,.35);
      border-radius: 22px;
      box-shadow: 0 25px 80px rgba(0,0,0,.55);
    }

    #lobbyTitle {
      margin: 0;
      font-size: clamp(25px, 5vw, 38px);
      font-weight: 900;
      letter-spacing: 3px;
      line-height: 1.2;
    }

    #lobbyTitle span {
      color: #ffd45c;
    }

    #lobbySubtitle {
      margin: 12px 0 30px;
      color: #9fc4ea;
      font-size: 12px;
      letter-spacing: 3px;
    }

    .lobbyAction {
      display: block;
      width: 100%;
      max-width: 300px;
      margin: 12px auto;
      padding: 15px 20px;
      border: 0;
      border-radius: 11px;
      color: white;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 2px;
      cursor: pointer;
      background: linear-gradient(135deg,#3b8fe0,#1f5fa8);
      box-shadow: 0 7px 18px rgba(0,0,0,.35);
      transition: transform .15s, filter .15s;
    }

    .lobbyAction:hover {
      transform: translateY(-2px);
      filter: brightness(1.12);
    }

    .lobbyAction.primary {
      background: linear-gradient(135deg,#43c466,#1f8a3d);
    }

    #lobbySettings {
      margin-top: 22px;
      padding-top: 20px;
      border-top: 1px solid rgba(120,170,220,.2);
    }

    #lobbySettings h2 {
      margin: 0 0 18px;
      font-size: 20px;
      letter-spacing: 2px;
    }

    #lobbySettings label {
      display: block;
      margin: 12px 0;
      color: #9fc4ea;
      font-size: 12px;
            letter-spacing: 1px;
    }

    #lobbySettings select {
      display: block;
      width: 100%;
      max-width: 260px;
      margin: 9px auto 18px;
      padding: 11px;
      color: #fff;
      background: #16314f;
      border: 1px solid rgba(120,170,220,.4);
      border-radius: 8px;
    }

    #btnLobby {
      margin-left: 4px;
    }

    @media(max-width:600px) {
      #lobbyCard {
        padding: 32px 18px;
      }

      #lobbySubtitle {
        letter-spacing: 1.5px;
      }
    }
  `;

  document.head.appendChild(style);

  var screen = document.createElement("div");
  screen.id = "lobbyScreen";

  screen.innerHTML = `
    <div id="lobbyCard">
      <div id="lobbyMain">
        <h1 id="lobbyTitle">AGE OF CONFLICT <span>· GEORGIA</span></h1>
        <div id="lobbySubtitle">CONQUER GEORGIA • BUILD YOUR EMPIRE</div>
        <button type="button" class="lobbyAction primary" id="btnPlay">PLAY</button>
        <button type="button" class="lobbyAction" id="btnSettings">SETTINGS</button>
      </div>

      <div id="lobbySettings" class="hidden">
        <h2>SETTINGS</h2>

        <label for="autoSpeed">AUTOMATIC TURN SPEED</label>

        <select id="autoSpeed">
          <option value="500">FAST — 0.5 seconds</option>
          <option value="1000">NORMAL — 1 second</option>
          <option value="2000">SLOW — 2 seconds</option>
        </select>

        <label for="gameDifficulty">GAME DIFFICULTY</label>

        <select id="gameDifficulty">
          <option value="0.5">HARD — 0.5</option>
          <option value="1.0" selected>NORMAL — 1.0</option>
          <option value="2.0">EASY — 2.0</option>
        </select>

        <button type="button" class="lobbyAction" id="btnSettingsBack">BACK</button>
      </div>
    </div>
  `;

  document.body.appendChild(screen);

  var lobbyButton = document.createElement("button");

  lobbyButton.type = "button";
  lobbyButton.id = "btnLobby";
  lobbyButton.className = "b gray";
  lobbyButton.textContent = "LOBBY";

  el("btns").appendChild(lobbyButton);

  // The game opens in the lobby.
  screen.classList.remove("hidden");
})();

function openLobby() {
  stopAutoTurns();

  el("lobbyScreen").classList.remove("hidden");
  el("lobbyMain").classList.remove("hidden");
  el("lobbySettings").classList.add("hidden");
}

function closeLobby() {
  el("lobbyScreen").classList.add("hidden");

  if (phase === "pick") {
    setMsg("Choose your country: click any region on the map");
  } else if (phase === "play" && me >= 0 && countries[me]) {
    setMsg(
      "You rule " + countries[me].name +
      ". Turns happen automatically."
    );
  }

  render();
}

function showLobbySettings() {
  el("lobbyMain").classList.add("hidden");
  el("lobbySettings").classList.remove("hidden");
}

function hideLobbySettings() {
  el("lobbySettings").classList.add("hidden");
  el("lobbyMain").classList.remove("hidden");
}

el("btnPlay").addEventListener("click", closeLobby);
el("btnSettings").addEventListener("click", showLobbySettings);
el("btnSettingsBack").addEventListener("click", hideLobbySettings);

el("btnLobby").addEventListener("click", function () {
  stopAutoTurns();
  resetGame();
  openLobby();
});

el("autoSpeed").addEventListener("change", function () {
  var speed = parseInt(this.value, 10);

  if (speed === 500 || speed === 1000 || speed === 2000) {
    AUTO_TURN_SPEED = speed;

    if (phase === "play" && !over && !el("lobbyScreen").classList.contains("hidden")) {
      stopAutoTurns();
    } else if (phase === "play" && !over) {
      startAutoTurns();
    }
  }
});

// Difficulty setting.
el("gameDifficulty").addEventListener("change", function () {
  var difficulty = Number(this.value);

  if (
    difficulty === 0.5 ||
    difficulty === 1.0 ||
    difficulty === 2.0
  ) {
    GAME_DIFFICULTY = difficulty;
  }
});

/* ---------- TUTORIAL WINDOW ---------- */

(function createTutorial() {
  var style = document.createElement("style");

  style.textContent = `
    #tutorialScreen {
      position: fixed;
      inset: 0;
      z-index: 20000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 18px;
      background: rgba(2, 8, 18, 0.94);
      backdrop-filter: blur(8px);
    }

    #tutorialCard {
      position: relative;
      width: min(560px, 100%);
      max-height: 90vh;
      overflow-y: auto;
      padding: 34px 28px;
      color: #fff;
      background: linear-gradient(145deg, #102b49, #071525);
      border: 1px solid rgba(120, 180, 240, 0.4);
      border-radius: 18px;
      box-shadow: 0 20px 70px rgba(0,0,0,.65);
    }

    #tutorialClose {
      position: absolute;
      top: 12px;
      right: 14px;
      width: 38px;
      height: 38px;
      border: 0;
      border-radius: 9px;
      background: #d8323e;
      color: white;
      font-size: 25px;
      font-weight: 900;
      cursor: pointer;
    }

    #tutorialClose:hover {
      background: #ff4653;
    }

    #tutorialTitle {
      text-align: center;
      font-size: clamp(23px, 5vw, 32px);
      font-weight: 900;
      letter-spacing: 2px;
      margin: 8px 35px 8px;
    }

    #tutorialSubtitle {
      text-align: center;
      color: #ffd45c;
      font-size: 13px;
      font-weight: bold;
      letter-spacing: 3px;
      margin-bottom: 28px;
    }

    .tutorialSection {
      margin: 18px 0;
      padding: 15px;
      background: rgba(255,255,255,.055);
      border: 1px solid rgba(150,190,230,.13);
      border-radius: 11px;
    }

    .tutorialSection h3 {
      margin: 0 0 9px;
      color: #ffd45c;
      font-size: 16px;
    }

    .tutorialSection p {
      margin: 0;
      color: #d4e5f7;
      font-size: 14px;
      line-height: 1.65;
    }

    .tutorialDifficulty {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 12px;
    }

    .tutorialDifficulty span {
      flex: 1;
      min-width: 100px;
      padding: 10px 6px;
      text-align: center;
      background: rgba(255,255,255,.08);
      border-radius: 8px;
      font-size: 12px;
      font-weight: bold;
    }

    #tutorialFooter {
      margin-top: 24px;
      text-align: center;
      color: #ffd45c;
      font-size: 16px;
      font-weight: 900;
      letter-spacing: 2px;
    }

    @media(max-width: 500px) {
      #tutorialCard {
        padding: 28px 16px;
      }
    }
  `;

  document.head.appendChild(style);

  var screen = document.createElement("div");
  screen.id = "tutorialScreen";

  screen.innerHTML = `
    <div id="tutorialCard">

      <button id="tutorialClose" type="button" aria-label="Close tutorial">×</button>

      <div id="tutorialTitle">🌍 AGE OF CONFLICT</div>
      <div id="tutorialSubtitle">GEORGIA • HOW TO PLAY</div>

      <div class="tutorialSection">
        <h3>1. CHOOSE YOUR REGION</h3>
        <p>
          If you are playing this game for the first time,
          we recommend choosing <b>Tbilisi</b> because it has
          the highest GDP and generates more money.
        </p>
      </div>

      <div class="tutorialSection">
        <h3>2. CHOOSE YOUR DIFFICULTY</h3>
        <p>
          You can change how easy or difficult the game is
          in the Settings menu.
        </p>

        <div class="tutorialDifficulty">
          <span>0.5 — HARD</span>
          <span>1.0 — NORMAL</span>
          <span>2.0 — EASY</span>
        </div>
      </div>

      <div class="tutorialSection">
        <h3>3. ATTACK YOUR NEIGHBOURS</h3>
        <p>
          You can attack an enemy country through any of its
          territories that shares a border with one of your
          territories. You do not need to attack its capital first.
        </p>
      </div>

      <div id="tutorialFooter">
        GOOD LUCK, COMMANDER! ⚔️
      </div>

    </div>
  `;

  document.body.appendChild(screen);

  document.getElementById("tutorialClose").addEventListener("click", function () {
    screen.remove();
  });
})();

/* ---------- START ---------- */

setMsg("Loading the map of Georgia...");
loadMap(0);


/* =========================================================
   SPECTATOR MODE
   Added without removing the original Georgia game features.
   ========================================================= */

var spectatorMode = false;
var spectatorSelectedCountry = 0;
var spectatorAttackHistory = [];
var spectatorOriginalEndTurn = endTurn;
var spectatorOriginalCheckEnd = checkEnd;
var spectatorOriginalUpdateUI = updateUI;
var spectatorOriginalResetGame = resetGame;
var spectatorOriginalAiAttack = aiAttack;

function spectatorCountryName(index) {
  return countries[index] ? countries[index].name : "Unknown";
}

function spectatorRecordAttack(attacker, defender, result, targetIndex) {
  var attackerName = spectatorCountryName(attacker);
  var defenderName = spectatorCountryName(defender);
  var success = !!(result && result.win);
  var targetText = "";

  if (typeof targetIndex === "number" && targetIndex >= 0) {
    targetText = " · Region cell " + targetIndex;
  }

  var entry = {
    turn: turn,
    attacker: attackerName,
    defender: defenderName,
    success: success,
    text: "Turn " + turn + ": " + attackerName +
      (success ? " captured territory from " : " attacked ") +
      defenderName + targetText
  };

  spectatorAttackHistory.unshift(entry);

  if (spectatorAttackHistory.length > 100) {
    spectatorAttackHistory.length = 100;
  }

  renderSpectatorHistory();
}

function spectatorGetAmount() {
  var input = el("spectatorAmount");
  var amount = input ? Math.floor(Number(input.value)) : 0;

  if (!Number.isFinite(amount) || amount < 0) return 0;
  return Math.min(1000000000, amount);
}

function spectatorGetSelected() {
  var index = Number(spectatorSelectedCountry);
  if (!Number.isInteger(index) || !countries[index]) return null;
  return countries[index];
}

function renderSpectatorCountry() {
  var country = spectatorGetSelected();
  if (!country) return;

  var name = el("spectatorCountryName");
  var gold = el("spectatorGold");
  var army = el("spectatorArmy");
  var cells = el("spectatorCells");
  var status = el("spectatorStatus");

  if (name) {
    name.textContent = country.name;
    name.style.color = country.color;
  }

  if (gold) gold.textContent = fmt(country.gold);
  if (army) army.textContent = fmt(country.army);
  if (cells) cells.textContent = fmt(country.cells);

  if (status) {
    status.textContent = country.alive ? "ACTIVE" : "ELIMINATED";
    status.style.color = country.alive ? "#68e5a2" : "#ff7777";
  }

  var select = el("spectatorCountry");
  if (select && Number(select.value) !== spectatorSelectedCountry) {
    select.value = String(spectatorSelectedCountry);
  }
}

function renderSpectatorHistory() {
  var box = el("spectatorHistory");
  if (!box) return;

  if (!spectatorAttackHistory.length) {
    box.innerHTML = '<div class="spectator-empty">No attacks yet.</div>';
    return;
  }

  box.innerHTML = spectatorAttackHistory.slice(0, 30).map(function (item) {
    return '<div class="spectator-history-item ' +
      (item.success ? "success" : "failed") + '">' +
      '<span class="spectator-history-turn">T' + item.turn + '</span>' +
      '<span>' + item.attacker + '</span>' +
      '<span class="spectator-history-arrow">➜</span>' +
      '<span>' + item.defender + '</span>' +
      '<small>' + (item.success ? "CAPTURE" : "ATTACK") + '</small>' +
      '</div>';
  }).join("");
}

function refreshSpectatorCountryOptions() {
  var select = el("spectatorCountry");
  if (!select) return;

  var previous = spectatorSelectedCountry;

  select.innerHTML = countries.map(function (country, index) {
    return '<option value="' + index + '">' +
      country.name + (country.alive ? "" : " (ELIMINATED)") +
      '</option>';
  }).join("");

  if (countries[previous]) {
    spectatorSelectedCountry = previous;
  } else {
    spectatorSelectedCountry = 0;
  }

  select.value = String(spectatorSelectedCountry);
  renderSpectatorCountry();
}

function spectatorChangeResource(resource, operation) {
  if (!spectatorMode) return;

  var country = spectatorGetSelected();
  if (!country) return;

  var amount = spectatorGetAmount();
  var current = Number(country[resource]) || 0;

  if (operation === "add") {
    country[resource] = Math.min(1000000000, current + amount);
  } else if (operation === "subtract") {
    country[resource] = Math.max(0, current - amount);
  } else if (operation === "set") {
    country[resource] = amount;
  }

  country[resource] = Math.floor(country[resource]);

  renderSpectatorCountry();
  spectatorOriginalUpdateUI();
  render();

  setMsg(
    "Spectator: " + country.name + " " + resource +
        " set to " + fmt(country[resource]) + "."
  );
}

function createSpectatorPanel() {
  if (el("spectatorPanel")) return;

  var style = document.createElement("style");
  style.textContent = `
    #btnSpectator {
      background: linear-gradient(135deg,#8a65d6,#54369a);
      border: 1px solid #b69bff;
    }

    #spectatorPanel {
      position: fixed;
      z-index: 9000;
      top: 14px;
      right: 14px;
      width: min(340px, calc(100vw - 28px));
      max-height: calc(100vh - 28px);
      overflow-y: auto;
      padding: 15px;
      color: #eef4ff;
      background: rgba(8,19,35,.97);
      border: 1px solid rgba(165,139,255,.65);
      border-radius: 14px;
      box-shadow: 0 12px 40px rgba(0,0,0,.5);
      font-family: Arial, sans-serif;
      display: none;
    }

    #spectatorPanel.active { display: block; }

    #spectatorPanel h2 {
      margin: 0 0 5px;
      font-size: 17px;
      letter-spacing: 1px;
      color: #c5b4ff;
    }

    #spectatorPanel .spectator-subtitle {
      color: #9eb1ce;
      font-size: 11px;
      margin-bottom: 12px;
    }

    #spectatorPanel label {
      display: block;
      margin: 10px 0 5px;
      color: #a9bfdf;
      font-size: 11px;
      font-weight: bold;
      letter-spacing: .6px;
    }

    #spectatorPanel select,
    #spectatorPanel input {
      width: 100%;
      min-width: 0;
      padding: 9px;
      color: white;
      background: #172d49;
      border: 1px solid #476487;
      border-radius: 7px;
      box-sizing: border-box;
    }

    #spectatorPanel .spectator-stats {
      display: grid;
      grid-template-columns: repeat(3,1fr);
      gap: 6px;
      margin: 11px 0;
    }

    #spectatorPanel .spectator-stat {
      padding: 8px 5px;
      background: rgba(255,255,255,.06);
      border-radius: 7px;
      text-align: center;
    }

    #spectatorPanel .spectator-stat small {
      display: block;
      color: #9eb1ce;
      font-size: 10px;
      margin-bottom: 4px;
    }

    #spectatorPanel .spectator-stat b {
      font-size: 14px;
      overflow-wrap: anywhere;
    }

    #spectatorPanel .spectator-actions {
      display: grid;
      grid-template-columns: repeat(3,1fr);
      gap: 5px;
      margin-top: 7px;
    }

    #spectatorPanel button {
      border: 1px solid rgba(255,255,255,.16);
      border-radius: 7px;
      padding: 8px 4px;
      color: white;
      background: #28476b;
      font-size: 10px;
      font-weight: 800;
      cursor: pointer;
    }

    #spectatorPanel button:hover { filter: brightness(1.2); }
    #spectatorPanel .gold-action { background: #806222; }
    #spectatorPanel .army-action { background: #28644e; }
    #spectatorPanel .spectator-danger { background: #713d49; }

    #spectatorPanel .spectator-heading {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 15px;
      padding-top: 11px;
      border-top: 1px solid rgba(255,255,255,.12);
    }

    #spectatorPanel .spectator-heading h3 {
      margin: 0;
      font-size: 12px;
      letter-spacing: 1px;
    }

    #spectatorPanel #spectatorHistory {
      margin-top: 8px;
      max-height: 190px;
      overflow-y: auto;
    }

    .spectator-history-item {
      display: grid;
      grid-template-columns: 28px 1fr 18px 1fr auto;
      align-items: center;
      gap: 4px;
      padding: 7px 5px;
      margin-bottom: 4px;
      background: rgba(255,255,255,.055);
      border-radius: 6px;
      font-size: 10px;
    }

    .spectator-history-item.success { border-left: 3px solid #57d99a; }
    .spectator-history-item.failed { border-left: 3px solid #e4a04f; }
    .spectator-history-turn { color: #9eb1ce; }
    .spectator-history-arrow { text-align: center; color: #ffd45c; }
    .spectator-history-item small { color: #b8c7dc; font-size: 8px; }
    .spectator-empty { color: #8da0ba; font-size: 11px; padding: 8px 2px; }

    #spectatorClose {
      background: #563b69 !important;
      padding: 5px 9px !important;
    }

    body.spectator-mode #stats,
    body.spectator-mode #btns {
      display: none !important;
    }

    @media(max-width:650px) {
      #spectatorPanel {
        top: auto;
        bottom: 8px;
        right: 8px;
        width: min(310px, calc(100vw - 16px));
        max-height: 58vh;
        padding: 11px;
      }
    }
  `;
  document.head.appendChild(style);

  var panel = document.createElement("section");
  panel.id = "spectatorPanel";
  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <h2>👁 SPECTATOR MODE</h2>
      <button id="spectatorClose" type="button">HIDE</button>
    </div>
    <div class="spectator-subtitle">Watch Georgia and manage every region.</div>

    <label for="spectatorCountry">SELECT REGION / COUNTRY</label>
    <select id="spectatorCountry"></select>

    <div style="display:flex;justify-content:space-between;gap:8px;font-size:10px;margin-top:8px">
      <b id="spectatorCountryName">Country</b>
      <b id="spectatorStatus">ACTIVE</b>
    </div>

    <div class="spectator-stats">
      <div class="spectator-stat"><small>GOLD</small><b id="spectatorGold">0</b></div>
      <div class="spectator-stat"><small>ARMY</small><b id="spectatorArmy">0</b></div>
      <div class="spectator-stat"><small>CELLS</small><b id="spectatorCells">0</b></div>
    </div>

    <label for="spectatorAmount">AMOUNT</label>
    <input id="spectatorAmount" type="number" min="0" step="1" value="100">

    <label>GOLD CONTROL</label>
    <div class="spectator-actions">
      <button class="gold-action" id="spectatorGoldAdd" type="button">+ GOLD</button>
      <button class="gold-action" id="spectatorGoldSub" type="button">− GOLD</button>
      <button class="gold-action" id="spectatorGoldSet" type="button">SET GOLD</button>
    </div>

    <label>ARMY CONTROL</label>
    <div class="spectator-actions">
      <button class="army-action" id="spectatorArmyAdd" type="button">+ ARMY</button>
      <button class="army-action" id="spectatorArmySub" type="button">− ARMY</button>
      <button class="army-action" id="spectatorArmySet" type="button">SET ARMY</button>
    </div>

    <div class="spectator-heading">
      <h3>⚔ ATTACK HISTORY</h3>
      <button id="spectatorClearHistory" class="spectator-danger" type="button">CLEAR</button>
    </div>
    <div id="spectatorHistory"></div>
  `;
  document.body.appendChild(panel);

  el("spectatorCountry").addEventListener("change", function () {
    spectatorSelectedCountry = Number(this.value);
    renderSpectatorCountry();
  });

  el("spectatorGoldAdd").addEventListener("click", function () {
    spectatorChangeResource("gold", "add");
  });
  el("spectatorGoldSub").addEventListener("click", function () {
    spectatorChangeResource("gold", "subtract");
  });
  el("spectatorGoldSet").addEventListener("click", function () {
    spectatorChangeResource("gold", "set");
  });
  el("spectatorArmyAdd").addEventListener("click", function () {
    spectatorChangeResource("army", "add");
  });
  el("spectatorArmySub").addEventListener("click", function () {
    spectatorChangeResource("army", "subtract");
  });
  el("spectatorArmySet").addEventListener("click", function () {
    spectatorChangeResource("army", "set");
  });

  el("spectatorClearHistory").addEventListener("click", function () {
    spectatorAttackHistory = [];
    renderSpectatorHistory();
  });

  el("spectatorClose").addEventListener("click", function () {
    panel.classList.remove("active");
  });
}

function startSpectatorMode() {
  if (!geoData) {
    setMsg("The map is still loading. Please wait.");
    return;
  }

  spectatorMode = true;
  spectatorAttackHistory = [];

  // Reset to a fresh map, then let every AI country play.
  spectatorOriginalResetGame();

  if (!countries.length) {
    spectatorMode = false;
    return;
  }

  me = countries.findIndex(function (country) {
    return country.alive;
  });

  if (me < 0) me = 0;

  phase = "play";
  turn = 1;
  moves = 0;
  over = false;
  spectatorSelectedCountry = me;

  el("stats").classList.remove("hidden");
  el("btns").classList.remove("hidden");
  el("overlay").classList.add("hidden");
  el("btnEnd").style.display = "none";

  document.body.classList.add("spectator-mode");

  createSpectatorPanel();
  refreshSpectatorCountryOptions();
  renderSpectatorHistory();

  el("spectatorPanel").classList.add("active");

  setMsg("👁 Spectator Mode: all regions are controlled by AI.");

  markDirty();
  updateUI();
  render();
  startAutoTurns();
}

// Add Spectator Mode to the existing main lobby.
(function installSpectatorButton() {
  var main = el("lobbyMain");
  if (!main || el("btnSpectator")) return;

  var button = document.createElement("button");
  button.type = "button";
  button.className = "lobbyAction";
  button.id = "btnSpectator";
  button.textContent = "👁 SPECTATOR MODE";

  var settingsButton = el("btnSettings");
  if (settingsButton) {
    main.insertBefore(button, settingsButton);
  } else {
    main.appendChild(button);
  }

  button.addEventListener("click", function () {
    el("lobbyScreen").classList.add("hidden");
    startSpectatorMode();
  });
})();

// While spectating, clicking any land selects its country instead of attacking.
cv.addEventListener("click", function (e) {
  if (!spectatorMode || phase !== "play") return;

  if (suppressClick) {
    suppressClick = false;
    e.stopImmediatePropagation();
    return;
  }

  var index = cellFromEvent(e);
  if (index < 0) return;

  spectatorSelectedCountry = owner[index];

  var select = el("spectatorCountry");
  if (select) select.value = String(spectatorSelectedCountry);

  renderSpectatorCountry();

  setMsg(
    "Spectating " + spectatorCountryName(spectatorSelectedCountry) +
    ". Use the panel to manage its gold and army."
  );

  e.stopImmediatePropagation();
}, true);

// Record every AI attack attempt, including unsuccessful attacks.
aiAttack = function (attacker, target, commit) {
  var defender = owner[target];
  var result = spectatorOriginalAiAttack(attacker, target, commit);

  if (spectatorMode && defender !== attacker) {
    spectatorRecordAttack(attacker, defender, result, target);
  }

  return result;
};

// Do not end the spectator session when any single region is eliminated.
checkEnd = function () {
  if (spectatorMode) return;
  return spectatorOriginalCheckEnd();
};

// All regions are AI-controlled during spectator turns.
endTurn = function () {
  if (!spectatorMode) {
    return spectatorOriginalEndTurn();
  }

  if (over || phase !== "play") return;

  finishAttacksNow();

  var order = [];
  for (var k = 0; k < countries.length; k++) {
    if (countries[k].alive) order.push(k);
  }

  order.sort(function () {
    return Math.random() - 0.5;
  });

  order.forEach(function (countryIndex) {
    if (countries[countryIndex] && countries[countryIndex].alive) {
      aiTurn(countryIndex);
    }
  });

  countries.forEach(function (country) {
    if (!country.alive) return;

    var gdpIncome = country.gdpKnown ? country.gdp * 2 : 0;

    country.gold += Math.floor(
      country.cells * 0.25 + 8 + gdpIncome
    );

    country.army += Math.floor(country.cells * 0.08 + 2);
  });

  turn++;

  setMsg("👁 Spectator Mode · Turn " + turn + " · All countries are playing.");

  refreshSpectatorCountryOptions();
  renderSpectatorHistory();
  updateUI();
  markDirty();
  render();
  ensureAnim();
};

// Keep the spectator panel updated when normal game UI refreshes.
updateUI = function () {
  spectatorOriginalUpdateUI();

  if (spectatorMode) {
    renderSpectatorCountry();
    renderSpectatorHistory();
  }
};

// Leaving the game through LOBBY exits spectator mode normally.
resetGame = function () {
  spectatorMode = false;
  spectatorAttackHistory = [];
  document.body.classList.remove("spectator-mode");

  var panel = el("spectatorPanel");
  if (panel) panel.classList.remove("active");

  return spectatorOriginalResetGame();
};

// Re-open the spectator panel with a keyboard shortcut: V.
document.addEventListener("keydown", function (e) {
  if (!spectatorMode || e.repeat) return;

  if (
    e.key.toLowerCase() === "v" &&
    !/input|textarea|select/i.test(
      e.target && e.target.tagName ? e.target.tagName : ""
    )
  ) {
    var panel = el("spectatorPanel");
    if (panel) panel.classList.toggle("active");
  }
});
