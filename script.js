window.onerror = function (msg, src, line) {
  var m = document.getElementById("lobbyMsg");
  if (m) m.textContent = "⚠ JS error: " + msg + " (line " + line + ")";
};

// თუ HTML-ში რომელიმე ელემენტი აკლია, კოდი არ გაჩერდება
var _stub = {
  addEventListener: function () {},
  classList: { add: function () {}, remove: function () {}, toggle: function () {}, contains: function () { return false; } },
  style: {}, value: "", textContent: "", innerHTML: ""
};

/* =====================================================
   გარჩევადობა: DL = უჯრის ზომა გრადუსებში
   0.5 = ძველი (მსუბუქი), 0.25 = ორჯერ უფრო დეტალური
   ===================================================== */
var DL = 0.20;
var K = 0.5 / DL;          // გარჩევადობის კოეფიციენტი (1 = ძველი)
var KK = K * K;            // ფართობის კოეფიციენტი
var COLS = Math.round(360 / DL), ROWS = Math.round(142 / DL), LON0 = -180, LAT1 = 84;
var CELL = 2 / K, SS = 2, REACH = Math.round(5 * K), TICK_MS = 300;
var NAVY_SPEED = Math.round(3 * K), MAX_FLEETS = 36;
var ZMAX = 16;
var N = COLS * ROWS;
var NSIDES = 4;
var SIDE_NAME = ["Neutral", "SIDE A", "SIDE B", "SIDE C", "SIDE D"];
var SIDE_COL = ["#888888", "#4ea0f5", "#f05a5a", "#3fcf6a", "#f0b030"];
var SIDE_HUE = [40, 212, 2, 135, 42];
var CUSTOM_KEY = "mw_custom_v2";
var TOPO_URLS = [
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json",
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json"
];

/* =====================================================
   რეკლამა (რედაქტორის ველების განბლოკვა)
   ADS_ENABLED = false  → რეკლამის გარეშე
   ===================================================== */
var ADS_ENABLED = true;
var AD_SECONDS = 5;
var EDIT_FIELDS = ["edPop", "edGdp", "edArmy", "edTech", "edMsl", "edRange", "edAdef"];

/* =====================================================
   აქ ჩასვი შენი რეკლამის ქსელის (SDK) გამოძახება.
   თუ ეს ფუნქცია არსებობს, დემო რეკლამა აღარ გამოჩნდება.
   onReward() გამოიძახე, როცა მომხმარებელმა რეკლამა ნახა;
   onFail() — თუ დახურა ან რეკლამა ვერ ჩაიტვირთა.

   მაგალითი (Google AdSense for Games, adBreak) — მხოლოდ
   საკუთარ საიტზე და დამტკიცების შემდეგ:

   window.MW_showRewardedAd = function (onReward, onFail) {
     adBreak({
       type: "reward", name: "unlock-edit",
       beforeReward: function (showAdFn) { showAdFn(); },
       adViewed: onReward,
       adDismissed: onFail,
       adBreakDone: function (info) { if (info.breakStatus !== "viewed") onFail(); }
     });
   };
   ===================================================== */

/* =====================================================
   ქვეყნების მონაცემები: [მოსახლეობა მლნ, მშპ მლრდ $]
   (მიახლოებითი, ~2023; თამაშშივე შეგიძლია შეცვალო: ✎ EDIT)
   ===================================================== */
var DATA = {
  "United States of America": [335, 27400], "China": [1412, 17800], "India": [1428, 3550],
  "Russia": [144, 2020], "Japan": [124, 4210], "Germany": [84, 4450],
  "United Kingdom": [68, 3340], "France": [68, 3030], "Italy": [59, 2250],
  "Canada": [40, 2140], "Brazil": [216, 2170], "South Korea": [52, 1710],
  "Australia": [26, 1720], "Mexico": [128, 1790], "Spain": [48, 1580],
  "Indonesia": [277, 1370], "Turkey": [85, 1110], "Netherlands": [17.6, 1120],
  "Saudi Arabia": [36, 1070], "Switzerland": [8.8, 885], "Poland": [37, 810],
  "Taiwan": [23.5, 755], "Belgium": [11.7, 630], "Argentina": [46, 640],
  "Sweden": [10.5, 590], "Ireland": [5.3, 550], "Austria": [9.1, 516],
  "Israel": [9.8, 510], "Thailand": [72, 510], "United Arab Emirates": [9.4, 510],
  "Norway": [5.5, 485], "Bangladesh": [171, 437], "Vietnam": [99, 430],
  "Malaysia": [34, 400], "Iran": [89, 400], "Egypt": [112, 400],
  "Nigeria": [224, 360], "Denmark": [5.9, 405], "South Africa": [60, 380],
  "Philippines": [117, 437], "Colombia": [52, 363], "Pakistan": [240, 340],
  "Chile": [19.6, 335], "Finland": [5.5, 300], "Romania": [19, 350],
  "Czechia": [10.9, 330], "Portugal": [10.3, 290], "New Zealand": [5.2, 250],
  "Greece": [10.4, 240], "Peru": [34, 267], "Iraq": [45, 250],
  "Kazakhstan": [20, 260], "Algeria": [45, 240], "Ukraine": [37, 180],
  "Hungary": [9.6, 210], "Kuwait": [4.3, 164], "Morocco": [37.8, 144],
  "Ethiopia": [126, 156], "Kenya": [55, 108], "Ecuador": [18, 120],
  "Dominican Rep.": [11.3, 120], "Guatemala": [17.6, 102], "Oman": [4.6, 105],
  "Slovakia": [5.4, 127], "Qatar": [2.7, 213], "Cuba": [11, 107],
  "Venezuela": [28.8, 100], "Belarus": [9.2, 72], "Uzbekistan": [36, 90],
  "Bulgaria": [6.4, 100], "Serbia": [6.7, 75], "Croatia": [3.9, 82],
  "Lithuania": [2.8, 79], "Slovenia": [2.1, 68], "Tanzania": [67, 79],
  "Ghana": [34, 76], "Côte d'Ivoire": [28, 79], "Dem. Rep. Congo": [102, 66],
  "Angola": [36, 84], "Sri Lanka": [22, 84], "Myanmar": [54, 65],
  "Uruguay": [3.4, 77], "Panama": [4.4, 83], "Costa Rica": [5.2, 86],
  "Luxembourg": [0.66, 85], "Libya": [6.9, 50], "Latvia": [1.9, 43],
  "Estonia": [1.4, 41], "Tunisia": [12, 48], "Jordan": [11.3, 51],
  "Uganda": [48, 49], "Lebanon": [5.5, 18], "Cameroon": [28, 48],
  "Bolivia": [12.4, 45], "Paraguay": [6.8, 42], "Zambia": [20.6, 28],
  "Azerbaijan": [10.4, 72], "Turkmenistan": [6.5, 55], "Georgia": [3.7, 30.5],
  "Armenia": [2.8, 24], "Syria": [22, 20], "Yemen": [34, 21],
  "Afghanistan": [41, 15], "Nepal": [30, 40], "Cambodia": [16.9, 31],
  "Laos": [7.5, 15], "Mongolia": [3.4, 19], "North Korea": [26, 18],
  "Senegal": [17.7, 31], "Mozambique": [33, 20], "Madagascar": [30, 16],
  "Zimbabwe": [16.3, 35], "Botswana": [2.6, 20], "Namibia": [2.6, 12],
  "Gabon": [2.4, 20], "Eq. Guinea": [1.7, 12], "Congo": [6, 15],
  "Sudan": [48, 30], "S. Sudan": [11, 5], "Somalia": [18, 10],
  "Chad": [18, 13], "Niger": [27, 17], "Mali": [23, 20],
  "Burkina Faso": [23, 20], "Mauritania": [4.9, 10], "Guinea": [14, 21],
  "Sierra Leone": [8.6, 4], "Liberia": [5.3, 4], "Togo": [9, 9],
  "Benin": [13.7, 19], "Malawi": [20.9, 13], "Rwanda": [14, 14],
  "Burundi": [13, 3], "Eritrea": [3.7, 2.5], "Djibouti": [1.1, 3.5],
  "Central African Rep.": [5.7, 2.6], "Lesotho": [2.3, 2], "eSwatini": [1.2, 4.7],
  "Gambia": [2.7, 2.3], "Guinea-Bissau": [2.1, 1.9], "W. Sahara": [0.6, 1],
  "Honduras": [10.5, 34], "El Salvador": [6.3, 34], "Nicaragua": [7, 17],
  "Haiti": [11.7, 20], "Jamaica": [2.8, 19], "Trinidad and Tobago": [1.4, 28],
  "Guyana": [0.8, 16], "Suriname": [0.6, 3.5], "Belize": [0.4, 3],
  "Moldova": [2.6, 17], "Albania": [2.8, 23], "North Macedonia": [1.8, 14],
  "Bosnia and Herz.": [3.2, 28], "Montenegro": [0.62, 7], "Kosovo": [1.8, 10],
  "Iceland": [0.38, 31], "Cyprus": [1.3, 32], "Kyrgyzstan": [7, 12],
  "Tajikistan": [10, 12], "Bhutan": [0.78, 2.9], "Brunei": [0.45, 15],
  "Papua New Guinea": [10.3, 31], "Fiji": [0.93, 5.5], "Solomon Is.": [0.7, 1.6],
  "Vanuatu": [0.33, 1], "Timor-Leste": [1.4, 2], "Palestine": [5.4, 17],
  "Greenland": [0.056, 3.2], "Puerto Rico": [3.2, 117], "New Caledonia": [0.29, 10],
  "Falkland Is.": [0.003, 0.3], "Somaliland": [6, 2.5], "N. Cyprus": [0.4, 4]
};

// სამხედროობის კოეფიციენტი (ჯარი მოსახლეობასთან შედარებით)
var MIL = {
  "North Korea": 4.0, "Eritrea": 3.0, "Israel": 2.3, "Ukraine": 2.4, "Russia": 2.2,
  "South Korea": 1.8, "Iran": 1.6, "Pakistan": 1.6, "Armenia": 1.6, "Azerbaijan": 1.6,
  "United States of America": 1.5, "Turkey": 1.5, "Saudi Arabia": 1.5, "Taiwan": 1.5,
  "Greece": 1.5, "Syria": 1.5, "Vietnam": 1.4, "Poland": 1.4, "Finland": 1.4,
  "Jordan": 1.4, "Algeria": 1.4, "United Arab Emirates": 1.4, "China": 1.3, "Cuba": 1.3,
  "Egypt": 1.2, "India": 1.2, "Morocco": 1.2, "Norway": 1.2, "Kuwait": 1.2,
  "Oman": 1.2, "Qatar": 1.2
};

/* =====================================================
   მსოფლიოს სამხედრო რეიტინგი (1 = ყველაზე ძლიერი)
   (Global Firepower-ის მიახლოებით; შეცვალე რიგი სურვილისამებრ)
   ===================================================== */
var RANK = [
  "United States of America", "Russia", "China", "India", "South Korea",
  "United Kingdom", "Japan", "Turkey", "Pakistan", "Italy",
  "France", "Brazil", "Indonesia", "Germany", "Israel",
  "Iran", "Ukraine", "Spain", "Australia", "Egypt",
  "Poland", "Taiwan", "Vietnam", "Saudi Arabia", "Thailand",
  "Algeria", "Sweden", "Canada", "Greece", "Mexico",
  "Argentina", "Netherlands", "North Korea", "Nigeria", "Colombia",
  "Bangladesh", "Philippines", "Myanmar", "Finland", "Norway",
  "Romania", "Switzerland", "Denmark", "Morocco", "South Africa",
  "Iraq", "Ethiopia", "Malaysia", "Chile", "Peru",
  "United Arab Emirates", "Venezuela", "Czechia", "Portugal", "Belgium",
  "Austria", "Uzbekistan", "Kazakhstan", "Cuba", "Syria",
  "Azerbaijan", "Jordan"
];

var ALIAS = {
  unitedstates: "unitedstatesofamerica", usa: "unitedstatesofamerica",
  russianfederation: "russia", czechrepublic: "czechia", ivorycoast: "cotedivoire",
  macedonia: "northmacedonia", drcongo: "demrepcongo",
  democraticrepublicofthecongo: "demrepcongo", republicofthecongo: "congo",
  swaziland: "eswatini", burma: "myanmar", bosniaandherzegovina: "bosniaandherz",
  centralafricanrepublic: "centralafricanrep", dominicanrepublic: "dominicanrep",
  equatorialguinea: "eqguinea", southsudan: "ssudan", westernsahara: "wsahara",
  solomonislands: "solomonis", falklandislands: "falklandis", timorleste: "timorleste",
  northerncyprus: "ncyprus"
};

function norm(s) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
}
var LOOK = {}, LOOKMIL = {}, RANKIDX = {};
Object.keys(DATA).forEach(function (k) { LOOK[norm(k)] = DATA[k]; });
Object.keys(MIL).forEach(function (k) { LOOKMIL[norm(k)] = MIL[k]; });
RANK.forEach(function (n, i) { RANKIDX[norm(n)] = i + 1; });

// სამხედრო ძალა რეიტინგის მიხედვით (1 = 12000)
function rankPower(r) {
  if (r <= 10) return 12000 * Math.pow(0.93, r - 1);
  if (r <= 40) return 6250 * Math.pow(0.9, r - 10);
  return 265 * Math.pow(0.97, r - 40);
}

// რაკეტები: მარაგი, დაშორება (უჯრებში), საჰაერო თავდაცვა
function deriveMissiles(c) {
  c.msl0 = Math.round(Math.min(400, 4 + c.power0 * 0.02 + c.gdp * 0.01));
  c.mrange = (c.power0 >= 3000 ? 60 : (c.power0 >= 800 ? 36 : 20)) * K;
  c.adef = Math.max(0.1, Math.min(0.75, 0.15 + 0.5 * (1 - Math.exp(-c.gdppc / 25000))));
}

// მოსახლეობა → ჯარის მასა; რეიტინგი → საერთო ძალა; მშპ → ხარისხი/აღდგენა/ფლოტი
function applyStats(c) {
  var key = norm(c.name);
  if (ALIAS[key]) key = ALIAS[key];
  var d = LOOK[key], pop, gdp;
  if (d) { pop = d[0]; gdp = d[1]; }
  else { pop = Math.max(0.2, c.n0 * 0.01 / KK); gdp = pop * 3; }
  c.pop = pop;
  c.gdp = gdp;
  c.gdppc = gdp / pop * 1000;
  var techGdp = 0.5 + 0.75 * (1 - Math.exp(-c.gdppc / 30000));
  c.mil = LOOKMIL[key] || 1;
  var mpop = Math.max(25, 12 * Math.pow(pop, 0.95) * c.mil);
  var rk = RANKIDX[key] || 0;
  c.rank = rk;
  if (rk) {
    var P = rankPower(rk);
    var q = Math.max(0.6, Math.min(2.6, P / mpop));
    c.tech = q;
    c.troops0 = Math.max(25, Math.round(P / q));
    c.power0 = P;
  } else {
    var P2 = mpop * techGdp;
    c.tech = techGdp;
    if (P2 > 120) { c.troops0 = Math.round(120 / techGdp); P2 = 120; }
    else { c.troops0 = Math.round(mpop); }
    c.power0 = P2;
  }
  deriveMissiles(c);
}

// ეკონომიკიდან ავტომატური გადათვლა (რეიტინგის გარეშე)
function autoFromEconomy(c) {
  c.gdppc = c.gdp / Math.max(0.001, c.pop) * 1000;
  var techGdp = 0.5 + 0.75 * (1 - Math.exp(-c.gdppc / 30000));
  var mpop = Math.max(25, 12 * Math.pow(c.pop, 0.95) * c.mil);
  c.tech = techGdp;
  c.troops0 = Math.round(mpop);
  c.power0 = c.troops0 * c.tech;
  deriveMissiles(c);
}

/* ---------- შენახული ცვლილებები ---------- */

function loadCustomAll() {
  try {
    var s = localStorage.getItem(CUSTOM_KEY);
    return s ? JSON.parse(s) : {};
  } catch (e) { return {}; }
}
function saveCustomAll(d) {
  try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(d)); } catch (e) {}
}
function snapDef(c) {
  return { pop: c.pop, gdp: c.gdp, troops0: c.troops0, tech: c.tech, msl0: c.msl0, mrange: c.mrange, adef: c.adef };
}
// შენახვისას დაშორება კილომეტრებშია (გარჩევადობისგან დამოუკიდებელი)
function toSaved(c) {
  return {
    pop: c.pop, gdp: c.gdp, troops0: c.troops0, tech: c.tech, msl0: c.msl0,
    rangeKm: Math.round(c.mrange * 55 / K), adef: c.adef
  };
}
function validOverride(o) {
  return o && isFinite(o.pop) && isFinite(o.gdp) && isFinite(o.troops0) &&
    isFinite(o.tech) && isFinite(o.msl0) && isFinite(o.rangeKm) && isFinite(o.adef);
}
function applyOverride(c, o) {
  c.pop = o.pop;
  c.gdp = o.gdp;
  c.gdppc = c.gdp / Math.max(0.001, c.pop) * 1000;
  c.troops0 = o.troops0;
  c.tech = o.tech;
  c.msl0 = o.msl0;
  c.mrange = o.rangeKm * K / 55;
  c.adef = o.adef;
  c.power0 = c.troops0 * c.tech;
  c.edited = true;
}

function fmtPop(m) {
  if (m >= 1) return (m < 10 ? m.toFixed(1) : Math.round(m)) + "M";
  return Math.round(m * 1000) + "k";
}
function fmtGdp(b) {
  if (b >= 1000) return "$" + (b / 1000).toFixed(1) + "T";
  if (b >= 10) return "$" + Math.round(b) + "B";
  return "$" + b.toFixed(1) + "B";
}
function fmtPow(p) {
  var v = p / 120;
  return v < 10 ? v.toFixed(1) : String(Math.round(v));
}

var land = new Uint8Array(N);
var owner = new Int16Array(N);
var ownerInit = new Int16Array(N);
var stamp = new Int32Array(N), stampN = 0;
var vstamp = new Int32Array(N), vstampN = 0;
var prevArr = new Int32Array(N);
var queue = new Int32Array(N);
var sideArr = new Int8Array(512);
var threat = new Int32Array(512);
var allyCount = new Int16Array(512);
var allyMat = new Uint8Array(512 * 512);
var attMat = new Uint8Array(512 * 512);
var landList = [], countries = [], tg = [], tsrc = [];
var coastCells = [], coastOf = [];

var DR = [-1, -1, -1, 0, 0, 1, 1, 1];
var DC = [-1, 0, 1, -1, 1, -1, 0, 1];

var R8 = Math.round(8 * K);
var NEAR8 = [];
(function () {
  for (var dr = -R8; dr <= R8; dr++) {
    for (var dc = -R8; dc <= R8; dc++) {
      if (dr || dc) NEAR8.push([dr, dc]);
    }
  }
  NEAR8.sort(function (a, b) { return (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]); });
})();

var cv = document.getElementById("map");
var ctx = cv.getContext("2d");
cv.width = Math.round(COLS * CELL);
cv.height = Math.round(ROWS * CELL);
var base = document.createElement("canvas");
base.width = cv.width * SS;
base.height = cv.height * SS;
var bctx = base.getContext("2d");
var dirty = true;

var view = { z: 1, x: 0, y: 0 };
var pdrag = null;

var phase = "setup";          // setup | war | over
var tool = 1;                 // 1..4 = მხარეები, 0 = ნეიტრალური, 9 = რედაქტორი
var paused = false, speed = 1, acc = 0, lastTs = 0;
var hoverK = -1, hoverCells = [];
var flashes = [], frontList = [], pending = [];
var noFront = 0, tickCount = 0, logLines = [];
var lobbyOpen = true;
var activeSides = [false, false, false, false, false];
var edK = -1;

// ფლოტი, რაკეტები და მოკავშირეები
var fleets = [], navalFx = [], arcs = [], shots = [], rockets = [];
var fleetId = 0, bfsBudget = 3, lastAidLog = -99, lastJointLog = -99, lastMslLog = {};

// რეკლამა
var adUnlocked = {};
var adBusy = false, adTimer = null;

function el(id) { return document.getElementById(id) || _stub; }
function rawEl(id) { return document.getElementById(id); }
function setMsg(t) { el("msg").textContent = t; }
function addLog(t) {
  logLines.unshift(t);
  if (logLines.length > 40) logLines.pop();
}

function maxFleets(k) { return Math.min(4, 1 + Math.floor(countries[k].gdp / 1500)); }
function armyCap(c) { return c.troops0 * 1.5 + 20; }

/* ---------- ფერები ---------- */

function colorFor(k, s) {
  var v = (k * 7) % 18;
  if (s >= 1 && s <= NSIDES) return "hsl(" + SIDE_HUE[s] + ",72%," + (36 + v) + "%)";
  return "hsl(" + (40 + (k * 13) % 40) + ",9%," + (28 + v) + "%)";
}

function setSide(k, s) {
  targetsDirty = true;
  countries[k].side = s;
  sideArr[k] = s;
  countries[k].color = colorFor(k, s);
  dirty = true;
}

/* ---------- რუკის ჩატვირთვა ---------- */

function decodeTopo(topo) {
  var obj = topo.objects.countries;
  var hasT = !!topo.transform;
  var sc = hasT ? topo.transform.scale : [1, 1];
  var tr = hasT ? topo.transform.translate : [0, 0];
  var arcsT = topo.arcs.map(function (arc) {
    var x = 0, y = 0;
    return arc.map(function (p) {
      if (hasT) { x += p[0]; y += p[1]; return [x * sc[0] + tr[0], y * sc[1] + tr[1]]; }
      return [p[0], p[1]];
    });
  });
  function arcPts(i) { return i >= 0 ? arcsT[i] : arcsT[~i].slice().reverse(); }
  function ring(idxs) {
    var pts = [];
    idxs.forEach(function (ai) {
      var a = arcPts(ai);
      for (var k = (pts.length ? 1 : 0); k < a.length; k++) pts.push(a[k]);
    });
    return pts;
  }
  var out = [];
  obj.geometries.forEach(function (g) {
    var rings = [];
    if (g.type === "Polygon") {
      g.arcs.forEach(function (r) { rings.push(ring(r)); });
    } else if (g.type === "MultiPolygon") {
      g.arcs.forEach(function (poly) { poly.forEach(function (r) { rings.push(ring(r)); }); });
    }
    out.push({ name: (g.properties && g.properties.name) || ("Country " + out.length), rings: rings });
  });
  return out;
}

// 180° მერიდიანის გადაკვეთის გასწორება
function unwrapRing(ring) {
  var out = [], off = 0, prev = ring[0][0];
  for (var i = 0; i < ring.length; i++) {
    var x = ring[i][0] + off;
    if (x - prev > 180) { off -= 360; x -= 360; }
    else if (x - prev < -180) { off += 360; x += 360; }
    out.push([x, ring[i][1]]);
    prev = x;
  }
  return out;
}

function wrapCopies(rings) {
  var out = [];
  rings.forEach(function (rg) {
    if (!rg.length) return;
    var u = unwrapRing(rg), mn = 1e9, mx = -1e9;
    u.forEach(function (p) {
      if (p[0] < mn) mn = p[0];
      if (p[0] > mx) mx = p[0];
    });
    out.push(u);
    if (mx > 180) out.push(u.map(function (p) { return [p[0] - 360, p[1]]; }));
    if (mn < -180) out.push(u.map(function (p) { return [p[0] + 360, p[1]]; }));
  });
  return out;
}

function rasterize(rings, k) {
  rings = wrapCopies(rings);
  var rows = {};
  rings.forEach(function (rg) {
    for (var a = 0, b = rg.length - 1; a < rg.length; b = a++) {
      var x1 = rg[b][0], y1 = rg[b][1], x2 = rg[a][0], y2 = rg[a][1];
      if (y1 === y2) continue;
      var ylo = Math.min(y1, y2), yhi = Math.max(y1, y2);
      var rMin = Math.floor((LAT1 - yhi) / DL - 0.5) + 1;
      var rMax = Math.floor((LAT1 - ylo) / DL - 0.5);
      if (rMin < 0) rMin = 0;
      if (rMax > ROWS - 1) rMax = ROWS - 1;
      for (var r = rMin; r <= rMax; r++) {
        var lat = LAT1 - (r + 0.5) * DL;
        var x = x1 + (lat - y1) * (x2 - x1) / (y2 - y1);
        if (!rows[r]) rows[r] = [];
        rows[r].push(x);
      }
    }
  });
  var cnt = 0;
  for (var key in rows) {
    var xs = rows[key].sort(function (p, q) { return p - q; });
    var rr = +key;
    for (var m = 0; m + 1 < xs.length; m += 2) {
      var c0 = Math.ceil((xs[m] - LON0) / DL - 0.5);
      var c1 = Math.floor((xs[m + 1] - LON0) / DL - 0.5);
      if (c0 < 0) c0 = 0;
      if (c1 > COLS - 1) c1 = COLS - 1;
      for (var c = c0; c <= c1; c++) {
        var i = rr * COLS + c;
        if (!land[i]) { land[i] = 1; owner[i] = k; cnt++; }
      }
    }
  }
  return cnt;
}

function buildWorld(topo) {
  land.fill(0);
  owner.fill(-1);
  countries = [];
  tg = [];
  tsrc = [];
  var custom = loadCustomAll();

  decodeTopo(topo).forEach(function (f) {
    if (f.name === "Antarctica" || f.name === "Fr. S. Antarctic Lands") return;
    var k = countries.length;
    var cnt = rasterize(f.rings, k);
    if (!cnt) return;
    var c = {
      name: f.name, cells: cnt, n0: cnt, sx: 0, sy: 0, sx0: 0, sy0: 0,
      army: 0, side: 0, alive: true, color: "#777", shield: 0, surge: 0, disrupt: 0,
      pop: 1, gdp: 3, gdppc: 3000, tech: 0.6, mil: 1, troops0: 25, rank: 0, power0: 10,
      msl0: 5, mrange: 20 * K, adef: 0.2, missiles: 0, edited: false, def: null
    };
    applyStats(c);
    c.def = snapDef(c);
    var saved = custom[c.name];
    if (validOverride(saved)) applyOverride(c, saved);
    countries.push(c);
    tg.push([]);
    tsrc.push([]);
  });

  landList = [];
  coastCells = [];
  for (var i = 0; i < N; i++) {
    if (!land[i]) continue;
    landList.push(i);
    var o = owner[i], r = (i / COLS) | 0, c = i - r * COLS;
    countries[o].sx += c;
    countries[o].sy += r;
    var coastal =
      (r > 0 && !land[i - COLS]) || (r < ROWS - 1 && !land[i + COLS]) ||
      (c > 0 && !land[i - 1]) || (c < COLS - 1 && !land[i + 1]);
    if (coastal) coastCells.push(i);
  }
  coastOf = countries.map(function () { return []; });
  countries.forEach(function (c, k) {
    c.sx0 = c.sx;
    c.sy0 = c.sy;
    sideArr[k] = 0;
    c.color = colorFor(k, 0);
  });
  ownerInit.set(owner);
  dirty = true;
}

function loadWorld(i) {
  if (i >= TOPO_URLS.length) {
    el("lobbyMsg").textContent = "⚠ Could not load the world map. Check your internet and reload.";
    return;
  }
  fetch(TOPO_URLS[i])
    .then(function (r) {
      if (!r.ok) throw new Error("bad");
      return r.json();
    })
    .then(function (topo) {
      el("lobbyMsg").textContent = "Building the map…";
      setTimeout(function () {
        buildWorld(topo);
        drawBase();
        dirty = false;
        paintLobbyMap();
        el("btnPlay").disabled = false;
        el("lobbyMsg").textContent = countries.length + " countries ready.";
        updateSideUI();
      }, 30);
    })
    .catch(function () { loadWorld(i + 1); });
}

function paintLobbyMap() {
  var lc = rawEl("lobbyMap");
  if (!lc) return;
  lc.width = cv.width;
  lc.height = cv.height;
  lc.getContext("2d").drawImage(base, 0, 0, lc.width, lc.height);
}

/* ---------- ხატვა: ძირითადი ფენა ---------- */

function edgeSegs(i, bp, cp) {
  var r = (i / COLS) | 0, c = i - r * COLS;
  var x = c * CELL, y = r * CELL, o = owner[i];

  if (c === COLS - 1 || !land[i + 1]) { cp.moveTo(x + CELL, y); cp.lineTo(x + CELL, y + CELL); }
  else if (owner[i + 1] !== o) { bp.moveTo(x + CELL, y); bp.lineTo(x + CELL, y + CELL); }

  if (c === 0 || !land[i - 1]) { cp.moveTo(x, y); cp.lineTo(x, y + CELL); }
  else if (owner[i - 1] !== o) { bp.moveTo(x, y); bp.lineTo(x, y + CELL); }

  if (r === ROWS - 1 || !land[i + COLS]) { cp.moveTo(x, y + CELL); cp.lineTo(x + CELL, y + CELL); }
  else if (owner[i + COLS] !== o) { bp.moveTo(x, y + CELL); bp.lineTo(x + CELL, y + CELL); }

  if (r === 0 || !land[i - COLS]) { cp.moveTo(x, y); cp.lineTo(x + CELL, y); }
  else if (owner[i - COLS] !== o) { bp.moveTo(x, y); bp.lineTo(x + CELL, y); }
}

function strokePaths(g, bp, cp) {
  g.lineWidth = Math.max(0.5, 0.35 * CELL);
  g.strokeStyle = "rgba(0,0,0,0.65)";
  g.stroke(bp);
  g.lineWidth = Math.max(0.4, 0.25 * CELL);
  g.strokeStyle = "rgba(255,255,255,0.28)";
  g.stroke(cp);
}

function drawBase() {
  var g = bctx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#0b2239";
  g.fillRect(0, 0, base.width, base.height);
  g.setTransform(SS, 0, 0, SS, 0, 0);

  var n, i, r, c;
  for (n = 0; n < landList.length; n++) {
    i = landList[n];
    r = (i / COLS) | 0;
    c = i - r * COLS;
    g.fillStyle = countries[owner[i]].color;
    g.fillRect(c * CELL, r * CELL, CELL, CELL);
  }
  var bp = new Path2D(), cp = new Path2D();
  for (n = 0; n < landList.length; n++) edgeSegs(landList[n], bp, cp);
  strokePaths(g, bp, cp);
}

// ცვლილების შემდეგ მხოლოდ შეცვლილი უჯრების გადახატვა
function repaintCells(list) {
  stampN++;
  var set = [];
  for (var a = 0; a < list.length; a++) {
    var t = list[a], r = (t / COLS) | 0, c = t - r * COLS;
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        var rr = r + dr, cc = c + dc;
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
        var j = rr * COLS + cc;
        if (land[j] && stamp[j] !== stampN) { stamp[j] = stampN; set.push(j); }
      }
    }
  }
  var g = bctx;
  g.setTransform(SS, 0, 0, SS, 0, 0);
  var n, i, r2, c2;
  for (n = 0; n < set.length; n++) {
    i = set[n];
    r2 = (i / COLS) | 0;
    c2 = i - r2 * COLS;
    g.fillStyle = countries[owner[i]].color;
    g.fillRect(c2 * CELL, r2 * CELL, CELL, CELL);
  }
  var bp = new Path2D(), cp = new Path2D();
  for (n = 0; n < set.length; n++) edgeSegs(set[n], bp, cp);
  strokePaths(g, bp, cp);
}

/* ---------- ზუმი ---------- */

function clampView() {
  view.z = Math.max(1, Math.min(ZMAX, view.z));
  view.x = Math.min(0, Math.max(cv.width * (1 - view.z), view.x));
  view.y = Math.min(0, Math.max(cv.height * (1 - view.z), view.y));
}

function zoomAt(sx, sy, f) {
  var nz = Math.max(1, Math.min(ZMAX, view.z * f));
  if (nz === view.z) return;
  var wx = (sx - view.x) / view.z, wy = (sy - view.y) / view.z;
  view.z = nz;
  view.x = sx - wx * nz;
  view.y = sy - wy * nz;
  clampView();
}

/* =====================================================
   ფლოტი: ტიპები, შემადგენლობა
   CV = ავიამზიდი, DD = გამანადგურებელი,
   SS = წყალქვეშა ნავი, LS = სადესანტო გემი
   ===================================================== */

var TYPES = ["CV", "DD", "SS", "LS"];
var SHP = { CV: 90, DD: 40, SS: 30, LS: 30 };
var W_SURF = { CV: 2, DD: 1.5, LS: 3, SS: 0 };
var W_TORP = { CV: 3, DD: 2, LS: 2, SS: 0 };
var W_ANY = { CV: 1, DD: 1, LS: 1, SS: 0.3 };
var W_ASW = { SS: 1 };

function composeFleet(B, withLanding) {
  var cv0 = B >= 140 ? Math.min(3, 1 + Math.floor((B - 140) / 220)) : 0;
  var dd = Math.max(1, Math.min(8, Math.floor(B / 45)));
  var ss = B >= 60 ? Math.min(5, Math.floor(B / 70)) : 0;
  var ls = withLanding ? Math.max(1, Math.min(6, Math.floor(B / 55))) : 0;
  var ships = [], i;
  for (i = 0; i < cv0; i++) ships.push({ t: "CV", hp: SHP.CV, max: SHP.CV });
  for (i = 0; i < dd; i++) ships.push({ t: "DD", hp: SHP.DD, max: SHP.DD });
  for (i = 0; i < ss; i++) ships.push({ t: "SS", hp: SHP.SS, max: SHP.SS });
  for (i = 0; i < ls; i++) ships.push({ t: "LS", hp: SHP.LS, max: SHP.LS });
  return ships;
}

function cntType(f, t) {
  var n = 0;
  for (var i = 0; i < f.ships.length; i++) if (f.ships[i].t === t && f.ships[i].hp > 0) n++;
  return n;
}
function fleetHp(f) {
  var h = 0;
  f.ships.forEach(function (s) { if (s.hp > 0) h += s.hp; });
  return h;
}
function fleetMax(f) {
  var h = 0;
  f.ships.forEach(function (s) { h += s.max; });
  return h;
}
function fleetLabel(f) {
  var out = [];
  TYPES.forEach(function (t) {
    var n = cntType(f, t);
    if (n) out.push(t + n);
  });
  return out.join(" ");
}
function lostLabel(lost) {
  var out = [];
  TYPES.forEach(function (t) { if (lost[t]) out.push(t + lost[t]); });
  return out.length ? out.join(" ") : "nothing";
}
function fleetCell(f) { return f.path[f.pi]; }

function troopsNow(f) {
  if (!f.troops0) return 0;
  var hp = 0, mx = 0;
  f.ships.forEach(function (s) {
    if (s.t === "LS") { mx += s.max; if (s.hp > 0) hp += s.hp; }
  });
  return mx ? f.troops0 * hp / mx : 0;
}

function returnFleet(f) {
  var hf = fleetHp(f) / Math.max(1, fleetMax(f));
  countries[f.k].army += Math.round(troopsNow(f) + f.B * 0.5 * hf);
}

function pickShip(f, w) {
  var total = 0, i, s;
  for (i = 0; i < f.ships.length; i++) {
    s = f.ships[i];
    if (s.hp > 0) total += (w[s.t] || 0);
  }
  if (total <= 0) return -1;
  var r = Math.random() * total;
  for (i = 0; i < f.ships.length; i++) {
    s = f.ships[i];
    if (s.hp > 0) {
      r -= (w[s.t] || 0);
      if (r <= 0) return i;
    }
  }
  return -1;
}

function addShot(a, b, kind) {
  var ar = (a / COLS) | 0, ac = a - ar * COLS;
  var br = (b / COLS) | 0, bc = b - br * COLS;
  shots.push({
    x1: (ac + 0.5) * CELL, y1: (ar + 0.5) * CELL,
    x2: (bc + 0.5) * CELL, y2: (br + 0.5) * CELL,
    t: performance.now(), kind: kind
  });
  if (shots.length > 300) shots.splice(0, shots.length - 300);
}

/* ---------- ხატვა: ფლოტი, რაკეტები, რკალები, ეფექტები ---------- */

function drawFleets(now) {
  var lw = 1 / Math.sqrt(view.z);
  for (var n = 0; n < fleets.length; n++) {
    var f = fleets[n];
    var cur = fleetCell(f);
    var r = (cur / COLS) | 0, c = cur - r * COLS;
    var nx = f.path[Math.min(f.pi + 1, f.path.length - 1)];
    var dx = 1, dy = 0;
    if (nx !== cur) {
      var nr = (nx / COLS) | 0;
      dy = nr - r;
      dx = (nx - nr * COLS) - c;
    } else if (f.pi > 0) {
      var pv = f.path[f.pi - 1], pr = (pv / COLS) | 0;
      dy = r - pr;
      dx = c - (pv - pr * COLS);
    }
    if (f.retreat) { dx = -dx; dy = -dy; }
    var x = (c + 0.5) * CELL, y = (r + 0.5) * CELL;
    var sz = (6 + f.ships.length * 0.7) / Math.pow(view.z, 0.55);

    if (f.fight) {
      ctx.beginPath();
      ctx.arc(x, y, sz * (1.5 + 0.3 * Math.sin(now / 90)), 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,120,40,0.9)";
      ctx.lineWidth = 1.5 * lw;
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.beginPath();
    ctx.moveTo(sz, 0);
    ctx.lineTo(-sz * 0.7, sz * 0.6);
    ctx.lineTo(-sz * 0.35, 0);
    ctx.lineTo(-sz * 0.7, -sz * 0.6);
    ctx.closePath();
    ctx.fillStyle = SIDE_COL[f.side] || "#888";
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    if (cntType(f, "CV")) {                       // ავიამზიდი: თეთრი წრე
      ctx.beginPath();
      ctx.arc(sz * 0.05, 0, sz * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
    if (cntType(f, "LS")) {                       // სადესანტო: კვადრატი
      ctx.fillStyle = "#ffd45c";
      ctx.fillRect(-sz * 0.62, -sz * 0.16, sz * 0.3, sz * 0.32);
    }
    if (cntType(f, "SS")) {                       // წყალქვეშა: ბნელი წერტილი
      ctx.beginPath();
      ctx.arc(-sz * 0.25, 0, sz * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = "#0a1a2a";
      ctx.fill();
    }
    ctx.restore();

    var hf = fleetHp(f) / Math.max(1, fleetMax(f));
    var bw = sz * 2, bh = Math.max(1.2 * lw, sz * 0.2);
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(x - bw / 2, y - sz * 1.5, bw, bh);
    ctx.fillStyle = hf > 0.6 ? "#4cc46a" : (hf > 0.3 ? "#e0b030" : "#e04646");
    ctx.fillRect(x - bw / 2, y - sz * 1.5, bw * hf, bh);
  }
}

function drawShots(now) {
  shots = shots.filter(function (s) { return now - s.t < 450; });
  shots.forEach(function (s) {
    var p = (now - s.t) / 450;
    var col = s.kind === "air" ? "255,230,80" :
      (s.kind === "torp" ? "90,200,255" : (s.kind === "asw" ? "150,255,150" : "255,150,60"));
    ctx.strokeStyle = "rgba(" + col + "," + (0.9 * (1 - p)) + ")";
    ctx.lineWidth = (s.kind === "torp" ? 1.8 : 1.2) / Math.sqrt(view.z);
    ctx.setLineDash(s.kind === "air" ? [3, 3] : (s.kind === "asw" ? [1, 3] : []));
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (s.kind === "air") {
      var px = s.x1 + (s.x2 - s.x1) * p, py = s.y1 + (s.y2 - s.y1) * p;
      ctx.beginPath();
      ctx.arc(px, py, 2.2 / Math.sqrt(view.z), 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,240,120," + (1 - p * 0.5) + ")";
      ctx.fill();
    }
  });
}

// რაკეტის ტრაექტორია (რკალი)
function msPoint(m, u) {
  var dx = m.x2 - m.x1, dy = m.y2 - m.y1;
  var len = Math.sqrt(dx * dx + dy * dy);
  var mx = (m.x1 + m.x2) / 2, my = (m.y1 + m.y2) / 2 - len * 0.25;
  var a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
  return { x: a * m.x1 + b * mx + c * m.x2, y: a * m.y1 + b * my + c * m.y2 };
}

function drawRockets(now) {
  rockets = rockets.filter(function (m) { return now - m.t0 < m.dur + 200; });
  var lw = 1.6 / Math.sqrt(view.z);
  rockets.forEach(function (m) {
    var p = (now - m.t0) / m.dur;
    if (p < 0 || p > 1) return;
    if (m.ic && p > 0.62) return;
    var steps = 6, pts = [], i;
    for (i = 0; i <= steps; i++) {
      pts.push(msPoint(m, Math.max(0, p - 0.16 * (1 - i / steps))));
    }
    ctx.lineWidth = lw * 1.8;
    ctx.strokeStyle = "rgba(255,120,40,0.35)";
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.lineWidth = lw;
    ctx.strokeStyle = "rgba(255,230,160,0.95)";
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    var h = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(h.x, h.y, 2.4 / Math.sqrt(view.z), 0, Math.PI * 2);
    ctx.fillStyle = SIDE_COL[m.side] || "#fff";
    ctx.fill();
    ctx.lineWidth = 0.8 / Math.sqrt(view.z);
    ctx.strokeStyle = "#fff";
    ctx.stroke();
  });
}

function drawArcs(now) {
  arcs = arcs.filter(function (a) { return now - a.t < 1600; });
  arcs.forEach(function (a) {
    var A = countries[a.a], B = countries[a.b];
    if (!A.cells || !B.cells) return;
    var x1 = (A.sx / A.cells + 0.5) * CELL, y1 = (A.sy / A.cells + 0.5) * CELL;
    var x2 = (B.sx / B.cells + 0.5) * CELL, y2 = (B.sy / B.cells + 0.5) * CELL;
    var mx = (x1 + x2) / 2;
    var my = (y1 + y2) / 2 - Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) * 0.25;
    var f = (now - a.t) / 1600;
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.6 / Math.sqrt(view.z);
    ctx.strokeStyle = "rgba(90,255,150," + (0.9 * (1 - f)) + ")";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    var px = (1 - f) * (1 - f) * x1 + 2 * (1 - f) * f * mx + f * f * x2;
    var py = (1 - f) * (1 - f) * y1 + 2 * (1 - f) * f * my + f * f * y2;
    ctx.beginPath();
    ctx.arc(px, py, 3 / Math.sqrt(view.z), 0, Math.PI * 2);
    ctx.fillStyle = "rgba(150,255,190," + (1 - f * 0.6) + ")";
    ctx.fill();
  });
}

function drawFx(now) {
  navalFx = navalFx.filter(function (f) { return now - f.t < 700; });
  navalFx.forEach(function (f) {
    var p = (now - f.t) / 700;
    if (p < 0) return;
    ctx.beginPath();
    ctx.arc(f.x, f.y, (2 + f.size * p) / Math.pow(view.z, 0.4), 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(" + f.col + "," + (0.9 * (1 - p)) + ")";
    ctx.lineWidth = 1.6 / Math.sqrt(view.z);
    ctx.stroke();
  });
}

function addFx(cell, col, size) {
  var r = (cell / COLS) | 0, c = cell - r * COLS;
  navalFx.push({ x: (c + 0.5) * CELL, y: (r + 0.5) * CELL, t: performance.now(), col: col, size: size });
  if (navalFx.length > 320) navalFx.splice(0, navalFx.length - 320);
}

/* ---------- ხატვა: დინამიკა ---------- */

function render() {
  if (!landList.length) return;
  if (dirty) { drawBase(); dirty = false; }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#0b2239";
  ctx.fillRect(0, 0, cv.width, cv.height);

  ctx.setTransform(view.z, 0, 0, view.z, view.x, view.y);
  ctx.imageSmoothingEnabled = view.z < 2.5;
  ctx.drawImage(base, 0, 0, cv.width, cv.height);

  var now = performance.now(), n, i, r, c;

  if (phase === "setup" && hoverCells.length) {
    ctx.fillStyle = "rgba(255,255,255,0.30)";
    for (n = 0; n < hoverCells.length; n++) {
      i = hoverCells[n];
      r = (i / COLS) | 0;
      c = i - r * COLS;
      ctx.fillRect(c * CELL, r * CELL, CELL + 0.06, CELL + 0.06);
    }
  }

  if (phase === "war" && frontList.length) {
    ctx.fillStyle = "rgba(255,255,255," + (0.35 + 0.3 * Math.sin(now / 160)) + ")";
    for (n = 0; n < frontList.length; n++) {
      i = frontList[n];
      r = (i / COLS) | 0;
      c = i - r * COLS;
      if (((r + c) & 1) === 0) ctx.fillRect(c * CELL - 0.3, r * CELL - 0.3, CELL + 0.6, CELL + 0.6);
    }
  }

  for (n = 0; n < flashes.length; n++) {
    var age = now - flashes[n].t;
    if (age > 500) continue;
    ctx.fillStyle = "rgba(255,255,255," + (0.9 * (1 - age / 500)) + ")";
    i = flashes[n].i;
    r = (i / COLS) | 0;
    c = i - r * COLS;
    ctx.fillRect(c * CELL - 0.5, r * CELL - 0.5, CELL + 1, CELL + 1);
  }

  drawArcs(now);
  drawShots(now);
  drawRockets(now);
  drawFx(now);
  drawFleets(now);

  // ქვეყნების სახელები (ეკრანის კოორდინატებში)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  var rect = cv.getBoundingClientRect();
  if (rect.width > 0) {
    var scale = cv.width / rect.width;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.font = "bold " + Math.round(10 * scale) + "px Arial";
    for (n = 0; n < countries.length; n++) {
      var ct = countries[n];
      if (!ct.alive || ct.cells < 4 * KK) continue;
      var w = Math.sqrt(ct.cells) * CELL * view.z;
      if (w < (ct.name.length * 2.2 + 10) * scale) continue;
      var x = (ct.sx / ct.cells + 0.5) * CELL * view.z + view.x;
      var y = (ct.sy / ct.cells + 0.5) * CELL * view.z + view.y;
      if (x < 0 || y < 0 || x > cv.width || y > cv.height) continue;
      ctx.lineWidth = 3 * scale;
      ctx.strokeStyle = "rgba(0,0,0,0.85)";
      ctx.strokeText(ct.name, x, y);
      ctx.fillStyle = "#fff";
      ctx.fillText(ct.name, x, y);
    }

    // ფლოტის შემადგენლობა (ახლოს მიზუმებისას)
    if (view.z >= 2.2) {
      ctx.font = "bold " + Math.round(9 * scale) + "px Arial";
      for (n = 0; n < fleets.length; n++) {
        var fl = fleets[n], fc = fleetCell(fl);
        var fr = (fc / COLS) | 0, fcc = fc - fr * COLS;
        var fx = (fcc + 0.5) * CELL * view.z + view.x;
        var fy = (fr + 0.5) * CELL * view.z + view.y + 18 * scale;
        if (fx < 0 || fy < 0 || fx > cv.width || fy > cv.height) continue;
        var txt = fleetLabel(fl) + (fl.retreat ? " ↩" : "");
        ctx.lineWidth = 3 * scale;
        ctx.strokeStyle = "rgba(0,0,0,0.85)";
        ctx.strokeText(txt, fx, fy);
        ctx.fillStyle = SIDE_COL[fl.side] || "#fff";
        ctx.fillText(txt, fx, fy);
      }
    }
  }
}

/* ---------- სიმულაცია: ხმელეთი ---------- */

var targetsDirty = true;

function rebuildTargets() {
  var k, n, i, r, c, d, s, o, oj, so;
  for (k = 0; k < tg.length; k++) { tg[k].length = 0; tsrc[k].length = 0; }
  threat.fill(0);
  allyMat.fill(0);
  attMat.fill(0);
  frontList.length = 0;

  for (n = 0; n < landList.length; n++) {
    i = landList[n];
    o = owner[i];
    so = sideArr[o];
    if (so === 0) continue;
    r = (i / COLS) | 0;
    c = i - r * COLS;
    for (d = 0; d < 8; d++) {
      for (s = 1; s <= REACH; s++) {
        var rr = r + DR[d] * s, cc = c + DC[d] * s;
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) break;
        var j = rr * COLS + cc;
        if (land[j]) {
          oj = owner[j];
          if (oj !== o) {
            var sj = sideArr[oj];
            if (sj === so) {
              allyMat[o * 512 + oj] = 1;               // მოკავშირე მეზობელი
            } else if (sj !== 0) {
              tg[o].push(j);
              tsrc[o].push(i);
              threat[oj]++;
              attMat[oj * 512 + o] = 1;                 // o თავს ესხმის oj-ს
              if (frontList.length < 4000 && (n & 3) === 0) frontList.push(j);
            }
          }
          break;
        }
      }
    }
  }

  for (k = 0; k < countries.length; k++) {
    var cntA = 0;
    if (sideArr[k] !== 0 && countries[k].alive) {
      for (var m = 0; m < countries.length; m++) {
        if (allyMat[k * 512 + m] && countries[m].alive) cntA++;
      }
    }
    allyCount[k] = cntA;
  }
  targetsDirty = false;
}

// რამდენი მოკავშირე უტევს იმავე მტერს ერთდროულად
function coordOf(a, d) {
  var cnt = 0, s = sideArr[a];
  for (var m = 0; m < countries.length; m++) {
    if (m !== a && attMat[d * 512 + m] && sideArr[m] === s && countries[m].alive) cnt++;
  }
  return cnt;
}

function defBonus(dk) {
  var D = countries[dk];
  return (1 + 0.10 * Math.min(4, allyCount[dk])) * (D.shield > 0 ? 1.25 : 1);
}

function rebuildCoast() {
  var k, n, i;
  for (k = 0; k < coastOf.length; k++) coastOf[k].length = 0;
  for (n = 0; n < coastCells.length; n++) {
    i = coastCells[n];
    if (sideArr[owner[i]] !== 0) coastOf[owner[i]].push(i);
  }
}

function conquerSim(k, t) {
  var dk = owner[t], A = countries[k], D = countries[dk];
  var r = (t / COLS) | 0, c = t - r * COLS;
  owner[t] = k;
  targetsDirty = true;
  A.cells++; D.cells--;
  A.sx += c; A.sy += r;
  D.sx -= c; D.sy -= r;
  pending.push(t);
  flashes.push({ i: t, t: performance.now() });
  if (flashes.length > 2500 * KK) flashes.splice(0, flashes.length - 2500 * KK);

  if (D.cells <= 0) {
    D.alive = false;
    D.army = 0;
    addLog("☠ " + D.name + " was eliminated by " + A.name);
  } else if (D.cells === Math.floor(D.n0 / 2)) {
    addLog("⚠ " + D.name + " lost half of its land");
  }
}

/* ---------- სიმულაცია: რაკეტები ---------- */

function jitterEnemyCell(t0, side, rad) {
  var r0 = (t0 / COLS) | 0, c0 = t0 - r0 * COLS;
  rad = Math.max(1, Math.round(rad));
  for (var a = 0; a < 8; a++) {
    var rr = r0 + ((Math.random() * (2 * rad + 1)) | 0) - rad;
    var cc = c0 + ((Math.random() * (2 * rad + 1)) | 0) - rad;
    if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
    var j = rr * COLS + cc;
    if (land[j]) {
      var so = sideArr[owner[j]];
      if (so !== 0 && so !== side && countries[owner[j]].alive) return j;
    }
  }
  return -1;
}

// გაშვების წერტილი: ქვეყნის ყველაზე ახლო სანაპირო (ან ცენტრი)
function launchSite(k, t) {
  var A = countries[k], ports = coastOf[k];
  var cr = Math.max(0, Math.min(ROWS - 1, Math.round(A.sy / Math.max(1, A.cells))));
  var cc = Math.max(0, Math.min(COLS - 1, Math.round(A.sx / Math.max(1, A.cells))));
  var cen = cr * COLS + cc;
  var best = cen, bd = cheb(cen, t);
  for (var n = 0; n < 10 && ports.length; n++) {
    var p = ports[(Math.random() * ports.length) | 0];
    var d = cheb(p, t);
    if (d < bd) { bd = d; best = p; }
  }
  return { cell: best, d: bd };
}

function launchRocket(src, tcell, jitter, ic, side, delay, dur) {
  var sr = (src / COLS) | 0, sc = src - sr * COLS;
  var tr = (tcell / COLS) | 0, tc = tcell - tr * COLS;
  var jr = tr + (jitter ? Math.round((Math.random() * 5 - 2) * K) : 0);
  var jc = tc + (jitter ? Math.round((Math.random() * 5 - 2) * K) : 0);
  var now = performance.now();
  var m = {
    x1: (sc + 0.5) * CELL, y1: (sr + 0.5) * CELL,
    x2: (jc + 0.5) * CELL, y2: (jr + 0.5) * CELL,
    t0: now + delay, dur: dur, ic: ic, side: side
  };
  rockets.push(m);
  if (rockets.length > 260) rockets.splice(0, rockets.length - 260);
  if (ic) {
    var ip = msPoint(m, 0.62);
    navalFx.push({ x: ip.x, y: ip.y, t: m.t0 + dur * 0.62, col: "255,255,255", size: 6 });
  } else {
    navalFx.push({ x: m.x2, y: m.y2, t: m.t0 + dur, col: "255,90,40", size: 12 });
  }
}

function salvoDur(src, t) {
  var sr = (src / COLS) | 0, sc = src - sr * COLS;
  var tr = (t / COLS) | 0, tc = t - tr * COLS;
  var dist = Math.max(1, Math.sqrt((tr - sr) * (tr - sr) + (tc - sc) * (tc - sc)));
  return 500 + dist * 28 / K;
}

// მიწისზედა დარტყმა
function fireSalvo(k, src, t, n) {
  var A = countries[k], dk = owner[t];
  if (dk < 0) return;
  var D = countries[dk];
  if (!D.alive || sideArr[dk] === 0 || sideArr[dk] === sideArr[k]) return;

  var adef = Math.min(0.9, D.adef + 0.05 * Math.min(3, allyCount[dk]));
  var hitsN = 0, icpt = 0, dur = salvoDur(src, t);
  for (var i = 0; i < n; i++) {
    var ic = Math.random() < adef;
    if (ic) icpt++; else hitsN++;
    launchRocket(src, t, true, ic, A.side, i * 90, dur);
  }
  A.missiles = Math.max(0, A.missiles - n);

  var dmg = 0;
  if (hitsN) {
    dmg = hitsN * (2 + 0.004 * D.army) * (0.8 + 0.4 * Math.min(1.5, A.tech));
    D.army = Math.max(0, D.army - dmg);
    D.disrupt = 3;
  }
  if (n >= 3 && tickCount - (lastMslLog[k] === undefined ? -99 : lastMslLog[k]) > 6) {
    lastMslLog[k] = tickCount;
    addLog("🚀 " + A.name + " fired " + n + " missiles at " + D.name + ": " + hitsN + " hit, " +
      icpt + " intercepted (−" + Math.round(dmg) + "k troops)");
  }
}

function missileGround(k, n) {
  var A = countries[k], t = -1, src = -1;
  if (tg[k].length && Math.random() < 0.7) {
    var m = (Math.random() * tg[k].length) | 0;
    var t0 = tg[k][m];
    src = tsrc[k][m];
    t = jitterEnemyCell(t0, sideArr[k], Math.min(A.mrange, 10 * K));
    if (t < 0 || cheb(src, t) > A.mrange) t = t0;
  } else {
    var pool = [];
    for (var i = 0; i < countries.length; i++) {
      if (countries[i].alive && sideArr[i] !== 0 && sideArr[i] !== sideArr[k] && coastOf[i].length) pool.push(i);
    }
    for (var tries = 0; tries < 4 && pool.length; tries++) {
      var dk = pool[(Math.random() * pool.length) | 0];
      var tt = coastOf[dk][(Math.random() * coastOf[dk].length) | 0];
      var ls = launchSite(k, tt);
      if (ls.d <= A.mrange) { t = tt; src = ls.cell; break; }
    }
  }
  if (t < 0 || src < 0) return false;
  fireSalvo(k, src, t, n);
  return true;
}

// გემსაწინააღმდეგო დარტყმა
function missileShip(k, n) {
  var A = countries[k], bestF = -1, bd = 1e9, srcBest = -1;
  for (var i = 0; i < fleets.length; i++) {
    var F = fleets[i];
    if (F.side === A.side || fleetHp(F) <= 0) continue;
    var ls = launchSite(k, fleetCell(F));
    if (ls.d <= Math.min(A.mrange, 30 * K) && ls.d < bd) { bd = ls.d; bestF = i; srcBest = ls.cell; }
  }
  if (bestF < 0) return false;

  var F2 = fleets[bestF], fc = fleetCell(F2), dur = salvoDur(srcBest, fc);
  var adefF = Math.min(0.85, 0.15 + 0.12 * cntType(F2, "DD") + 0.08 * cntType(F2, "CV"));
  var hitsN = 0, icpt = 0;
  for (var j = 0; j < n; j++) {
    var ic = Math.random() < adefF;
    if (ic) icpt++;
    else {
      hitsN++;
      var si = pickShip(F2, W_SURF);
      if (si < 0) si = pickShip(F2, W_ANY);
      if (si >= 0) {
        var sp = F2.ships[si];
        sp.hp -= 28 * (0.8 + 0.4 * Math.random()) * Math.min(1.5, A.tech);
        if (sp.hp <= 0) F2.lost[sp.t]++;
      }
    }
    launchRocket(srcBest, fc, true, ic, A.side, j * 90, dur);
  }
  A.missiles = Math.max(0, A.missiles - n);
  if (n >= 2 && tickCount - (lastMslLog[k] === undefined ? -99 : lastMslLog[k]) > 6) {
    lastMslLog[k] = tickCount;
    addLog("🚀 " + A.name + " anti-ship salvo (" + n + ") at " + countries[F2.k].name + " fleet [" +
      fleetLabel(F2) + "]: " + hitsN + " hit, " + icpt + " intercepted");
  }
  return true;
}

function missileStep() {
  for (var k = 0; k < countries.length; k++) {
    var c = countries[k];
    if (!c.alive || sideArr[k] === 0 || c.missiles < 1) continue;
    var pLaunch = c.missiles > c.msl0 * 0.3 ? 0.10 : 0.05;
    if (Math.random() > pLaunch) continue;
    var salvo = Math.min(Math.floor(c.missiles), 1 + Math.floor(c.missiles / 25) + ((Math.random() * 3) | 0), 14);
    if (salvo < 1) continue;
    var done = false;
    if (fleets.length && Math.random() < 0.4) done = missileShip(k, salvo);
    if (!done) missileGround(k, salvo);
  }
}

/* ---------- სიმულაცია: ფლოტი ---------- */

function waterAdj(i) {
  var r = (i / COLS) | 0, c = i - r * COLS;
  var start = (Math.random() * 8) | 0;
  for (var q = 0; q < 8; q++) {
    var d = (start + q) & 7;
    var rr = r + DR[d], cc = c + DC[d];
    if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
    var j = rr * COLS + cc;
    if (!land[j]) return j;
  }
  return -1;
}

function bfsPath(s, g) {
  if (s === g) return [s];
  vstampN++;
  var qh = 0, qt = 0, found = false;
  queue[qt++] = s;
  vstamp[s] = vstampN;
  prevArr[s] = -1;
  while (qh < qt) {
    var cur = queue[qh++];
    var r = (cur / COLS) | 0, c = cur - r * COLS;
    for (var d = 0; d < 8; d++) {
      var rr = r + DR[d], cc = c + DC[d];
      if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
      var j = rr * COLS + cc;
      if (land[j] || vstamp[j] === vstampN) continue;
      if (DR[d] !== 0 && DC[d] !== 0) {
        if (land[r * COLS + cc] || land[rr * COLS + c]) continue;
      }
      vstamp[j] = vstampN;
      prevArr[j] = cur;
      queue[qt++] = j;
      if (j === g) { found = true; break; }
    }
    if (found) break;
  }
  if (!found) return null;
  var path = [], p = g;
  while (p !== -1) { path.push(p); p = prevArr[p]; }
  path.reverse();
  return path;
}

function cheb(a, b) {
  var ar = (a / COLS) | 0, ac = a - ar * COLS;
  var br = (b / COLS) | 0, bc = b - br * COLS;
  return Math.max(Math.abs(ar - br), Math.abs(ac - bc));
}

function fleetCount(k) {
  var n = 0;
  for (var i = 0; i < fleets.length; i++) if (fleets[i].k === k) n++;
  return n;
}

function spawnFleet(k, goalWater, landTarget, frac) {
  if (bfsBudget <= 0 || goalWater < 0) return false;
  var A = countries[k], ports = coastOf[k];
  if (!ports.length) return false;

  var best = -1, bd = 1e9;
  for (var n = 0; n < 10; n++) {
    var p = ports[(Math.random() * ports.length) | 0];
    var d = cheb(p, goalWater);
    if (d < bd) { bd = d; best = p; }
  }
  var sw = waterAdj(best);
  if (sw < 0) return false;

  // ფლოტის ბიუჯეტი დამოკიდებულია ეკონომიკაზე (მშპ)
  var B = Math.round(Math.min(A.army * 0.10, 40 + A.gdp * 0.03 + A.cells * 0.2 / KK) * frac);
  if (B < 25 || A.army - B < 30) return false;

  bfsBudget--;
  var path = bfsPath(sw, goalWater);
  if (!path) return false;

  A.army -= B;
  var withL = landTarget >= 0;
  var f = {
    id: ++fleetId, k: k, side: A.side, path: path, pi: 0,
    ships: composeFleet(B, withL), troops0: withL ? B * 0.35 : 0, B: B,
    land: landTarget, fight: false, age: 0, resp: -99, retreat: false,
    opp: -1, oppK: -1, lost: { CV: 0, DD: 0, SS: 0, LS: 0 }, label0: ""
  };
  f.label0 = fleetLabel(f);
  fleets.push(f);
  return true;
}

function pickInvasion(k) {
  var side = sideArr[k], pool = [], total = 0;
  for (var i = 0; i < countries.length; i++) {
    if (countries[i].alive && sideArr[i] !== 0 && sideArr[i] !== side && coastOf[i].length) {
      var w = 1 + threat[i] * 0.5 / KK;     // მოკავშირეების მიერ უკვე თავდასხმული ქვეყნები უპირატესია
      pool.push([i, w]);
      total += w;
    }
  }
  if (!pool.length) return null;
  var r = Math.random() * total, dk = pool[0][0];
  for (var q = 0; q < pool.length; q++) {
    r -= pool[q][1];
    if (r <= 0) { dk = pool[q][0]; break; }
  }
  var t = coastOf[dk][(Math.random() * coastOf[dk].length) | 0];
  var gw = waterAdj(t);
  if (gw < 0) return null;
  return { t: t, gw: gw };
}

function navySpawn() {
  if (fleets.length >= MAX_FLEETS) return;
  for (var k = 0; k < countries.length; k++) {
    if (bfsBudget <= 0 || fleets.length >= MAX_FLEETS) return;
    var A = countries[k];
    if (!A.alive || sideArr[k] === 0 || !coastOf[k].length || A.army < 100) continue;
    if (fleetCount(k) >= maxFleets(k)) continue;
    var p = tg[k].length ? 0.015 : 0.08;
    p *= Math.min(2.2, 0.4 + A.gdp / 3000);
    if (Math.random() > p) continue;
    var inv = pickInvasion(k);
    if (!inv) continue;
    spawnFleet(k, inv.gw, inv.t, 0.5 + Math.random() * 0.5);
  }
}

function navyDefend() {
  if (fleets.length >= MAX_FLEETS) return;
  for (var n = 0; n < fleets.length && bfsBudget > 0; n++) {
    var e = fleets[n];
    if (e.land < 0) continue;
    if (tickCount - e.resp < 8) continue;
    var cur = fleetCell(e), cr = (cur / COLS) | 0, cc = cur - cr * COLS;

    var near = -1;
    for (var q = 0; q < NEAR8.length; q++) {
      var rr = cr + NEAR8[q][0], c2 = cc + NEAR8[q][1];
      if (rr < 0 || rr >= ROWS || c2 < 0 || c2 >= COLS) continue;
      var j = rr * COLS + c2;
      if (land[j]) { near = j; break; }
    }
    if (near < 0) continue;
    var vs = sideArr[owner[near]];
    if (vs === 0 || vs === e.side) continue;
    e.resp = tickCount;

    var cands = [];
    for (var k = 0; k < countries.length; k++) {
      if (countries[k].alive && sideArr[k] === vs && coastOf[k].length && countries[k].army > 100) cands.push(k);
    }
    if (!cands.length) continue;
    var bestK = -1, bestD = 1e9;
    for (var t = 0; t < 12; t++) {
      var kk = cands[(Math.random() * cands.length) | 0];
      var port = coastOf[kk][(Math.random() * coastOf[kk].length) | 0];
      var d = cheb(port, cur);
      if (d < bestD) { bestD = d; bestK = kk; }
    }
    if (bestK < 0 || fleetCount(bestK) >= maxFleets(bestK) + 2) continue;
    spawnFleet(bestK, cur, -1, 1);
  }
}

function findEnemyLandNear(cell, side, rad) {
  var r = (cell / COLS) | 0, c = cell - r * COLS;
  for (var q = 0; q < NEAR8.length; q++) {
    var dr = NEAR8[q][0], dc = NEAR8[q][1];
    if (Math.abs(dr) > rad || Math.abs(dc) > rad) continue;
    var rr = r + dr, cc = c + dc;
    if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
    var j = rr * COLS + cc;
    if (land[j]) {
      var so = sideArr[owner[j]];
      if (so !== 0 && so !== side && countries[owner[j]].alive) return j;
    }
  }
  return -1;
}

function landing(f) {
  var A = countries[f.k];
  var gw = fleetCell(f);
  var t = f.land, tgt = -1;
  if (t >= 0 && land[t] && sideArr[owner[t]] !== 0 && sideArr[owner[t]] !== f.side && countries[owner[t]].alive) {
    tgt = t;
  } else {
    tgt = findEnemyLandNear(gw, f.side, Math.round(3 * K));
  }
  var troops = troopsNow(f);
  if (tgt < 0 || troops < 6) { returnFleet(f); return; }

  var tr0 = Math.round(troops);
  var label = fleetLabel(f);
  var ddN = cntType(f, "DD"), cvN = cntType(f, "CV");
  var m = Math.max(1, Math.min(15 * KK, Math.floor(troops / 14 * KK)));
  var tr = (tgt / COLS) | 0, tc = tgt - tr * COLS;
  var cand = [tgt];
  for (var q = 0; q < 24 * KK && q < NEAR8.length; q++) {
    var rr = tr + NEAR8[q][0], cc = tc + NEAR8[q][1];
    if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
    var j = rr * COLS + cc;
    if (land[j] && j !== tgt) {
      var so = sideArr[owner[j]];
      if (so !== 0 && so !== f.side) cand.push(j);
    }
  }

  var gained = 0, firstName = countries[owner[tgt]].name;
  for (var n = 0; n < cand.length && gained < m && troops > 5; n++) {
    var cell = cand[n], dk = owner[cell], D = countries[dk];
    if (!D.alive || sideArr[dk] === 0 || sideArr[dk] === f.side) continue;
    var dB = defBonus(dk);
    // ავიამზიდის საჰაერო საფარი და გამანადგურებლების საარტილერიო მხარდაჭერა
    var ratio = (troops * A.tech * (1 + 0.08 * ddN + 0.10 * cvN)) / (D.army * D.tech * 1.25 * dB + 1);
    var lossA = Math.max(0.3 / KK, 0.0045 * D.army * D.tech / KK);
    var lossD = Math.max(0.3 / KK, 0.003 * troops * A.tech / dB / KK);
    troops = Math.max(0, troops - lossA);
    D.army = Math.max(0, D.army - lossD);
    if (Math.random() < ratio / (ratio + 1)) {
      conquerSim(f.k, cell);
      gained++;
    }
  }

  var hf = fleetHp(f) / Math.max(1, fleetMax(f));
  A.army += Math.round(f.B * 0.5 * hf);

  if (gained) {
    A.army += troops * 0.7;
    addLog("🚢 " + A.name + " [" + label + "] landed " + tr0 + "k troops in " + firstName +
      " (+" + gained + " cells" + (cvN ? ", air cover" : "") + (ddN ? ", " + ddN + " DD fire support" : "") + ")");
    addFx(tgt, "255,255,255", 14);
  } else {
    addLog("✖ " + A.name + " [" + label + "] landing in " + firstName + " was repelled");
    addFx(tgt, "255,70,70", 10);
  }
}

function navyStep() {
  var n = fleets.length;
  if (!n) return;
  var i, j, pr = [], pc = [];
  for (i = 0; i < n; i++) {
    var c0 = fleetCell(fleets[i]);
    pr[i] = (c0 / COLS) | 0;
    pc[i] = c0 - pr[i] * COLS;
    fleets[i].fight = false;
    fleets[i].age++;
  }

  var hits = [];
  function hit(fi, si, d) { if (si >= 0) hits.push({ f: fi, s: si, d: d }); }
  function rnd() { return 0.7 + 0.6 * Math.random(); }

  // საზღვაო ბრძოლა: ავიაცია, არტილერია, ტორპედოები, ASW
  for (i = 0; i < n; i++) {
    var F = fleets[i], bestJ = -1, bd = 99 * K;
    for (j = 0; j < n; j++) {
      if (fleets[j].side === F.side) continue;
      var dd = Math.max(Math.abs(pr[i] - pr[j]), Math.abs(pc[i] - pc[j]));
      if (dd < bd) { bd = dd; bestJ = j; }
    }
    if (bestJ < 0 || bd > 7 * K) continue;

    var G = fleets[bestJ], q = countries[F.k].tech;
    F.fight = true;
    F.opp = G.id;
    F.oppK = G.k;
    var cF = fleetCell(F), cG = fleetCell(G);
    var cvN = cntType(F, "CV"), ddN = cntType(F, "DD"), ssN = cntType(F, "SS");
    var gDD = cntType(G, "DD"), gSS = cntType(G, "SS");

    if (cvN) {
      var aa = Math.max(0.35, 1 - 0.14 * gDD);
      for (var a = 0; a < cvN; a++) hit(bestJ, pickShip(G, W_SURF), 9 * q * aa * rnd());
      addShot(cF, cG, "air");
    }
    if (ddN && bd <= 3 * K) {
      for (var g = 0; g < ddN; g++) hit(bestJ, pickShip(G, W_ANY), 4.5 * q * rnd());
      addShot(cF, cG, "gun");
    }
    if (ssN && bd <= 2 * K && (F.age & 1) === 0) {
      for (var u = 0; u < ssN; u++) hit(bestJ, pickShip(G, W_TORP), 16 * q * rnd());
      addShot(cF, cG, "torp");
    }
    if (ddN && gSS && bd <= 4 * K) {
      var any = false;
      for (var w = 0; w < ddN; w++) {
        if (Math.random() < 0.35) { hit(bestJ, pickShip(G, W_ASW), 14 * q); any = true; }
      }
      if (any) addShot(cF, cG, "asw");
    }
  }

  // სანაპირო არტილერია
  var SR = Math.round(2 * K);
  for (i = 0; i < n; i++) {
    var Fi = fleets[i];
    if (Fi.fight) continue;
    var done = false;
    for (var dr = -SR; dr <= SR && !done; dr++) {
      for (var dc = -SR; dc <= SR && !done; dc++) {
        var rr = pr[i] + dr, cc = pc[i] + dc;
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
        var lc = rr * COLS + cc;
        if (!land[lc]) continue;
        var dk = owner[lc], so = sideArr[dk];
        if (so !== 0 && so !== Fi.side && countries[dk].alive) {
          var Dk = countries[dk];
          var dm = 0.003 * Dk.army * Dk.tech * (Dk.shield > 0 ? 1.2 : 1) + 0.5;
          hit(i, pickShip(Fi, W_ANY), dm * 0.5);
          hit(i, pickShip(Fi, W_SURF), dm * 0.5);
          addShot(lc, fleetCell(Fi), "gun");
          done = true;
        }
      }
    }
  }

  // დანაკარგების გამოყენება
  hits.forEach(function (h) {
    var fl = fleets[h.f], sp = fl.ships[h.s];
    if (sp.hp <= 0) return;
    sp.hp -= h.d;
    if (sp.hp <= 0) {
      fl.lost[sp.t]++;
      addFx(fleetCell(fl), "255,70,70", 9);
    }
  });

  // განადგურებული ფლოტები და უკან დახევა
  var keep = [];
  for (i = 0; i < fleets.length; i++) {
    var X = fleets[i];
    var alive = false;
    for (j = 0; j < X.ships.length; j++) if (X.ships[j].hp > 0) alive = true;

    if (!alive || !countries[X.k].alive) {
      if (countries[X.k].alive && X.B >= 60) {
        var oppLost = "";
        for (j = 0; j < fleets.length; j++) {
          if (fleets[j].id === X.opp) oppLost = " · enemy lost: " + lostLabel(fleets[j].lost);
        }
        addLog("💥 " + countries[X.k].name + " task force [" + X.label0 + "] destroyed" +
          (X.oppK >= 0 ? " by " + countries[X.oppK].name : "") +
          " · lost: " + lostLabel(X.lost) + oppLost);
      }
      addFx(fleetCell(X), "255,70,70", 14);
      continue;
    }

    var hfr = fleetHp(X) / Math.max(1, fleetMax(X));
    if (!X.retreat && hfr < 0.3 && X.fight && Math.random() < 0.35) {
      X.retreat = true;
      if (X.B >= 60) {
        addLog("↩ " + countries[X.k].name + " task force [" + fleetLabel(X) + "] retreats · lost: " + lostLabel(X.lost));
      }
    }
    keep.push(X);
  }
  fleets = keep;

  // გადაადგილება
  var out = [];
  for (i = 0; i < fleets.length; i++) {
    var sh = fleets[i];
    var last = sh.path.length - 1;

    if (sh.retreat) {
      sh.pi = Math.max(0, sh.pi - NAVY_SPEED);
      if (sh.pi === 0) { returnFleet(sh); continue; }
      out.push(sh);
      continue;
    }

    if (!sh.fight && sh.pi < last) {
      sh.pi = Math.min(last, sh.pi + NAVY_SPEED);
    }
    if (sh.pi >= last && !sh.fight) {
      if (sh.land >= 0) {
        landing(sh);
        continue;
      }
      // თავდაცვითი ფლოტი: ეძებს ახლომდებარე მტრის ფლოტს
      if (bfsBudget > 0) {
        var cu = fleetCell(sh), bestE = -1, bdd = 15 * K;
        for (j = 0; j < fleets.length; j++) {
          if (fleets[j].side === sh.side) continue;
          var d2 = cheb(cu, fleetCell(fleets[j]));
          if (d2 < bdd) { bdd = d2; bestE = j; }
        }
        if (bestE >= 0) {
          var np = bfsPath(cu, fleetCell(fleets[bestE]));
          bfsBudget--;
          if (np && np.length > 1) { sh.path = np; sh.pi = 0; }
        }
      }
      if (sh.age > 60) {
        returnFleet(sh);
        continue;
      }
    }
    if (sh.age > 500) {
      returnFleet(sh);
      continue;
    }
    out.push(sh);
  }
  fleets = out;
}

/* ---------- სიმულაცია: მოკავშირეები ---------- */

function aidStep() {
  var now = performance.now();
  for (var s = 1; s <= NSIDES; s++) {
    var needy = [], donors = [], k;
    for (k = 0; k < countries.length; k++) {
      var c = countries[k];
      if (!c.alive || c.side !== s) continue;
      if (threat[k] > 0) needy.push(k);
      else if (c.army > 150) donors.push(k);
    }
    if (!needy.length || !donors.length) continue;
    needy.sort(function (a, b) {
      var sa = threat[a] * (2 - countries[a].army / armyCap(countries[a]));
      var sb = threat[b] * (2 - countries[b].army / armyCap(countries[b]));
      return sb - sa;
    });
    donors.sort(function (a, b) { return countries[b].army - countries[a].army; });

    for (var n = 0; n < Math.min(4, needy.length); n++) {
      var X = countries[needy[n]];
      var yk = donors[Math.min(donors.length - 1, (Math.random() * 3) | 0)];
      var Y = countries[yk];
      var give = Math.min(Y.army * 0.12, 600, armyCap(X) * 1.4 - X.army);
      if (give < 3) continue;
      Y.army -= give;
      X.army += give;
      X.shield = 4;      // დროებითი თავდაცვის ფარი
      X.surge = 4;       // დროებითი შეტევის ზრდა
      arcs.push({ a: yk, b: needy[n], t: now });
      if (tickCount - lastAidLog > 12) {
        addLog("🤝 " + Y.name + " sent " + Math.round(give) + "k troops and air cover to " + X.name);
        lastAidLog = tickCount;
      }
    }
  }
}

/* ---------- სიმულაცია: ერთი ტაქტი ---------- */

function simTick() {
  tickCount++;
  bfsBudget = K > 1 ? 1 : 3;
  if (targetsDirty) rebuildTargets();
  rebuildCoast();

  var total = 0, k;
  for (k = 0; k < tg.length; k++) total += tg[k].length;
  if (total === 0 && fleets.length === 0) {
    noFront++;
    if (noFront >= 12) {
      paused = true;
      updatePauseBtn();
      setMsg("⚠ The sides cannot reach each other (landlocked or no sea route). Choose other countries.");
      return;
    }
  } else {
    noFront = 0;
  }

  var order = [];
  for (k = 0; k < countries.length; k++) {
    if (countries[k].alive && sideArr[k] !== 0 && tg[k].length) order.push(k);
  }
  for (var q = order.length - 1; q > 0; q--) {
    var z = (Math.random() * (q + 1)) | 0, tmp = order[q];
    order[q] = order[z];
    order[z] = tmp;
  }

  order.forEach(function (ak) {
    var A = countries[ak], list = tg[ak];
    var steps = Math.min(6 * KK, KK * (1 + Math.floor(A.army / 600))) + (A.surge > 0 ? 2 * KK : 0);
    for (var s = 0; s < steps; s++) {
      var t = list[(Math.random() * list.length) | 0];
      var dk = owner[t];
      var D = countries[dk];
      if (dk === ak || !D.alive || sideArr[dk] === 0 || sideArr[dk] === sideArr[ak]) continue;

      var coord = coordOf(ak, dk);
      var coordB = 1 + 0.12 * Math.min(3, coord);
      var dB = defBonus(dk);
      if (coord >= 1 && tickCount - lastJointLog > 20) {
        addLog("⚔ Joint offensive: " + A.name + " + " + coord + " ally vs " + D.name);
        lastJointLog = tickCount;
      }

      var ratio = (A.army * A.tech * coordB) / (D.army * D.tech * 1.25 * dB + 1);
      var lossA = Math.max(0.2 / KK, 0.0045 * D.army * D.tech / KK);
      var lossD = Math.max(0.2 / KK, 0.003 * A.army * A.tech / dB / KK);
      A.army = Math.max(0, A.army - lossA);
      D.army = Math.max(0, D.army - lossD);
      if (Math.random() < ratio / (ratio + 1)) conquerSim(ak, t);
    }
  });

  // რაკეტები
  missileStep();

  // ფლოტი
  navySpawn();
  if (tickCount % 2 === 0) navyDefend();
  navyStep();

  // მოკავშირეების დახმარება
  if (tickCount % 2 === 0) aidStep();

  // ჯარის და რაკეტების აღდგენა
  countries.forEach(function (c) {
    if (!c.alive || c.side === 0) return;
    var regen = c.troops0 * 0.004 + c.gdp * 0.0004 + 0.1;
    if (c.disrupt > 0) { regen *= 0.5; c.disrupt--; }
    c.army = Math.min(armyCap(c), c.army + regen);
    c.missiles = Math.min(c.msl0 * 1.5 + 10, c.missiles + c.gdp * 0.00001 + 0.02);
    if (c.shield > 0) c.shield--;
    if (c.surge > 0) c.surge--;
  });

  if (pending.length) {
    repaintCells(pending);
    pending.length = 0;
  }

  // გამარჯვება: დარჩენილი მხოლოდ ერთი მხარე
  var aliveBy = [0, 0, 0, 0, 0];
  countries.forEach(function (c) { if (c.alive && c.side > 0) aliveBy[c.side]++; });
  var live = [];
  for (var sd = 1; sd <= NSIDES; sd++) {
    if (activeSides[sd] && aliveBy[sd] > 0) live.push(sd);
  }
  if (live.length <= 1) endWar(live.length ? live[0] : 0);

  if (tickCount % 3 === 0 || phase !== "war") updateSideUI();
  if (phase === "war") {
    setMsg("War in progress · tick " + tickCount + " · ⚓ " + fleets.length + " fleets · 🚀 " +
      rockets.length + " · " + speed + "x");
  }
}

function endWar(winner) {
  phase = "over";
  fleets = [];
  shots = [];
  rockets = [];
  updateSideUI();
  if (winner) {
    var st = sideStats(winner);
    el("ovTitle").textContent = SIDE_NAME[winner] + " WINS 🏆";
    el("ovTitle").style.color = SIDE_COL[winner];
    el("ovText").textContent = st.n + " countries survive · " + st.cells + " cells · " + tickCount + " ticks";
    addLog("🏆 " + SIDE_NAME[winner] + " won the war");
  } else {
    el("ovTitle").textContent = "NO WINNER";
    el("ovTitle").style.color = "#fff";
    el("ovText").textContent = "All sides were destroyed.";
  }
  el("overlay").classList.remove("hidden");
  updateSideUI();
}

/* ---------- ინტერფეისი ---------- */

function sideStats(s) {
  var n = 0, tot = 0, cells = 0, army = 0;
  countries.forEach(function (c) {
    if (c.side === s) {
      tot++;
      if (c.alive) { n++; cells += c.cells; army += Math.round(c.army); }
    }
  });
  return { n: n, tot: tot, cells: cells, army: army };
}

function listHtml(s) {
  var arr = countries.filter(function (c) { return c.side === s; });
  arr.sort(function (a, b) { return b.cells - a.cells; });
  var fleetsBy = {};
  fleets.forEach(function (fl) { fleetsBy[fl.k] = (fleetsBy[fl.k] || 0) + 1; });
  var html = "";
  arr.slice(0, 60).forEach(function (c) {
    var k = countries.indexOf(c);
    var amt = phase !== "setup" ? Math.round(c.army) : c.troops0;
    html += '<div class="row' + (c.alive ? "" : " dead") + '"><i style="background:' + c.color + '"></i>' +
      "<span>" + c.name + (c.edited ? " ✎" : "") + (fleetsBy[k] ? " ⚓" + fleetsBy[k] : "") +
      "</span><b>" + c.cells + "</b><em>⚔" + amt + "</em></div>";
  });
  return html || '<div class="empty">— none —</div>';
}

function updateSideUI() {
  var st = [], totCells = 0, s;
  for (s = 1; s <= NSIDES; s++) {
    st[s] = sideStats(s);
    if (st[s].tot) totCells += st[s].cells;
  }
  var chips = "", segs = "", lists = "";
  for (s = 1; s <= NSIDES; s++) {
    if (!st[s].tot) continue;
    chips += '<div class="chip" style="border-color:' + SIDE_COL[s] + '"><b style="color:' + SIDE_COL[s] + '">' +
      SIDE_NAME[s] + "</b><span>" + st[s].n + " countries · " + st[s].cells + " cells</span></div>";
    if (totCells) {
      segs += '<div style="background:' + SIDE_COL[s] + ";width:" + (st[s].cells / totCells * 100) + '%"></div>';
    }
    lists += '<h3 style="color:' + SIDE_COL[s] + '">' + SIDE_NAME[s] + '</h3><div class="lst">' + listHtml(s) + "</div>";
  }
  el("chips").innerHTML = chips || '<span class="hint">Choose a tool and click countries to form sides</span>';
  el("balance").innerHTML = segs;
  el("sideLists").innerHTML = lists || '<div class="empty">No sides yet</div>';

  var lh = "";
  logLines.slice(0, 16).forEach(function (t) { lh += "<div>" + t + "</div>"; });
  el("log").innerHTML = lh;
}

function updatePauseBtn() {
  el("btnPause").textContent = paused ? "▶ RESUME" : "⏸ PAUSE";
}

var TOOL_IDS = { 1: "toolA", 2: "toolB", 3: "toolC", 4: "toolD", 0: "toolN", 9: "toolE" };

function setTool(t) {
  tool = t;
  Object.keys(TOOL_IDS).forEach(function (key) {
    el(TOOL_IDS[key]).classList.toggle("on", +key === t);
  });
}

function toolLabel() {
  if (tool === 9) return "edit";
  return tool ? SIDE_NAME[tool] : "Neutral";
}

function setSpeed(s) {
  speed = s;
  [1, 2, 4, 8].forEach(function (v) {
    el("spd" + v).classList.toggle("on", v === s);
  });
}

function showMode() {
  var war = (phase !== "setup");
  el("tools").classList.toggle("hidden", war);
  el("war").classList.toggle("hidden", !war);
}

/* =====================================================
   რეკლამა: ფანჯარა, საკეტები, განბლოკვა
   ===================================================== */

function injectAdStyles() {
  var st = document.createElement("style");
  st.textContent =
    ".adlocked input{opacity:.55;cursor:pointer;background:#13263d!important}" +
    ".adlockbtn{margin-top:4px;padding:5px 8px;font-size:10px;font-weight:700;letter-spacing:1px;" +
    "color:#ffd45c;background:rgba(255,212,92,.1);border:1px dashed rgba(255,212,92,.6);" +
    "border-radius:6px;cursor:pointer}" +
    ".adlockbtn:hover{background:rgba(255,212,92,.25)}" +
    "#adModal{position:fixed;inset:0;z-index:400;display:flex;align-items:center;justify-content:center;" +
    "background:rgba(2,6,12,.88)}" +
    "#adModal.hidden{display:none!important}" +
    ".adbox{width:420px;max-width:92%;padding:18px;background:#0e1b2c;" +
    "border:1px solid rgba(120,170,220,.35);border-radius:14px;text-align:center;color:#fff}" +
    ".adtag{font-size:11px;letter-spacing:4px;color:#9fc4ea;margin-bottom:10px}" +
    "#adSlot{min-height:200px;display:flex;align-items:center;justify-content:center;border-radius:10px;" +
    "background:linear-gradient(135deg,#1c3a5c,#2a1c4a,#1c3a5c);background-size:300% 300%;" +
    "animation:adbg 4s ease infinite}" +
    "@keyframes adbg{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}" +
    ".adfake b{display:block;font-size:20px;letter-spacing:3px;margin-bottom:6px}" +
    ".adfake span{font-size:12px;color:#c8d8ee}" +
    ".adprog{height:8px;margin:14px 0 8px;background:#2a3442;border-radius:6px;overflow:hidden}" +
    "#adBar{height:100%;width:0;background:linear-gradient(90deg,#43c466,#8fe0a0)}" +
    "#adTxt{font-size:13px;color:#ffd45c;font-weight:700;margin-bottom:12px}" +
    ".adbtns{display:flex;gap:8px;justify-content:center}" +
    ".adbtns button{padding:10px 16px;border:none;border-radius:10px;color:#fff;font-weight:700;" +
    "letter-spacing:1px;cursor:pointer}" +
    "#adClaim{background:linear-gradient(135deg,#43c466,#1f8a3d)}" +
    "#adClaim:disabled{opacity:.4;cursor:not-allowed}" +
    "#adCancel{background:linear-gradient(135deg,#3b4a5e,#27323f)}";
  document.head.appendChild(st);
}

function buildAdModal() {
  var m = document.createElement("div");
  m.id = "adModal";
  m.className = "hidden";
  m.innerHTML =
    '<div class="adbox">' +
    '<div class="adtag">ADVERTISEMENT</div>' +
    '<div id="adSlot"><div class="adfake"><b>YOUR AD HERE</b>' +
    "<span>Demo ad: connect your ad network in window.MW_showRewardedAd</span></div></div>" +
    '<div class="adprog"><div id="adBar"></div></div>' +
    '<div id="adTxt">Reward in 5s</div>' +
    '<div class="adbtns"><button id="adClaim" disabled>✔ UNLOCK</button>' +
    '<button id="adCancel">CANCEL</button></div>' +
    "</div>";
  document.body.appendChild(m);
}

// რეკლამის ჩვენება; onReward გამოიძახება, როცა მომხმარებელმა ნახა
function showRewardedAd(onReward) {
  if (!ADS_ENABLED) { onReward(); return; }
  if (adBusy) return;
  adBusy = true;
  var done = false;

  function finish(ok) {
    if (done) return;
    done = true;
    adBusy = false;
    if (adTimer) { clearInterval(adTimer); adTimer = null; }
    var mm = rawEl("adModal");
    if (mm) mm.classList.add("hidden");
    if (ok) onReward();
  }

  // რეალური რეკლამის ქსელი (თუ ჩართე)
  if (typeof window.MW_showRewardedAd === "function") {
    try {
      window.MW_showRewardedAd(function () { finish(true); }, function () { finish(false); });
      return;
    } catch (e) { /* დემო რეკლამა */ }
  }

  // დემო რეკლამა
  var m = rawEl("adModal"), bar = rawEl("adBar"), txt = rawEl("adTxt");
  var claim = rawEl("adClaim"), cancel = rawEl("adCancel");
  if (!m || !bar || !txt || !claim || !cancel) { finish(true); return; }
  claim.disabled = true;
  bar.style.width = "0%";
  txt.textContent = "Reward in " + AD_SECONDS + "s";
  m.classList.remove("hidden");
  var t0 = performance.now(), dur = AD_SECONDS * 1000;
  adTimer = setInterval(function () {
    var el2 = performance.now() - t0;
    if (el2 >= dur) {
      clearInterval(adTimer);
      adTimer = null;
      bar.style.width = "100%";
      txt.textContent = "✔ Reward ready";
      claim.disabled = false;
    } else {
      bar.style.width = (el2 / dur * 100) + "%";
      txt.textContent = "Reward in " + Math.ceil((dur - el2) / 1000) + "s";
    }
  }, 100);
  claim.onclick = function () { finish(true); };
  cancel.onclick = function () { finish(false); };
}

function setLocked(id, locked) {
  var inp = rawEl(id);
  if (!inp) return;
  inp.readOnly = locked;
  var lab = inp.parentNode;
  if (lab && lab.classList) lab.classList.toggle("adlocked", locked);
  var btn = lab && lab.querySelector ? lab.querySelector(".adlockbtn") : null;
  if (btn) btn.style.display = locked ? "" : "none";
}

function requestUnlock(id, cb) {
  if (!ADS_ENABLED || adUnlocked[id]) { if (cb) cb(); return; }
  showRewardedAd(function () {
    adUnlocked[id] = true;
    if (EDIT_FIELDS.indexOf(id) >= 0) {
      setLocked(id, false);
      var inp = rawEl(id);
      if (inp) inp.focus();
    }
    if (cb) cb();
  });
}

function resetLocks() {
  adUnlocked = {};
  EDIT_FIELDS.forEach(function (id) { setLocked(id, ADS_ENABLED); });
}

function initAdUI() {
  injectAdStyles();
  buildAdModal();
  EDIT_FIELDS.forEach(function (id) {
    var inp = rawEl(id);
    if (!inp || !inp.parentNode) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "adlockbtn";
    btn.textContent = "🔒 WATCH AD TO EDIT";
    btn.addEventListener("click", function (e) { e.preventDefault(); requestUnlock(id); });
    inp.parentNode.appendChild(btn);
    inp.addEventListener("mousedown", function (e) {
      if (inp.readOnly) { e.preventDefault(); requestUnlock(id); }
    });
    inp.addEventListener("focus", function () {
      if (inp.readOnly) { inp.blur(); requestUnlock(id); }
    });
  });
  // დაშორება ახლა კილომეტრებშია
  var rl = rawEl("edRange");
  if (rl && rl.parentNode && rl.parentNode.childNodes[0] && rl.parentNode.childNodes[0].nodeType === 3) {
    rl.parentNode.childNodes[0].nodeValue = "Missile range (km)\n";
  }
  resetLocks();
}

/* ---------- ქვეყნის რედაქტორი ---------- */

function openEditor(k) {
  if (phase !== "setup") { setMsg("Edit countries before the war starts."); return; }
  edK = k;
  var c = countries[k];
  el("edTitle").textContent = c.name + (c.edited ? " ✎" : "");
  el("edSide").value = String(c.side);
  el("edPop").value = +c.pop.toFixed(3);
  el("edGdp").value = +c.gdp.toFixed(1);
  el("edArmy").value = c.troops0;
  el("edTech").value = c.tech.toFixed(2);
  el("edMsl").value = c.msl0;
  el("edRange").value = Math.round(c.mrange * 55 / K);
  el("edAdef").value = Math.round(c.adef * 100);
  resetLocks();
  el("editor").classList.remove("hidden");
}

function closeEditor() {
  el("editor").classList.add("hidden");
  edK = -1;
}

function readNum(id) {
  var x = parseFloat(el(id).value);
  return isFinite(x) ? x : null;
}

function applyEditor() {
  if (edK < 0) return;
  var c = countries[edK];
  var pop = readNum("edPop"), gdp = readNum("edGdp"), army = readNum("edArmy");
  var tech = readNum("edTech"), msl = readNum("edMsl"), rng = readNum("edRange"), ad = readNum("edAdef");

  if (pop !== null && pop > 0) c.pop = pop;
  if (gdp !== null && gdp >= 0) c.gdp = gdp;
  c.gdppc = c.gdp / Math.max(0.001, c.pop) * 1000;
  if (army !== null && army >= 0) c.troops0 = Math.round(army);
  if (tech !== null && tech > 0) c.tech = Math.min(4, tech);
  if (msl !== null && msl >= 0) c.msl0 = Math.round(msl);
  if (rng !== null && rng >= 0) c.mrange = rng * K / 55;
  if (ad !== null) c.adef = Math.max(0, Math.min(0.95, ad / 100));
  c.power0 = c.troops0 * c.tech;
  c.edited = true;
  setSide(edK, parseInt(el("edSide").value, 10) || 0);

  var all = loadCustomAll();
  all[c.name] = toSaved(c);
  saveCustomAll(all);

  setMsg(c.name + " updated ✎");
  closeEditor();
  updateSideUI();
}

function autoEditor() {
  if (edK < 0) return;
  var c = countries[edK];
  var pop = readNum("edPop"), gdp = readNum("edGdp");
  if (pop !== null && pop > 0) c.pop = pop;
  if (gdp !== null && gdp >= 0) c.gdp = gdp;
  autoFromEconomy(c);
  el("edArmy").value = c.troops0;
  el("edTech").value = c.tech.toFixed(2);
  el("edMsl").value = c.msl0;
  el("edRange").value = Math.round(c.mrange * 55 / K);
  el("edAdef").value = Math.round(c.adef * 100);
}

function resetEditor() {
  if (edK < 0) return;
  var c = countries[edK];
  var d = c.def;
  c.pop = d.pop;
  c.gdp = d.gdp;
  c.gdppc = c.gdp / Math.max(0.001, c.pop) * 1000;
  c.troops0 = d.troops0;
  c.tech = d.tech;
  c.msl0 = d.msl0;
  c.mrange = d.mrange;
  c.adef = d.adef;
  c.power0 = c.troops0 * c.tech;
  c.edited = false;
  var all = loadCustomAll();
  delete all[c.name];
  saveCustomAll(all);
  openEditor(edK);
  updateSideUI();
}

/* ---------- თამაშის მდგომარეობა ---------- */

function clearSides() {
  countries.forEach(function (c, k) { setSide(k, 0); });
  updateSideUI();
}

function randomSides() {
  clearSides();
  var pool = [];
  countries.forEach(function (c, k) { if (c.cells > 120 * KK) pool.push(k); });
  for (var q = pool.length - 1; q > 0; q--) {
    var z = (Math.random() * (q + 1)) | 0, tmp = pool[q];
    pool[q] = pool[z];
    pool[z] = tmp;
  }
  var ns = 2 + (Math.random() < 0.5 ? 1 : 0);
  for (var n = 0; n < Math.min(12, pool.length); n++) setSide(pool[n], (n % ns) + 1);
  updateSideUI();
  setMsg("Random sides assigned. Adjust them or press START WAR.");
}

function resetToSetup() {
  owner.set(ownerInit);
  countries.forEach(function (c) {
    c.cells = c.n0;
    c.sx = c.sx0;
    c.sy = c.sy0;
    c.alive = true;
    c.army = 0;
    c.missiles = 0;
    c.shield = 0;
    c.surge = 0;
    c.disrupt = 0;
  });
  phase = "setup";
  paused = false;
  acc = 0;
  noFront = 0;
  tickCount = 0;
  flashes = [];
  frontList = [];
  pending = [];
  fleets = [];
  navalFx = [];
  arcs = [];
  shots = [];
  rockets = [];
  lastAidLog = -99;
  lastJointLog = -99;
  lastMslLog = {};
  logLines = [];
  el("overlay").classList.add("hidden");
  updatePauseBtn();
  setSpeed(1);
  showMode();
  dirty = true;
  updateSideUI();
  setMsg("Pick a tool, then click countries on the map.");
}

function startWar() {
  targetsDirty = true;
  var cnt = [0, 0, 0, 0, 0], active = 0, s;
  countries.forEach(function (c) { if (c.side > 0) cnt[c.side]++; });
  for (s = 1; s <= NSIDES; s++) {
    activeSides[s] = cnt[s] > 0;
    if (activeSides[s]) active++;
  }
  if (active < 2) {
    setMsg("Choose countries for at least two different sides.");
    return;
  }
  countries.forEach(function (c) {
    c.army = c.troops0;
    c.missiles = c.msl0;
    c.shield = 0;
    c.surge = 0;
    c.disrupt = 0;
  });
  phase = "war";
  paused = false;
  acc = 0;
  noFront = 0;
  tickCount = 0;
  fleets = [];
  navalFx = [];
  arcs = [];
  shots = [];
  rockets = [];
  lastMslLog = {};
  logLines = [];
  addLog("⚔ The war begins: " + active + " sides");
  updatePauseBtn();
  showMode();
  updateSideUI();
  setMsg("War in progress…");
}

/* ---------- მაუსი ---------- */
/* ---------- MAP INPUT: MOUSE + MOBILE TOUCH ---------- */

cv.style.touchAction = "none";

function canvasPoint(e) {
  var rc = cv.getBoundingClientRect();
  return {
    x: (e.clientX - rc.left) * cv.width / rc.width,
    y: (e.clientY - rc.top) * cv.height / rc.height
  };
}

function cellFromEvent(e) {
  if (!landList.length) return -1;

  var p = canvasPoint(e);
  var x = (p.x - view.x) / view.z;
  var y = (p.y - view.y) / view.z;

  var c = Math.floor(x / CELL);
  var r = Math.floor(y / CELL);

  if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return -1;

  var i = r * COLS + c;
  return land[i] ? i : -1;
}

function setHover(k) {
  if (k === hoverK) return;

  hoverK = k;
  hoverCells = [];

  if (k >= 0 && phase === "setup") {
    for (var n = 0; n < landList.length; n++) {
      if (owner[landList[n]] === k) {
        hoverCells.push(landList[n]);
      }
    }
  }
}

function showTip(e, i) {
  var tip = el("tip");

  if (i < 0) {
    tip.classList.add("hidden");
    return;
  }

  var C = countries[owner[i]];
  var sname = C.side ? SIDE_NAME[C.side] : "Neutral";
  var curMsl = phase === "setup" ? C.msl0 : Math.floor(C.missiles);

  var text =
    "<b>" + C.name + "</b> · " + sname +
    (C.edited ? " ✎" : "") +
    "<br>Population: " + fmtPop(C.pop) +
    " · GDP: " + fmtGdp(C.gdp) +
    "<br>Military rank: " + (C.rank ? "#" + C.rank : "—") +
    " · Power: " + fmtPow(C.power0) +
    "<br>Soldier quality: " + C.tech.toFixed(2) +
    " · Cells: " + C.cells +
    "<br>Missiles: " + curMsl +
    " · Range ~" + Math.round(C.mrange * 55 / K) +
    " km · Air def " + Math.round(C.adef * 100) + "%";

  if (phase !== "setup") {
    text += "<br>Army: " + Math.round(C.army) + "k";
  } else {
    text += "<br>Army: " + C.troops0 + "k<br>Click to " +
      (tool === 9 ? "edit" : "set as " + toolLabel());
  }

  tip.innerHTML = text;
  tip.classList.remove("hidden");

  var box = el("mapBox").getBoundingClientRect();
  var left = e.clientX - box.left + 14;
  var top = e.clientY - box.top + 14;

  if (left > box.width - 260) {
    left = e.clientX - box.left - 260;
  }

  tip.style.left = left + "px";
  tip.style.top = top + "px";
}

function onMapClick(i) {
  if (i < 0 || phase !== "setup") return;

  var k = owner[i];

  if (tool === 9) {
    openEditor(k);
    return;
  }

  setSide(k, tool);
  updateSideUI();

  setMsg(countries[k].name + " → " +
    (tool ? SIDE_NAME[tool] : "Neutral"));
}

/* MOBILE POINTER TRACKING */

var activeMapPointers = Object.create(null);
var mapGesture = null;
var ignoreMapTapUntil = 0;

function mapPointerIds() {
  return Object.keys(activeMapPointers);
}

function startMapPinch() {
  var ids = mapPointerIds();
  if (ids.length < 2) return;

  var a = activeMapPointers[ids[0]];
  var b = activeMapPointers[ids[1]];

  var dx = b.x - a.x;
  var dy = b.y - a.y;

  var rc = cv.getBoundingClientRect();

  var midClientX = (a.x + b.x) / 2;
  var midClientY = (a.y + b.y) / 2;

  var midX = (midClientX - rc.left) * cv.width / rc.width;
  var midY = (midClientY - rc.top) * cv.height / rc.height;

  mapGesture = {
    distance: Math.max(1, Math.sqrt(dx * dx + dy * dy)),
    worldX: (midX - view.x) / view.z,
    worldY: (midY - view.y) / view.z
  };

  pdrag = null;
  el("tip").classList.add("hidden");
}

/* POINTER DOWN */

cv.addEventListener("pointerdown", function (e) {
  if (!landList.length) return;

  activeMapPointers[e.pointerId] = {
    x: e.clientX,
    y: e.clientY
  };

  try {
    cv.setPointerCapture(e.pointerId);
  } catch (err) {}

  if (mapPointerIds().length >= 2) {
    startMapPinch();
    return;
  }

  pdrag = {
    pointerId: e.pointerId,
    pointerType: e.pointerType,
    cx: e.clientX,
    cy: e.clientY,
    vx: view.x,
    vy: view.y,
    moved: false,
    btn: e.button
  };
});

/* POINTER MOVE */

cv.addEventListener("pointermove", function (e) {
  if (activeMapPointers[e.pointerId]) {
    activeMapPointers[e.pointerId].x = e.clientX;
    activeMapPointers[e.pointerId].y = e.clientY;
  }

  /* TWO-FINGER ZOOM */
  if (mapGesture && mapPointerIds().length >= 2) {
    var ids = mapPointerIds();
    var a = activeMapPointers[ids[0]];
    var b = activeMapPointers[ids[1]];

    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var distance = Math.max(1, Math.sqrt(dx * dx + dy * dy));

    var rc = cv.getBoundingClientRect();

    var midClientX = (a.x + b.x) / 2;
    var midClientY = (a.y + b.y) / 2;

    var midX = (midClientX - rc.left) * cv.width / rc.width;
    var midY = (midClientY - rc.top) * cv.height / rc.height;

    var newZoom = mapGesture.distance > 0
      ? view.z * (distance / mapGesture.distance)
      : view.z;

    view.z = Math.max(1, Math.min(ZMAX, newZoom));

    view.x = midX - mapGesture.worldX * view.z;
    view.y = midY - mapGesture.worldY * view.z;

    clampView();

    el("tip").classList.add("hidden");
    return;
  }

  /* ONE-FINGER DRAG */
  if (pdrag && pdrag.pointerId === e.pointerId) {
    var dxp = e.clientX - pdrag.cx;
    var dyp = e.clientY - pdrag.cy;

    var threshold = pdrag.pointerType === "touch" ? 8 : 5;

    if (!pdrag.moved &&
        Math.sqrt(dxp * dxp + dyp * dyp) > threshold) {
      pdrag.moved = true;
    }

    if (pdrag.moved) {
      if (view.z > 1) {
        var rc2 = cv.getBoundingClientRect();

        view.x = pdrag.vx + dxp * cv.width / rc2.width;
        view.y = pdrag.vy + dyp * cv.height / rc2.height;

        clampView();
        el("tip").classList.add("hidden");
      }

      return;
    }
  }

  /* MOUSE HOVER */
  if (e.pointerType !== "touch") {
    var i = cellFromEvent(e);
    showTip(e, i);
    setHover(i >= 0 ? owner[i] : -1);
  }
});

/* POINTER UP */

cv.addEventListener("pointerup", function (e) {
  var wasPinching = !!mapGesture;

  delete activeMapPointers[e.pointerId];

  try {
    cv.releasePointerCapture(e.pointerId);
  } catch (err) {}

  if (wasPinching) {
    mapGesture = null;
    pdrag = null;
    ignoreMapTapUntil = Date.now() + 350;
    return;
  }

  var d = pdrag;

  if (!d || d.pointerId !== e.pointerId) return;

  pdrag = null;

  if (d.moved || Date.now() < ignoreMapTapUntil) return;
  if (d.btn !== 0 && d.pointerType !== "touch") return;

  onMapClick(cellFromEvent(e));
});

/* POINTER CANCEL */

cv.addEventListener("pointercancel", function (e) {
  delete activeMapPointers[e.pointerId];

  pdrag = null;
  mapGesture = null;
  ignoreMapTapUntil = Date.now() + 350;
});

/* POINTER LEAVE */

cv.addEventListener("pointerleave", function () {
  if (mapPointerIds().length) return;

  el("tip").classList.add("hidden");
  setHover(-1);
});

/* MOUSE WHEEL ZOOM */

cv.addEventListener("wheel", function (e) {
  e.preventDefault();

  if (!landList.length) return;

  var p = canvasPoint(e);

  zoomAt(
    p.x,
    p.y,
    e.deltaY < 0 ? 1.25 : 1 / 1.25
  );
}, { passive: false });

cv.addEventListener("contextmenu", function (e) {
  e.preventDefault();
});

cv.addEventListener("pointerdown", function (e) {
  if (!landList.length) return;
  pdrag = { cx: e.clientX, cy: e.clientY, vx: view.x, vy: view.y, moved: false, btn: e.button };
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
});

cv.addEventListener("pointermove", function (e) {
  if (pdrag) {
    var dxp = e.clientX - pdrag.cx, dyp = e.clientY - pdrag.cy;
    if (!pdrag.moved && Math.sqrt(dxp * dxp + dyp * dyp) > 5) pdrag.moved = true;
    if (pdrag.moved) {
      if (view.z > 1) {
        var rc = cv.getBoundingClientRect();
        view.x = pdrag.vx + dxp * cv.width / rc.width;
        view.y = pdrag.vy + dyp * cv.height / rc.height;
        clampView();
        el("tip").classList.add("hidden");
      }
      return;
    }
  }
  var i = cellFromEvent(e);
  showTip(e, i);
  setHover(i >= 0 ? owner[i] : -1);
});

cv.addEventListener("pointerup", function (e) {
  var d = pdrag;
  pdrag = null;
  try { cv.releasePointerCapture(e.pointerId); } catch (err) {}
  if (!d || d.moved || d.btn !== 0) return;
  onMapClick(cellFromEvent(e));
});

cv.addEventListener("pointercancel", function () { pdrag = null; });
cv.addEventListener("pointerleave", function () {
  if (pdrag) return;
  el("tip").classList.add("hidden");
  setHover(-1);
});

cv.addEventListener("wheel", function (e) {
  e.preventDefault();
  if (!landList.length) return;
  var p = canvasPoint(e);
  zoomAt(p.x, p.y, e.deltaY < 0 ? 1.25 : 1 / 1.25);
}, { passive: false });

cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });

/* ---------- მთავარი ციკლი ---------- */

function loop(ts) {
  if (!lastTs) lastTs = ts;
  var dt = ts - lastTs;
  lastTs = ts;
  if (dt > 200) dt = 200;

  if (!lobbyOpen && landList.length) {
    if (phase === "war" && !paused) {
      acc += dt * speed;
      var guard = 0;
      while (acc >= TICK_MS && guard++ < 4) {
        acc -= TICK_MS;
        simTick();
        if (phase !== "war" || paused) break;
      }
      if (acc > TICK_MS * 4) acc = 0;
    }
    render();
  }
  requestAnimationFrame(loop);
}

/* ---------- ღილაკები ---------- */

el("zIn").addEventListener("click", function () { zoomAt(cv.width / 2, cv.height / 2, 1.5); });
el("zOut").addEventListener("click", function () { zoomAt(cv.width / 2, cv.height / 2, 1 / 1.5); });
el("zReset").addEventListener("click", function () { view.z = 1; view.x = 0; view.y = 0; });

el("toolA").addEventListener("click", function () { setTool(1); });
el("toolB").addEventListener("click", function () { setTool(2); });
el("toolC").addEventListener("click", function () { setTool(3); });
el("toolD").addEventListener("click", function () { setTool(4); });
el("toolN").addEventListener("click", function () { setTool(0); });
el("toolE").addEventListener("click", function () { setTool(9); });
el("btnRandom").addEventListener("click", randomSides);
el("btnClear").addEventListener("click", function () { clearSides(); setMsg("All countries are neutral again."); });
el("btnStart").addEventListener("click", startWar);

el("btnPause").addEventListener("click", function () {
  if (phase !== "war") return;
  paused = !paused;
  if (!paused) noFront = 0;
  updatePauseBtn();
});
[1, 2, 4, 8].forEach(function (v) {
  el("spd" + v).addEventListener("click", function () { setSpeed(v); });
});
el("btnRestart").addEventListener("click", resetToSetup);
el("btnAgain").addEventListener("click", resetToSetup);

el("edApply").addEventListener("click", applyEditor);
el("edAuto").addEventListener("click", function () { requestUnlock("auto", autoEditor); });
el("edReset").addEventListener("click", resetEditor);
el("edClose").addEventListener("click", closeEditor);

el("btnMenu").addEventListener("click", function () {
  if (typeof window.MW_CLEAR_COUNTRY_SELECTION === "function") {
    window.MW_CLEAR_COUNTRY_SELECTION();
  }
  lobbyOpen = true;
  el("lobby").classList.remove("hidden");
  el("mainMenu").style.display = "flex";
  el("helpMenu").style.display = "none";
});

el("btnPlay").addEventListener("click", function () {
  lobbyOpen = false;
  el("lobby").classList.add("hidden");
  resetToSetup();
});
el("btnHelp").addEventListener("click", function () {
  el("mainMenu").style.display = "none";
  el("helpMenu").style.display = "flex";
});
el("btnHelpBack").addEventListener("click", function () {
  el("helpMenu").style.display = "none";
  el("mainMenu").style.display = "flex";
});

initAdUI();
showMode();
updateSideUI();
requestAnimationFrame(loop);
loadWorld(0);
/* =====================================================
   SCENARIO SELECTOR PATCH
   ჩასვი ძველი JS-ის ბოლოში, loadWorld(0);-ის ქვემოთ.
   ===================================================== */


 var MW_HISTORICAL_MAPS = {
  1910: "https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_1914.geojson",
  1942: "https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_1938.geojson"
};

var MW_SELECTED_SCENARIO = 2026;
var MW_SCENARIO_MENU = null;

function mwMakeScenarioMenu() {
  if (MW_SCENARIO_MENU) return MW_SCENARIO_MENU;

  var main = rawEl("mainMenu");
  if (!main || !main.parentNode) return null;

  var style = document.createElement("style");
  style.id = "mwScenarioStyles";
 style.textContent =
  "#mwScenarioMenu{display:none;box-sizing:border-box;width:min(440px,92vw);padding:24px;" +
  "border:1px solid rgba(70,230,140,.42);border-radius:18px;" +
  "background:linear-gradient(145deg,rgba(8,48,35,.98),rgba(5,25,24,.98));" +
  "color:#f2fff7;text-align:center;flex-direction:column;gap:13px;" +
  "box-shadow:0 18px 55px rgba(0,0,0,.48),0 0 30px rgba(40,210,120,.16)}" +
  "#mwScenarioMenu .mw-sc-title{font-size:23px;font-weight:900;letter-spacing:3px;" +
  "color:#55f29a;text-shadow:0 0 16px rgba(55,240,140,.25);margin-bottom:4px}" +
  "#mwScenarioMenu .mw-sc-sub{font-size:11px;letter-spacing:2px;color:#a4d9bc;margin-bottom:10px}" +
  "#mwScenarioMenu button{width:100%;padding:14px 16px;border:1px solid rgba(100,255,160,.28);" +
  "border-radius:11px;background:linear-gradient(135deg,#20bd70,#087b4c);color:#fff;" +
  "font-weight:900;letter-spacing:1.5px;cursor:pointer;" +
  "box-shadow:0 5px 16px rgba(0,180,90,.16);transition:all .18s}" +
  "#mwScenarioMenu button:hover{filter:brightness(1.2);transform:translateY(-2px);" +
  "box-shadow:0 8px 22px rgba(0,220,110,.28)}" +
  "#mwScenarioMenu button:disabled{opacity:.55;cursor:wait;transform:none}" +
  "#mwScenarioMenu .mw-sc-back{background:linear-gradient(135deg,#263e35,#172b27);" +
  "border-color:rgba(150,210,170,.2);color:#c9e8d5;box-shadow:none}" +
  "#mwScenarioStatus{min-height:18px;font-size:12px;color:#a4f5be;font-weight:700}";

  document.head.appendChild(style);

  var box = document.createElement("div");
  box.id = "mwScenarioMenu";
  box.innerHTML =
    '<div class="mw-sc-title">CHOOSE SCENARIO</div>' +
    '<div class="mw-sc-sub">SELECT THE WORLD MAP ERA</div>' +
    '<button type="button" data-scenario="1910">1910</button>' +
    '<button type="button" data-scenario="1942">1942</button>' +
    '<button type="button" data-scenario="2026">2026</button>' +
    '<div id="mwScenarioStatus"></div>' +
    '<button type="button" class="mw-sc-back" id="mwScenarioBack">BACK</button>';

  main.parentNode.insertBefore(box, main.nextSibling);

  box.querySelectorAll("button[data-scenario]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      mwChooseScenario(parseInt(btn.getAttribute("data-scenario"), 10));
    });
  });

  box.querySelector("#mwScenarioBack").addEventListener("click", function () {
    box.style.display = "none";
    main.style.display = "flex";

    var lm = rawEl("lobbyMsg");
    if (lm) lm.textContent = countries.length + " countries ready.";
  });

  MW_SCENARIO_MENU = box;
  return box;
}

function mwScenarioStatus(message) {
  var s = rawEl("mwScenarioStatus");
  if (s) s.textContent = message || "";

  var lm = rawEl("lobbyMsg");
  if (lm && message) lm.textContent = message;
}

function mwSetScenarioButtonsDisabled(disabled) {
  if (!MW_SCENARIO_MENU) return;

  MW_SCENARIO_MENU.querySelectorAll("button[data-scenario]").forEach(function (b) {
    b.disabled = !!disabled;
  });

  var back = rawEl("mwScenarioBack");
  if (back) back.disabled = !!disabled;
}

function mwEnterSelectedScenario() {
  if (MW_SCENARIO_MENU) MW_SCENARIO_MENU.style.display = "none";

  var main = rawEl("mainMenu");
  if (main) main.style.display = "none";

  var help = rawEl("helpMenu");
  if (help) help.style.display = "none";

  lobbyOpen = false;
  el("lobby").classList.add("hidden");
  resetToSetup();
}

function mwDecodeHistoricalGeoJSON(data) {
  var out = [];

  (data.features || []).forEach(function (feature) {
    if (!feature || !feature.geometry) return;

    var geom = feature.geometry;
    var props = feature.properties || {};
    var name = props.NAME || props.name || props.ADMIN || props.NAME_EN;

    if (!name) return;

    var rings = [];

    if (geom.type === "Polygon") {
      (geom.coordinates || []).forEach(function (ring) {
        rings.push(ring);
      });
    } else if (geom.type === "MultiPolygon") {
      (geom.coordinates || []).forEach(function (poly) {
        (poly || []).forEach(function (ring) {
          rings.push(ring);
        });
      });
    } else {
      return;
    }

    if (!rings.length) return;

    // SUBJECTO identifies the authority controlling a historical region.
    var controller = props.SUBJECTO || "";

    if (norm(String(controller)) === norm(String(name))) {
      controller = "";
    }

    out.push({
      name: String(name),
      rings: rings,
      controllerName: String(controller || "")
    });
  });

  return out;
}

var MW_HIST_CONTROLLER_ALIASES = {
  britain: "unitedkingdom",
  greatbritain: "unitedkingdom",
  british: "unitedkingdom",
  britishempire: "unitedkingdom",
  unitedkingdomofgreatbritainandireland: "unitedkingdom",
  uk: "unitedkingdom",
  unitedstates: "unitedstatesofamerica",
  usa: "unitedstatesofamerica",
  empireofjapan: "japan",
  japaneseempire: "japan",
  japan: "empireofjapan",
  russianempire: "russia",
  ussr: "sovietunion",
  sovietunion: "ussr"
};

function mwResolveController(name, byName) {
  if (!name) return -1;

  var key = norm(String(name));

  if (byName[key] !== undefined) {
    return byName[key];
  }

  var alias = MW_HIST_CONTROLLER_ALIASES[key];

  if (alias && byName[alias] !== undefined) {
    return byName[alias];
  }

  return -1;
}

function mwBuildHistoricalWorld(data) {
  land.fill(0);
  owner.fill(-1);

  countries = [];
  tg = [];
  tsrc = [];

  var custom = loadCustomAll();
  var feats = mwDecodeHistoricalGeoJSON(data);

  feats.forEach(function (f) {
    if (countries.length >= 500) return;

    if (
      f.name === "Antarctica" ||
      f.name === "Fr. S. Antarctic Lands"
    ) return;

    var k = countries.length;
    var cnt = rasterize(f.rings, k);

    if (!cnt) return;

    var c = {
      name: f.name,
      controllerName: f.controllerName || "",
      controllerIndex: -1,

      cells: cnt,
      n0: cnt,
      sx: 0,
      sy: 0,
      sx0: 0,
      sy0: 0,

      army: 0,
      side: 0,
      alive: true,
      color: "#777",
      shield: 0,
      surge: 0,
      disrupt: 0,

      pop: 1,
      gdp: 3,
      gdppc: 3000,
      tech: 0.6,
      mil: 1,
      troops0: 25,
      rank: 0,
      power0: 10,

      msl0: 5,
      mrange: 20 * K,
      adef: 0.2,
      missiles: 0,
      edited: false,
      def: null
    };

    applyStats(c);
    c.def = snapDef(c);

    var saved = custom[c.name];
    if (validOverride(saved)) {
      applyOverride(c, saved);
    }

    countries.push(c);
    tg.push([]);
    tsrc.push([]);
  });

  // მოძებნე მთავარი ქვეყნები.
  var byName = Object.create(null);

  countries.forEach(function (c, k) {
    byName[norm(c.name)] = k;
  });

  // თითოეულ დამოკიდებულ რეგიონს მიაბი მაკონტროლებელი ქვეყანა.
  countries.forEach(function (c, k) {
    var controller = mwResolveController(c.controllerName, byName);

    if (controller >= 0 && controller !== k) {
      c.controllerIndex = controller;
    }
  });

  landList = [];
  coastCells = [];

  for (var i = 0; i < N; i++) {
    if (!land[i]) continue;

    landList.push(i);

    var o = owner[i];
    var r = (i / COLS) | 0;
    var col = i - r * COLS;

    countries[o].sx += col;
    countries[o].sy += r;

    var coastal =
      (r > 0 && !land[i - COLS]) ||
      (r < ROWS - 1 && !land[i + COLS]) ||
      (col > 0 && !land[i - 1]) ||
      (col < COLS - 1 && !land[i + 1]);

    if (coastal) coastCells.push(i);
  }

  coastOf = countries.map(function () {
    return [];
  });

  countries.forEach(function (c, k) {
    c.sx0 = c.sx;
    c.sy0 = c.sy;

    sideArr[k] = 0;
    c.color = colorFor(k, 0);
  });

  ownerInit.set(owner);
  dirty = true;
}

// პუპეტის არჩევისას ავტომატურად აირჩევა მთავარი ქვეყანა.
// მთავარი ქვეყნის არჩევისას მასთან დაკავშირებული რეგიონებიც მიჰყვება.
setSide = function (k, s) {
  if (!countries[k]) return;

  var controller = countries[k].controllerIndex;

  if (controller !== undefined && controller >= 0) {
    k = controller;
  }

  function applyOne(index) {
    countries[index].side = s;
    sideArr[index] = s;
    countries[index].color = colorFor(index, s);
  }

  applyOne(k);

  countries.forEach(function (c, index) {
    if (c.controllerIndex === k) {
      applyOne(index);
    }
  });

  dirty = true;
};

function mwLoadHistoricalScenario(year) {
  var url = MW_HISTORICAL_MAPS[year];
  if (!url) return;

  mwSetScenarioButtonsDisabled(true);
  mwScenarioStatus("Loading " + year + " historical map...");

  fetch(url)
    .then(function (response) {
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }

      return response.json();
    })
    .then(function (data) {
      if (!data || !Array.isArray(data.features) || !data.features.length) {
        throw new Error("Historical map data is empty");
      }

      setTimeout(function () {
        try {
          mwBuildHistoricalWorld(data);

          MW_SELECTED_SCENARIO = year;

          drawBase();
          dirty = false;
          paintLobbyMap();

          mwScenarioStatus(
            "Loaded " + countries.length + " historical regions."
          );

          mwEnterSelectedScenario();

        } catch (err) {
          console.error("Historical map build failed:", err);

          mwScenarioStatus(
            "Could not build the historical map: " + err.message
          );

          mwSetScenarioButtonsDisabled(false);
        }
      }, 30);
    })
    .catch(function (err) {
      console.error("Historical map loading failed:", err);

      mwScenarioStatus(
        "Could not load the historical map. Check your internet and try again."
      );

      mwSetScenarioButtonsDisabled(false);
    });
}

function mwLoadModernScenario(index) {
  if (index >= TOPO_URLS.length) {
    mwScenarioStatus(
      "Could not load the modern world map. Check your internet and try again."
    );

    mwSetScenarioButtonsDisabled(false);
    return;
  }

  fetch(TOPO_URLS[index])
    .then(function (response) {
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }

      return response.json();
    })
    .then(function (topo) {
      setTimeout(function () {
        try {
          // Uses the original modern TopoJSON world-map builder.
          buildWorld(topo);

          MW_SELECTED_SCENARIO = 2026;

          drawBase();
          dirty = false;
          paintLobbyMap();

          mwScenarioStatus(
            "Modern map loaded: " + countries.length + " countries."
          );

          mwEnterSelectedScenario();

        } catch (err) {
          console.error("Modern map build failed:", err);

          mwScenarioStatus("Could not build the modern world map.");
          mwSetScenarioButtonsDisabled(false);
        }
      }, 30);
    })
    .catch(function () {
      mwLoadModernScenario(index + 1);
    });
}

function mwChooseScenario(year) {
  if (year === 1910 || year === 1942) {
    mwLoadHistoricalScenario(year);
  } else if (year === 2026) {
    mwSetScenarioButtonsDisabled(true);
    mwScenarioStatus("Loading modern world map...");
    mwLoadModernScenario(0);
  }
}

// ძველი ღილაკის დიზაინი რჩება; იცვლება მხოლოდ მისი click ფუნქცია.
function mwReplaceClickHandler(id, handler) {
  var oldButton = rawEl(id);

  if (!oldButton || !oldButton.parentNode) {
    return null;
  }

  var newButton = oldButton.cloneNode(true);
  oldButton.parentNode.replaceChild(newButton, oldButton);

  newButton.addEventListener("click", handler);
  return newButton;
}

mwMakeScenarioMenu();

mwReplaceClickHandler("btnPlay", function () {
  lobbyOpen = true;

  el("lobby").classList.remove("hidden");

  var main = rawEl("mainMenu");
  if (main) main.style.display = "none";

  var help = rawEl("helpMenu");
  if (help) help.style.display = "none";

  if (MW_SCENARIO_MENU) {
    MW_SCENARIO_MENU.style.display = "flex";
  }

  mwScenarioStatus("Choose a scenario.");
  mwSetScenarioButtonsDisabled(false);
});

// Random sides აირჩევს მთავარ ქვეყნებს.
// მათზე დამოკიდებული რეგიონები იმავე მხარეს გადავლენ.
mwReplaceClickHandler("btnRandom", function () {
  clearSides();

  var pool = [];

  countries.forEach(function (c, k) {
    if (
      (c.controllerIndex === undefined || c.controllerIndex < 0) &&
      c.cells > 120 * KK
    ) {
      pool.push(k);
    }
  });

  for (var q = pool.length - 1; q > 0; q--) {
    var z = (Math.random() * (q + 1)) | 0;
    var tmp = pool[q];

    pool[q] = pool[z];
    pool[z] = tmp;
  }

  var ns = 2 + (Math.random() < 0.5 ? 1 : 0);

  for (var n = 0; n < Math.min(12, pool.length); n++) {
    setSide(pool[n], (n % ns) + 1);
  }

  updateSideUI();

  setMsg(
    "Random sides assigned. Dependent regions follow their controlling country."
  );
});
/* ==========================================
   HISTORICAL MILITARY BALANCE FIX — 1942
   ========================================== */

var MW_HISTORICAL_YEAR = 2026;

// ძველი სტატისტიკის ფუნქციის შენახვა
var MW_originalApplyStats = applyStats;

applyStats = function (c) {
  MW_originalApplyStats(c);

  if (MW_HISTORICAL_YEAR !== 1942) return;

  var name = norm(c.name);

  var isUSSR = [
    "ussr",
    "sovietunion",
    "unionofsovietsocialistrepublics",
    "sovietunionussr",
    "russia"
  ].indexOf(name) !== -1;

  var isPoland = name === "poland";

  if (isUSSR) {
    c.pop = 190;
    c.gdp = 500;
    c.gdppc = c.gdp / c.pop * 1000;
    c.mil = 2.0;

    c.rank = 1;
    c.troops0 = 9000;
    c.tech = 1.75;
    c.power0 = c.troops0 * c.tech;

    deriveMissiles(c);
  }

  if (isPoland) {
    c.pop = 35;
    c.gdp = 100;
    c.gdppc = c.gdp / c.pop * 1000;
    c.mil = 1.0;

    c.rank = 15;
    c.troops0 = 1100;
    c.tech = 1.05;
    c.power0 = c.troops0 * c.tech;

    deriveMissiles(c);
  }
};

// ისტორიული სცენარის არჩევისას წელი წინასწარ მიეთითოს
var MW_oldHistoricalLoader = mwLoadHistoricalScenario;

mwLoadHistoricalScenario = function (year) {
  MW_HISTORICAL_YEAR = year;
  MW_oldHistoricalLoader(year);
};

// თანამედროვე რუკაზე ისტორიული ბალანსი არ გამოიყენება
var MW_oldModernLoader = mwLoadModernScenario;

mwLoadModernScenario = function (index) {
  MW_HISTORICAL_YEAR = 2026;
  MW_oldModernLoader(index);
};
/* =====================================================
   MEDIEVAL SCENARIOS UPDATE
   1092 SELJUK
   1121 DIDGORI
   1259 MONGOL
   1683 OTTOMAN
   ===================================================== */

var MW_MEDIEVAL_ACTIVE = false;
var MW_MEDIEVAL_YEAR = 2026;

if (typeof MW_HISTORICAL_YEAR === "undefined") {
  var MW_HISTORICAL_YEAR = 2026;
}

/* ---------- HISTORICAL MAP DATA ---------- */

MW_HISTORICAL_MAPS = {
  1092: "https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_1100.geojson",
  1121: "https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_1100.geojson",
  1259: "https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_1279.geojson",
  1683: "https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_1700.geojson",

  1910: "https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_1914.geojson",
  1942: "https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_1938.geojson"
};

/* ---------- SCENARIO BUTTONS ---------- */

if (!MW_SCENARIO_MENU && typeof mwMakeScenarioMenu === "function") {
  MW_SCENARIO_MENU = mwMakeScenarioMenu();
}

if (MW_SCENARIO_MENU) {
  var medievalButtons = [
    [1092, "1092 — SELJUK EMPIRE"],
    [1121, "1121 — BATTLE OF DIDGORI"],
    [1259, "1259 — MONGOL EMPIRE"],
    [1683, "1683 — OTTOMAN EMPIRE"]
  ];

  var firstButton = MW_SCENARIO_MENU.querySelector(
    'button[data-scenario="1910"]'
  );

  medievalButtons.forEach(function (item) {
    var year = item[0];

    if (MW_SCENARIO_MENU.querySelector(
      'button[data-scenario="' + year + '"]'
    )) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("data-scenario", String(year));
    btn.textContent = item[1];

    btn.addEventListener("click", function () {
      mwChooseScenario(year);
    });

    if (firstButton) {
      MW_SCENARIO_MENU.insertBefore(btn, firstButton);
    } else {
      MW_SCENARIO_MENU.appendChild(btn);
    }
  });
}

/* ---------- MEDIEVAL COUNTRY PRESETS ---------- */

var MW_MEDIEVAL_PRESETS = {
  default: {
    army: 250,
    organization: 1.0,
    morale: 65,
    command: 60,
    treasury: 100,
    food: 85,
    trade: 45,
    agriculture: 55
  },

  seljuk: {
    army: 1300,
    organization: 1.15,
    morale: 78,
    command: 76,
    treasury: 180,
    food: 130,
    trade: 78,
    agriculture: 75
  },

  georgia: {
    army: 600,
    organization: 2.0,
    morale: 95,
    command: 95,
    treasury: 115,
    food: 90,
    trade: 65,
    agriculture: 70
  },

  mongol: {
    army: 1000,
    organization: 1.35,
    morale: 85,
    command: 84,
    treasury: 150,
    food: 110,
    trade: 70,
    agriculture: 60
  },

  ottoman: {
    army: 1200,
    organization: 1.2,
    morale: 80,
    command: 78,
    treasury: 180,
    food: 130,
    trade: 75,
    agriculture: 80
  }
};

function mwMedievalPresetFor(c) {
  var n = norm(c.name);

  if (MW_MEDIEVAL_YEAR === 1121) {
    if (
      n === "kingdomofgeorgia" ||
      n === "georgia"
    ) return MW_MEDIEVAL_PRESETS.georgia;

    if (
      n === "seljukempire" ||
      n === "emirateoftiflis"
    ) return MW_MEDIEVAL_PRESETS.seljuk;
  }

  if (n === "seljukempire") {
    return MW_MEDIEVAL_PRESETS.seljuk;
  }

  if (
    n === "greatkhanate" ||
    n === "ilkhanate" ||
    n === "chagataikhanate" ||
    n === "khanateofthegoldenhorde" ||
    n === "mongolempire"
  ) {
    return MW_MEDIEVAL_PRESETS.mongol;
  }

  if (n === "ottomanempire") {
    return MW_MEDIEVAL_PRESETS.ottoman;
  }

  return MW_MEDIEVAL_PRESETS.default;
}

function mwUpdateMedievalQuality(c) {
  c.tech = c.organization *
    (0.55 + c.command / 200 + c.morale / 300);

  c.tech = Math.max(0.5, Math.min(3, c.tech));
  c.power0 = c.troops0 * c.tech;
}

/* ---------- REMOVE MODERN STATS ---------- */

var MW_previousApplyStats = applyStats;

applyStats = function (c) {
  MW_previousApplyStats(c);

  if (!MW_MEDIEVAL_ACTIVE) return;

  var p = mwMedievalPresetFor(c);

  // Medieval scenarios do not use modern population or GDP.
  c.pop = 0;
  c.gdp = 0;
  c.gdppc = 0;
  c.rank = 0;
  c.mil = 1;

  // Fixed abstract game values, not calculated from map size.
  c.troops0 = p.army;
  c.organization = p.organization;
  c.morale = p.morale;
  c.command = p.command;

  c.treasury = p.treasury;
  c.food = p.food;
  c.trade = p.trade;
  c.agriculture = p.agriculture;

  c.msl0 = 0;
  c.mrange = 0;
  c.adef = 0;
  c.missiles = 0;

  mwUpdateMedievalQuality(c);

  c._mwInitial = {
    treasury: c.treasury,
    food: c.food,
    morale: c.morale
  };
};

/* ---------- PRESET HISTORICAL SIDES ---------- */

function mwAssignNames(names, side) {
  var wanted = names.map(norm);

  countries.forEach(function (c, k) {
    if (wanted.indexOf(norm(c.name)) >= 0) {
      setSide(k, side);
    }
  });
}


 function mwPrepareScenarioSides() {
  if (!MW_MEDIEVAL_ACTIVE) return;

  if (MW_MEDIEVAL_YEAR === 1092) {
    mwAssignNames(["Seljuk Empire"], 1);
  }

  if (MW_MEDIEVAL_YEAR === 1121) {
    mwAssignNames(["Kingdom of Georgia", "Georgia"], 1);
    mwAssignNames(["Seljuk Empire", "Emirate of Tiflis"], 2);
  }

  if (MW_MEDIEVAL_YEAR === 1259) {
    mwAssignNames([
      "Great Khanate",
      "Ilkhanate",
      "Chagatai Khanate",
      "Khanate of the Golden Horde",
      "Mongol Empire"
    ], 1);
  }

  if (MW_MEDIEVAL_YEAR === 1683) {
    mwAssignNames(["Ottoman Empire"], 1);
  }

  updateSideUI();
}
/* ---------- CONNECT MEDIEVAL MODE TO MAP BUILDER ---------- */

var MW_previousHistoricalBuilder = mwBuildHistoricalWorld;

mwBuildHistoricalWorld = function (data) {
  MW_previousHistoricalBuilder(data);

  if (MW_MEDIEVAL_ACTIVE) {
    mwPrepareScenarioSides();
  }
};

/* ---------- MEDIEVAL ECONOMY ---------- */

function mwResetMedievalEconomy() {
  if (!MW_MEDIEVAL_ACTIVE) return;

  countries.forEach(function (c) {
    if (!c._mwInitial) return;

    c.treasury = c._mwInitial.treasury;
    c.food = c._mwInitial.food;
    c.morale = c._mwInitial.morale;

    c.missiles = 0;
    c.msl0 = 0;

    mwUpdateMedievalQuality(c);
  });
}

var MW_previousSimTick = simTick;

simTick = function () {
  MW_previousSimTick();

  if (!MW_MEDIEVAL_ACTIVE || phase !== "war") return;

  countries.forEach(function (c) {
    if (!c.alive || c.side === 0) return;

    var army = Math.max(0, c.army || 0);

    // Trade and farming provide income.
    var income =
      c.trade * 0.002 +
      c.agriculture * 0.002;

    // Abstract upkeep.
    var upkeep = army * 0.00008;

    c.treasury = Math.max(
      0,
      c.treasury + income - upkeep
    );

    c.food = Math.max(
      0,
      Math.min(
        200,
        c.food + c.agriculture * 0.003 - army * 0.00025
      )
    );

    // Morale changes according to food availability.
    if (c.food < 20) {
      c.morale = Math.max(10, c.morale - 0.25);
    } else if (c.food > 65) {
      c.morale = Math.min(100, c.morale + 0.05);
    }

    mwUpdateMedievalQuality(c);
  });

  updateSideUI();
};

/* ---------- HIDE MODERN NAVAL AND MISSILE SYSTEMS ---------- */

var MW_oldMissileStep = missileStep;
missileStep = function () {
  if (MW_MEDIEVAL_ACTIVE) return;
  MW_oldMissileStep();
};

var MW_oldNavySpawn = navySpawn;
navySpawn = function () {
  if (MW_MEDIEVAL_ACTIVE) return;
  MW_oldNavySpawn();
};

var MW_oldNavyDefend = navyDefend;
navyDefend = function () {
  if (MW_MEDIEVAL_ACTIVE) return;
  MW_oldNavyDefend();
};

var MW_oldNavyStep = navyStep;
navyStep = function () {
  if (MW_MEDIEVAL_ACTIVE) return;
  MW_oldNavyStep();
};

/* ---------- MEDIEVAL COUNTRY INFORMATION ---------- */

var MW_oldShowTip = showTip;

showTip = function (e, i) {
  if (!MW_MEDIEVAL_ACTIVE) {
    MW_oldShowTip(e, i);
    return;
  }

  var tip = el("tip");

  if (i < 0) {
    tip.classList.add("hidden");
    return;
  }

  var c = countries[owner[i]];

  var army = phase === "setup"
    ? c.troops0
    : Math.round(c.army);

  tip.innerHTML =
    "<b>" + c.name + "</b>" +
    "<br>🪙 Treasury: " + Math.round(c.treasury) +
    "<br>🌾 Food: " + Math.round(c.food) +
    "<br>Trade: " + Math.round(c.trade) +
    " · Agriculture: " + Math.round(c.agriculture) +
    "<br>Morale: " + Math.round(c.morale) +
    " · Leadership: " + Math.round(c.command) +
    "<br>Army: " + army + "k";

  tip.classList.remove("hidden");

  var box = el("mapBox").getBoundingClientRect();
  var left = e.clientX - box.left + 14;
  var top = e.clientY - box.top + 14;

  if (left > box.width - 260) {
    left = e.clientX - box.left - 260;
  }

  tip.style.left = left + "px";
  tip.style.top = top + "px";
};

/* ---------- MEDIEVAL COUNTRY LIST ---------- */

var MW_oldListHtml = listHtml;

listHtml = function (s) {
  if (!MW_MEDIEVAL_ACTIVE) {
    return MW_oldListHtml(s);
  }

  var arr = countries.filter(function (c) {
    return c.side === s;
  });

  arr.sort(function (a, b) {
    return b.troops0 - a.troops0;
  });

  var html = "";

  arr.slice(0, 60).forEach(function (c) {
    var k = countries.indexOf(c);
    var army = phase !== "setup"
      ? Math.round(c.army)
      : c.troops0;

    html +=
      '<div class="row' + (c.alive ? "" : " dead") + '">' +
      '<i style="background:' + c.color + '"></i>' +
      "<span>" + c.name +
      " · 🪙" + Math.round(c.treasury) +
      " · 🌾" + Math.round(c.food) +
      "</span>" +
      "<b>" + c.cells + "</b>" +
      "<em>⚔" + army + "</em>" +
      "</div>";
  });

  return html || '<div class="empty">— none —</div>';
};

/* ---------- DISABLE MODERN EDITOR IN MEDIEVAL MODE ---------- */

var MW_oldOpenEditor = openEditor;

openEditor = function (k) {
  if (MW_MEDIEVAL_ACTIVE) {
    setMsg(
      "Medieval scenario: manage treasury, food, trade and morale."
    );
    return;
  }

  MW_oldOpenEditor(k);
};

/* ---------- SCENARIO SELECTOR ---------- */

mwChooseScenario = function (year) {
  MW_SELECTED_SCENARIO = year;
  MW_MEDIEVAL_YEAR = year;
  MW_HISTORICAL_YEAR = year;

  MW_MEDIEVAL_ACTIVE =
    year === 1092 ||
    year === 1121 ||
    year === 1259 ||
    year === 1683;

  mwSetScenarioButtonsDisabled(true);

  if (year === 2026) {
    MW_MEDIEVAL_ACTIVE = false;
    mwScenarioStatus("Loading modern world map...");
    mwLoadModernScenario(0);
    return;
  }

  if (
    year === 1910 ||
    year === 1942 ||
    MW_MEDIEVAL_ACTIVE
  ) {
    mwScenarioStatus("Loading " + year + " historical map...");
    mwLoadHistoricalScenario(year);
    return;
  }

  mwSetScenarioButtonsDisabled(false);
};

/* ---------- INITIAL STATE ---------- */

if (MW_MEDIEVAL_ACTIVE) {
  mwResetMedievalEconomy();
}
/* =====================================================
   1683 OTTOMAN MAP FIX
   ===================================================== */

var MW_OTTOMAN_ZONES_URL =
  "https://raw.githubusercontent.com/padisahlaratlasi/padisahlar-atlasi-data/main/zones.geojson";

var MW_OTTOMAN_CHANGES_URL =
  "https://raw.githubusercontent.com/padisahlaratlasi/padisahlar-atlasi-data/main/territorial_changes.csv";


function mwParseCSV(text) {
  var rows = [];
  var row = [];
  var field = "";
  var quoted = false;

  for (var i = 0; i < text.length; i++) {
    var ch = text.charAt(i);

    if (ch === '"' && quoted && text.charAt(i + 1) === '"') {
      field += '"';
      i++;
    } else if (ch === '"') {
      quoted = !quoted;
    } else if (ch === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((ch === "\n" || ch === "\r") && !quoted) {
      if (ch === "\r" && text.charAt(i + 1) === "\n") i++;

      row.push(field);

      if (row.some(function (v) { return v !== ""; })) {
        rows.push(row);
      }

      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length || row.length) {
    row.push(field);
    if (row.some(function (v) { return v !== ""; })) rows.push(row);
  }

  return rows;
}


function mwBuildOttoman1683Data(baseMap, zonesData, changesText) {
  if (!baseMap || !Array.isArray(baseMap.features)) {
    throw new Error("Invalid 1700 background map.");
  }

  if (!zonesData || !Array.isArray(zonesData.features)) {
    throw new Error("Invalid Ottoman regions data.");
  }

  var rows = mwParseCSV(changesText);

  if (rows.length < 2) {
    throw new Error("Ottoman territory history is empty.");
  }

  var headers = rows[0].map(function (v) {
    return String(v).trim();
  });

  var colYear = headers.indexOf("year");
  var colChange = headers.indexOf("change");
  var colZone = headers.indexOf("zone_id");

  if (colYear < 0 || colChange < 0 || colZone < 0) {
    throw new Error("Historical CSV columns are missing.");
  }

  // Determine which regions belonged to the empire in 1683.
  var latest = Object.create(null);

  for (var r = 1; r < rows.length; r++) {
    var record = rows[r];

    var year = parseInt(record[colYear], 10);
    var zoneId = String(record[colZone] || "").trim();
    var change = String(record[colChange] || "").trim().toLowerCase();

    if (!zoneId || !isFinite(year) || year > 1683) continue;
    if (change !== "gain" && change !== "loss") continue;

    if (!latest[zoneId] || year >= latest[zoneId].year) {
      latest[zoneId] = {
        year: year,
        change: change
      };
    }
  }

  var ottomanPolygons = [];
  var selectedZoneCount = 0;

  zonesData.features.forEach(function (feature) {
    if (!feature || !feature.geometry) return;

    var props = feature.properties || {};
    var id = String(props.id || props.zone_id || "").trim();
    var state = latest[id];

    if (!id || !state || state.change !== "gain") return;

    var geom = feature.geometry;

    if (geom.type === "MultiPolygon") {
      (geom.coordinates || []).forEach(function (polygon) {
        if (polygon && polygon.length) {
          ottomanPolygons.push(polygon);
        }
      });

      selectedZoneCount++;

    } else if (geom.type === "Polygon") {
      if (geom.coordinates && geom.coordinates.length) {
        ottomanPolygons.push(geom.coordinates);
        selectedZoneCount++;
      }
    }
  });

  if (!ottomanPolygons.length) {
    throw new Error("No Ottoman regions found for 1683.");
  }

  // Remove the incomplete Ottoman shape from the old background map.
  var otherFeatures = baseMap.features.filter(function (feature) {
    var p = feature && feature.properties ? feature.properties : {};

    var name =
      p.NAME ||
      p.name ||
      p.ADMIN ||
      p.NAME_EN ||
      p.SOVEREIGNT ||
      "";

    return norm(String(name)).indexOf("ottoman") === -1;
  });

  // Place the reconstructed Ottoman territory first,
  // so it has priority where map layers overlap.
  otherFeatures.unshift({
    type: "Feature",

    properties: {
      NAME: "Ottoman Empire",
      NAME_EN: "Ottoman Empire",
      SOURCE: "Atlas of the Sultans — 1683"
    },

    geometry: {
      type: "MultiPolygon",
      coordinates: ottomanPolygons
    }
  });

  return {
    type: "FeatureCollection",
    features: otherFeatures,
    mwOttomanZoneCount: selectedZoneCount
  };
}


// Keep every other historical year using its previous loader.
var MW_previousHistoricalLoaderBeforeOttomanFix =
  mwLoadHistoricalScenario;


// Replace only the 1683 loading path.
mwLoadHistoricalScenario = function (year) {

  if (year !== 1683) {
    MW_previousHistoricalLoaderBeforeOttomanFix(year);
    return;
  }

  MW_HISTORICAL_YEAR = 1683;

  mwSetScenarioButtonsDisabled(true);

  mwScenarioStatus(
    "Loading reconstructed Ottoman Empire map for 1683..."
  );

  var baseUrl = MW_HISTORICAL_MAPS[1683];

  Promise.all([

    fetch(baseUrl).then(function (response) {
      if (!response.ok) {
        throw new Error("Could not load background map.");
      }
      return response.json();
    }),

    fetch(MW_OTTOMAN_ZONES_URL).then(function (response) {
  if (!response.ok) {
    throw new Error("Could not load Ottoman regions.");
  }
  return response.json();
}),
    fetch(MW_OTTOMAN_CHANGES_URL).then(function (response) {
      if (!response.ok) {
       throw new Error("Could not load Ottoman history.");
      }
      return response.text();
    })

  ]).then(function (parts) {

    var combined = mwBuildOttoman1683Data(
      parts[0],
      parts[1],
      parts[2]
    );

    setTimeout(function () {

      try {
        mwBuildHistoricalWorld(combined);

        MW_SELECTED_SCENARIO = 1683;

        drawBase();
        dirty = false;
        paintLobbyMap();

        mwScenarioStatus(
          "1683 map loaded · " +
          combined.mwOttomanZoneCount +
          " Ottoman regions assembled."
        );

        mwEnterSelectedScenario();

        addLog(
          "1683 map data: Atlas of the Sultans (CC BY 4.0)."
        );

        updateSideUI();

      } catch (err) {
        console.error("1683 map build failed:", err);

        mwScenarioStatus(
          "Could not build the 1683 map: " + err.message
        );

        mwSetScenarioButtonsDisabled(false);
      }

    }, 30);

  }).catch(function (err) {

    console.error("1683 map loading failed:", err);

    mwScenarioStatus(
      "Could not load the 1683 map. Check internet and retry."
    );

    mwSetScenarioButtonsDisabled(false);
  });
};
/* =====================================================
   HISTORICAL MAP LAND COVERAGE FIX
   Fills missing land areas without adding modern borders.
   ===================================================== */

var MW_PHYSICAL_LAND_CELLS = [];

// Save the complete modern land shape when the modern map loads.
var MW_buildWorldBeforeLandMask = buildWorld;

buildWorld = function (topo) {
  MW_buildWorldBeforeLandMask(topo);

  MW_PHYSICAL_LAND_CELLS = [];

  for (var i = 0; i < N; i++) {
    if (land[i]) {
      MW_PHYSICAL_LAND_CELLS.push(i);
    }
  }
};

// Draw missing physical land underneath the historical map.
var MW_drawBaseBeforeLandMask = drawBase;

drawBase = function () {
  MW_drawBaseBeforeLandMask();

  if (!MW_PHYSICAL_LAND_CELLS.length) return;

  var g = bctx;

  g.setTransform(SS, 0, 0, SS, 0, 0);
  g.fillStyle = "#68705b";

  for (var n = 0; n < MW_PHYSICAL_LAND_CELLS.length; n++) {
    var i = MW_PHYSICAL_LAND_CELLS[n];

    // Do not cover any historical country.
    if (land[i]) continue;

    var r = (i / COLS) | 0;
    var c = i - r * COLS;

    g.fillRect(
      c * CELL,
      r * CELL,
      CELL,
      CELL
    );
  }

  // Redraw historical borders on top.
  var bp = new Path2D();
  var cp = new Path2D();

  for (var j = 0; j < landList.length; j++) {
    edgeSegs(landList[j], bp, cp);
  }

  strokePaths(g, bp, cp);
};/* =====================================================
   EXACT SOLDIER COUNT DISPLAY + DIDGORI ARMY FIX
   Internal simulation stays in thousands.
   Every visible army number shows actual soldiers.
   ===================================================== */

// 1 internal unit = 1,000 soldiers
function mwExactArmyNumber(value) {
  var soldiers = Math.max(0, Math.round((Number(value) || 0) * 1000));
  return soldiers.toLocaleString("en-US");
}

/* ---------- DIDGORI: 1121 ARMY NUMBERS ---------- */

var MW_exactPrepareSidesOriginal = mwPrepareScenarioSides;

mwPrepareScenarioSides = function () {
  MW_exactPrepareSidesOriginal();

  if (MW_MEDIEVAL_YEAR !== 1121) return;

  var georgia = null;
  var seljuk = null;
  var tiflis = null;

  countries.forEach(function (c) {
    var n = norm(c.name);

    if (n === "georgia" || n === "kingdomofgeorgia") {
      georgia = c;
    }

    if (n === "seljukempire") {
      seljuk = c;
    }

    if (n === "emirateoftiflis") {
      tiflis = c;
    }
  });

  function setHistoricalArmy(c, amount) {
    if (!c) return;

    c.troops0 = amount;
    c.power0 = c.troops0 * c.tech;
    c.def = snapDef(c);
  }

  // Georgia: 60,000
  setHistoricalArmy(georgia, 60);

  // Seljuk coalition: total 350,000.
  // If Tiflis is a separate map region, divide the total:
  // Seljuk Empire: 320,000
  // Emirate of Tiflis: 30,000
  if (seljuk && tiflis) {
    setHistoricalArmy(seljuk, 320);
    setHistoricalArmy(tiflis, 30);
  } else if (seljuk) {
    setHistoricalArmy(seljuk, 350);
  } else if (tiflis) {
    setHistoricalArmy(tiflis, 350);
  }

  updateSideUI();
};

/* ---------- COUNTRY TOOLTIP ---------- */

var MW_exactShowTipOriginal = showTip;

showTip = function (e, i) {
  MW_exactShowTipOriginal(e, i);

  if (i < 0) return;

  var tip = rawEl("tip");
  if (!tip) return;

  tip.innerHTML = tip.innerHTML.replace(
    /Army:\s*([\d,]+(?:\.\d+)?)k\b/g,
    function (match, value) {
      return "Army: " + mwExactArmyNumber(
        Number(value.replace(/,/g, ""))
      );
    }
  );
};

/* ---------- COUNTRY LIST ---------- */

var MW_exactListHtmlOriginal = listHtml;

listHtml = function (s) {
  var html = MW_exactListHtmlOriginal(s);

  return html.replace(
    /(<em>⚔)(-?\d+(?:\.\d+)?)(<\/em>)/g,
    function (match, before, value, after) {
      return before + mwExactArmyNumber(value) + after;
    }
  );
};

/* ---------- EVENT LOG NUMBERS ---------- */

var MW_exactAddLogOriginal = addLog;

addLog = function (message) {
  if (typeof message === "string") {
    message = message.replace(
      /([−-]?)(\d+(?:\.\d+)?)k\b/g,
      function (match, sign, value) {
        return sign + mwExactArmyNumber(value);
      }
    );
  }

  MW_exactAddLogOriginal(message);
};

/* ---------- COUNTRY EDITOR ---------- */

// Show the full soldier count in the editor.
var MW_exactOpenEditorOriginal = openEditor;

openEditor = function (k) {
  MW_exactOpenEditorOriginal(k);

  if (!MW_MEDIEVAL_ACTIVE && edK >= 0) {
    var input = rawEl("edArmy");

    if (input) {
      input.value = String(
        Math.round(countries[edK].troops0 * 1000)
      );
    }
  }
};

// Keep the editor's automatically calculated number consistent.
var MW_exactAutoEditorOriginal = autoEditor;

autoEditor = function () {
  MW_exactAutoEditorOriginal();

  if (!MW_MEDIEVAL_ACTIVE && edK >= 0) {
    var input = rawEl("edArmy");

    if (input) {
      input.value = String(
        Math.round(countries[edK].troops0 * 1000)
      );
    }
  }
};

// Convert the displayed full number back to internal thousands
// before the original Apply button handler runs.
var MW_exactApplyButton = rawEl("edApply");

if (MW_exactApplyButton) {
  MW_exactApplyButton.addEventListener("click", function () {
    if (MW_MEDIEVAL_ACTIVE || edK < 0) return;

    var input = rawEl("edArmy");
    if (!input) return;

    var value = parseFloat(input.value);

    if (isFinite(value)) {
      input.value = String(value / 1000);
    }
  }, true);
}
/* =====================================================
   LIVE ARMY NUMBERS NEAR FRONTLINES — ALL SCENARIOS
   ===================================================== */

function mwFormatSoldiers(value) {
  var soldiers = Math.max(0, Math.round((Number(value) || 0) * 1000));
  return String(soldiers).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

var MW_renderBeforeFrontArmyNumbers = render;

render = function () {
  MW_renderBeforeFrontArmyNumbers();

  if (phase === "setup" || !countries.length) return;

  var rect = cv.getBoundingClientRect();
  if (!rect.width) return;

  var scale = cv.width / rect.width;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold " + Math.round(10 * scale) + "px Arial";

  for (var k = 0; k < countries.length; k++) {
    var c = countries[k];

    if (!c.alive || c.side < 1 || c.side > NSIDES) continue;
    if (c.cells < 4 * KK) continue;

    // ქვეყნის ცენტრი
    var centerC = c.sx / Math.max(1, c.cells);
    var centerR = c.sy / Math.max(1, c.cells);

    // მოძებნე ამ ქვეყნის ფრონტის ხაზთან ყველაზე ახლო უჯრა
    var front = tsrc[k] || [];
    var bestCell = -1;
    var bestDist = Infinity;

    for (var n = 0; n < front.length; n++) {
      var cell = front[n];
      var r = (cell / COLS) | 0;
      var col = cell - r * COLS;

      var dx = col - centerC;
      var dy = r - centerR;
      var dist = dx * dx + dy * dy;

      if (dist < bestDist) {
        bestDist = dist;
        bestCell = cell;
      }
    }

    // თუ ფრონტი ჯერ არ არის, გამოიყენე ქვეყნის ცენტრი
    var labelC = centerC;
    var labelR = centerR;

    if (bestCell >= 0) {
      labelR = (bestCell / COLS) | 0;
      labelC = bestCell - labelR * COLS;
    }

    var x = (labelC + 0.5) * CELL * view.z + view.x;
    var y = (labelR + 0.5) * CELL * view.z + view.y;

    if (x < 0 || y < 0 || x > cv.width || y > cv.height) continue;

    var armyText = mwFormatSoldiers(c.army);

    // მუქი ფონი, რომ რიცხვი რუკაზე კარგად გამოჩნდეს
    var width = ctx.measureText(armyText).width + 10 * scale;
    var height = 17 * scale;

    ctx.fillStyle = "rgba(0,0,0,0.82)";
    ctx.fillRect(
      x - width / 2,
      y - height / 2,
      width,
      height
    );

    // მხარის ფერის რიცხვი
    ctx.lineWidth = 2 * scale;
    ctx.strokeStyle = "#000";
    ctx.strokeText(armyText, x, y);

    ctx.fillStyle = SIDE_COL[c.side];
    ctx.fillText(armyText, x, y);
  }

  ctx.restore();
};/* =====================================================
   LONGER AND MORE BALANCED WARS — ALL SCENARIOS
   ===================================================== */

(function () {
  if (typeof MW_previousSimTick !== "function") {
    console.error("Longer wars patch: original simulation not found.");
    return;
  }

  var source = MW_previousSimTick.toString();

  var changes = [
    [
      "var steps = Math.min(6 * KK, KK * (1 + Math.floor(A.army / 600))) + (A.surge > 0 ? 2 * KK : 0);",
      "var steps = Math.min(3 * KK, KK * (1 + Math.floor(A.army / 1200))) + (A.surge > 0 ? KK : 0);"
    ],
    [
      "var lossA = Math.max(0.2 / KK, 0.0045 * D.army * D.tech / KK);",
      "var lossA = Math.max(0.12 / KK, 0.0030 * D.army * D.tech / KK);"
    ],
    [
      "var lossD = Math.max(0.2 / KK, 0.003 * A.army * A.tech / dB / KK);",
      "var lossD = Math.max(0.12 / KK, 0.0018 * A.army * A.tech / dB / KK);"
    ],
    [
      "var ratio = (A.army * A.tech * coordB) / (D.army * D.tech * 1.25 * dB + 1);",
      "var ratio = (A.army * A.tech * coordB) / (D.army * D.tech * 1.4 * dB + 1);"
    ],
    [
      "if (Math.random() < ratio / (ratio + 1)) conquerSim(ak, t);",
      "if (Math.random() < (ratio / (ratio + 1)) * 0.75) conquerSim(ak, t);"
    ],
    [
      "var regen = c.troops0 * 0.004 + c.gdp * 0.0004 + 0.1;",
      "var regen = c.troops0 * 0.0025 + c.gdp * 0.00025 + 0.06;"
    ]
  ];

  // Check every original formula before changing anything.
  for (var i = 0; i < changes.length; i++) {
    var oldText = changes[i][0];

    if (source.indexOf(oldText) === -1) {
      console.error("Longer wars patch: formula not found:", oldText);
      return;
    }

    source = source.replace(oldText, changes[i][1]);
  }

  try {
    var updatedSimulation =
      new Function("return (" + source + ");")();

    if (typeof updatedSimulation !== "function") {
      throw new Error("Could not rebuild the simulation.");
    }

    MW_previousSimTick = updatedSimulation;

    // Original: 300ms per tick
    // New: 550ms per tick
    TICK_MS = 550;

    window.MW_LONGER_WARS_ENABLED = true;

    console.log("Longer wars enabled for all scenarios.");

  } catch (error) {
    console.error("Longer wars patch failed:", error);

    var message = rawEl("lobbyMsg");
    if (message) {
      message.textContent =
        "Could not activate longer wars: " + error.message;
    }
  }
})();
/* =====================================================
   EXTRA LONG WARS — STRONGER BALANCE PATCH
   Works with all scenarios.
   ===================================================== */

(function () {
  function rebuildFunction(fn, changes, label) {
    var source = fn.toString();

    for (var i = 0; i < changes.length; i++) {
      if (source.indexOf(changes[i][0]) === -1) {
        throw new Error(label + ": formula not found: " + i);
      }

      source = source.replace(changes[i][0], changes[i][1]);
    }

    return new Function("return (" + source + ");")();
  }

  try {
    /* ---------- LAND BATTLES ---------- */

    MW_previousSimTick = rebuildFunction(
      MW_previousSimTick,
      [
        [
          "var steps = Math.min(3 * KK, KK * (1 + Math.floor(A.army / 1200))) + (A.surge > 0 ? KK : 0);",
          "var steps = Math.max(1, Math.min(4, Math.floor(KK * (0.5 + A.army / 5000))) + (A.surge > 0 ? 1 : 0));"
        ],
        [
          "var lossA = Math.max(0.12 / KK, 0.0030 * D.army * D.tech / KK);",
          "var lossA = Math.max(0.01 / KK, 0.0012 * D.army * D.tech / KK);"
        ],
        [
          "var lossD = Math.max(0.12 / KK, 0.0018 * A.army * A.tech / dB / KK);",
          "var lossD = Math.max(0.01 / KK, 0.00075 * A.army * A.tech / dB / KK);"
        ],
        [
          "D.army * D.tech * 1.4 * dB",
          "D.army * D.tech * 1.55 * dB"
        ],
        [
          "(ratio / (ratio + 1)) * 0.75",
          "(ratio / (ratio + 1)) * 0.30"
        ],
        [
          "var regen = c.troops0 * 0.0025 + c.gdp * 0.00025 + 0.06;",
          "var regen = c.troops0 * 0.003 + c.gdp * 0.00025 + 0.08;"
        ]
      ],
      "Land battle"
    );

    /* ---------- MISSILE DAMAGE ---------- */

    fireSalvo = rebuildFunction(
      fireSalvo,
      [
        [
          "dmg = hitsN * (2 + 0.004 * D.army) * (0.8 + 0.4 * Math.min(1.5, A.tech));",
          "dmg = hitsN * (2 + 0.004 * D.army) * (0.8 + 0.4 * Math.min(1.5, A.tech)) * 0.35;"
        ]
      ],
      "Missile damage"
    );

    /* ---------- NAVAL LANDING LOSSES ---------- */

    landing = rebuildFunction(
      landing,
      [
        [
          "var lossA = Math.max(0.3 / KK, 0.0045 * D.army * D.tech / KK);",
          "var lossA = Math.max(0.05 / KK, 0.0012 * D.army * D.tech / KK);"
        ],
        [
          "var lossD = Math.max(0.3 / KK, 0.003 * troops * A.tech / dB / KK);",
          "var lossD = Math.max(0.05 / KK, 0.0008 * troops * A.tech / dB / KK);"
        ]
      ],
      "Naval landing"
    );

    /* ---------- REAL-TIME WAR SPEED ---------- */

    TICK_MS = 900;

    window.MW_LONGER_WARS_ENABLED = true;

    console.log("Extra long wars enabled successfully.");

    if (typeof setMsg === "function") {
      setMsg("Longer and more balanced wars enabled.");
    }

  } catch (error) {
    console.error("Longer wars patch error:", error);

    var message = rawEl("lobbyMsg");
    if (message) {
      message.textContent = "War balance error: " + error.message;
    }
  }
})();
/* =====================================================
   ACTIVE ARMY + RESERVE ARMY SYSTEM
   ALL SCENARIOS
   Internal values are measured in thousands.
   ===================================================== */

function mwFormatSoldiers(value) {
  var soldiers = Math.max(0, Math.round((Number(value) || 0) * 1000));
  return soldiers.toLocaleString("en-US");
}

/* ---------- COUNTRY RESERVE SIZE ---------- */

function mwReserveRatio(c) {
  // Medieval countries have smaller reserve pools.
  if (typeof MW_MEDIEVAL_ACTIVE !== "undefined" && MW_MEDIEVAL_ACTIVE) {
    return 0.85;
  }

  var population = Math.max(0.1, Number(c.pop) || 1);
  var military = Math.max(1, Number(c.mil) || 1);

  var populationBonus = Math.min(
    0.5,
    Math.log10(population + 1) * 0.16
  );

  var militaryBonus =
    military >= 2 ? 0.20 :
    military >= 1.4 ? 0.12 : 0;

  return Math.max(
    1,
    Math.min(1.8, 1 + populationBonus + militaryBonus)
  );
}

function mwInitializeCountryReserve(c) {
  if (!c) return;

  var active = Math.max(0, Number(c.troops0) || 0);

  c.reserve0 = Math.round(active * mwReserveRatio(c));
  c.reserve = c.reserve0;
  c.reserveMobilized = 0;
  c._mwLastReserveLog = -999;
}

function mwInitializeAllReserves() {
  countries.forEach(function (c) {
    mwInitializeCountryReserve(c);
  });
}

/* ---------- CONNECT TO ALL MAP BUILDERS ---------- */

// Modern map
var MW_buildWorldBeforeReserve = buildWorld;

buildWorld = function (topo) {
  var result = MW_buildWorldBeforeReserve(topo);

  mwInitializeAllReserves();

  return result;
};

// Historical maps
if (typeof mwBuildHistoricalWorld === "function") {
  var MW_historicalBuilderBeforeReserve = mwBuildHistoricalWorld;

  mwBuildHistoricalWorld = function (data) {
    var result = MW_historicalBuilderBeforeReserve(data);

    // Runs after historical army presets are applied.
    mwInitializeAllReserves();

    return result;
  };
}

/* ---------- RESET RESERVES WHEN STARTING A WAR ---------- */

var MW_startWarBeforeReserve = startWar;

startWar = function () {
  mwInitializeAllReserves();

  MW_startWarBeforeReserve();
};

/* ---------- RESET RESERVES WHEN RESTARTING ---------- */

var MW_resetBeforeReserve = resetToSetup;

resetToSetup = function () {
  MW_resetBeforeReserve();

  countries.forEach(function (c) {
    c.reserve = c.reserve0 || 0;
    c.reserveMobilized = 0;
    c._mwLastReserveLog = -999;
  });

  updateSideUI();
};

/* ---------- AUTOMATIC MOBILIZATION ---------- */

function mwMobilizeReserves() {
  if (phase !== "war") return;

  var mobilizedAny = false;

  countries.forEach(function (c) {
    if (!c.alive || c.side === 0) return;

    if (!isFinite(c.reserve)) {
      mwInitializeCountryReserve(c);
    }

    if (c.reserve <= 0 || c.troops0 <= 0) return;

    var originalArmy = Math.max(0, c.troops0);
    var currentArmy = Math.max(0, c.army);

    // Mobilization starts when active army falls below 97%.
    var activationLevel = originalArmy * 0.97;

    if (currentArmy >= activationLevel) return;

    // Reserve can reinforce active army up to 105% of its
    // original starting strength.
    var targetArmy = originalArmy * 1.05;

    var missing = Math.max(0, targetArmy - currentArmy);
    var capacity = Math.max(0, armyCap(c) - currentArmy);

    // Mobilization rate: 0.35% of original army per tick.
    var rate = Math.max(0.02, originalArmy * 0.0035);

    // Temporary disruption slows reinforcement.
    if (c.disrupt > 0) {
      rate *= 0.7;
    }

    // Medieval supply conditions affect mobilization.
    if (
      typeof MW_MEDIEVAL_ACTIVE !== "undefined" &&
      MW_MEDIEVAL_ACTIVE
    ) {
      if (c.food < 20) {
        rate *= 0.4;
      } else if (c.food < 50) {
        rate *= 0.7;
      }

      if (c.treasury < 5) {
        rate *= 0.8;
      }
    }

    var amount = Math.min(
      c.reserve,
      missing,
      capacity,
      rate
    );

    if (amount <= 0) return;

    // Move soldiers from reserve into active army.
    c.army += amount;
    c.reserve -= amount;
    c.reserveMobilized += amount;

    mobilizedAny = true;

    // Avoid filling the event log every single tick.
    if (tickCount - c._mwLastReserveLog >= 80) {
      addLog(
        "🪖 " + c.name +
        " mobilized " + mwFormatSoldiers(amount) +
        " reserve soldiers · " +
        mwFormatSoldiers(c.reserve) + " remaining"
      );

      c._mwLastReserveLog = tickCount;
    }
  });

  if (mobilizedAny && tickCount % 3 === 0) {
    updateSideUI();
  }
}

/* ---------- CONNECT RESERVES TO WAR SIMULATION ---------- */

var MW_simTickBeforeReserve = simTick;

simTick = function () {
  MW_simTickBeforeReserve();

  if (phase === "war") {
    mwMobilizeReserves();
  }
};

/* ---------- COUNTRY TOOLTIP ---------- */

var MW_showTipBeforeReserve = showTip;

showTip = function (e, i) {
  MW_showTipBeforeReserve(e, i);

  if (i < 0 || !countries.length) return;

  var c = countries[owner[i]];
  if (!c) return;

  var tip = rawEl("tip");
  if (!tip) return;

  var active = phase === "setup" ? c.troops0 : c.army;
  var reserve = phase === "setup" ? c.reserve0 : c.reserve;
  reserve = Math.max(0, reserve || 0);

  tip.innerHTML = tip.innerHTML.replace(
    /Army:\s*[^<]*/i,
    "Active soldiers: " + mwFormatSoldiers(active)
  );

  tip.innerHTML +=
    "<br>Reserve soldiers: " + mwFormatSoldiers(reserve) +
    "<br>Total available: " + mwFormatSoldiers(active + reserve);
};

/* ---------- COUNTRY LIST WITH ACTIVE + RESERVE ---------- */

var MW_listBeforeReserve = listHtml;

listHtml = function (s) {
  var arr = countries.filter(function (c) {
    return c.side === s;
  });

  if (
    typeof MW_MEDIEVAL_ACTIVE !== "undefined" &&
    MW_MEDIEVAL_ACTIVE
  ) {
    arr.sort(function (a, b) {
      return b.troops0 - a.troops0;
    });
  } else {
    arr.sort(function (a, b) {
      return b.cells - a.cells;
    });
  }

  var fleetsBy = {};

  fleets.forEach(function (fl) {
    fleetsBy[fl.k] = (fleetsBy[fl.k] || 0) + 1;
  });

  var html = "";

  arr.slice(0, 60).forEach(function (c) {
    var k = countries.indexOf(c);

    var active = phase === "setup" ? c.troops0 : c.army;
    var reserve = phase === "setup" ? c.reserve0 : c.reserve;

    var extra = "";

    if (
      typeof MW_MEDIEVAL_ACTIVE !== "undefined" &&
      MW_MEDIEVAL_ACTIVE
    ) {
      extra =
        " · 🪙" + Math.round(c.treasury || 0) +
        " · 🌾" + Math.round(c.food || 0);
    } else {
      extra =
        (c.edited ? " ✎" : "") +
        (fleetsBy[k] ? " ⚓" + fleetsBy[k] : "");
    }

    html +=
      '<div class="row' + (c.alive ? "" : " dead") + '">' +
      '<i style="background:' + c.color + '"></i>' +
      "<span>" + c.name + extra + "</span>" +
      "<b>" + c.cells + "</b>" +
      '<em>⚔ A: ' + mwFormatSoldiers(active) +
      '<small style="display:block;color:#ffd45c;font-size:9px;">' +
      'R: ' + mwFormatSoldiers(reserve) +
      "</small></em></div>";
  });

  return html || '<div class="empty">— none —</div>';
};

/* ---------- MAP LABEL POSITIONS ---------- */

var MW_reserveLabelCache = [];
var MW_reserveLabelCacheTick = -999;

function mwBuildReserveLabelCache() {
  if (MW_reserveLabelCacheTick === tickCount) return;

  MW_reserveLabelCacheTick = tickCount;
  MW_reserveLabelCache = [];

  for (var k = 0; k < countries.length; k++) {
    var c = countries[k];

    if (!c.alive || c.side < 1 || c.side > NSIDES || c.cells <= 0) {
      MW_reserveLabelCache[k] = null;
      continue;
    }

    var centerC = c.sx / Math.max(1, c.cells);
    var centerR = c.sy / Math.max(1, c.cells);

    var labelC = centerC;
    var labelR = centerR;

    var front = tsrc[k] || [];
    var bestDist = Infinity;
    var foundFront = false;

    // Find the country's closest active frontline position.
    for (var n = 0; n < front.length; n++) {
      var cell = front[n];

      var r = (cell / COLS) | 0;
      var col = cell - r * COLS;

      var dx = col - centerC;
      var dy = r - centerR;
      var dist = dx * dx + dy * dy;

      if (dist < bestDist) {
        bestDist = dist;
        labelC = col;
        labelR = r;
        foundFront = true;
      }
    }

    MW_reserveLabelCache[k] = {
      c: labelC,
      r: labelR,
      center: !foundFront
    };
  }
}

/* ---------- DRAW ACTIVE + RESERVE ON MAP ---------- */

var MW_renderBeforeReserveLabels = render;

render = function () {
  MW_renderBeforeReserveLabels();

  if (phase !== "war" && phase !== "over") return;
  if (!countries.length) return;

  var rect = cv.getBoundingClientRect();
  if (!rect.width) return;

  mwBuildReserveLabelCache();

  var scale = cv.width / rect.width;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold " + Math.max(8, Math.round(9 * scale)) + "px Arial";

  for (var k = 0; k < countries.length; k++) {
    var c = countries[k];
    var pos = MW_reserveLabelCache[k];

    if (!pos) continue;

    var x = (pos.c + 0.5) * CELL * view.z + view.x;
    var y = (pos.r + 0.5) * CELL * view.z + view.y;

    if (pos.center) {
      y += 13 * scale;
    }

    if (x < 0 || y < 0 || x > cv.width || y > cv.height) continue;

    var active = phase === "setup" ? c.troops0 : c.army;
    var reserve = phase === "setup" ? c.reserve0 : c.reserve;

    var activeText = "A: " + mwFormatSoldiers(active);
    var reserveText = "R: " + mwFormatSoldiers(reserve);

    var width = Math.max(
      ctx.measureText(activeText).width,
      ctx.measureText(reserveText).width
    ) + 12 * scale;

    var height = 23 * scale;

    // Background covers the older single-number label.
    ctx.fillStyle = "rgba(0,0,0,0.88)";
    ctx.fillRect(
      x - width / 2,
      y - height / 2,
      width,
      height
    );

    ctx.lineWidth = 2 * scale;
    ctx.strokeStyle = "#000";

    ctx.fillStyle = SIDE_COL[c.side];
    ctx.strokeText(activeText, x, y - 5 * scale);
    ctx.fillText(activeText, x, y - 5 * scale);

    ctx.fillStyle = "#ffd45c";
    ctx.strokeText(reserveText, x, y + 6 * scale);
    ctx.fillText(reserveText, x, y + 6 * scale);
  }

  ctx.restore();
};

/* ---------- INITIALIZE CURRENT MAP ---------- */

mwInitializeAllReserves();

console.log("Active Army + Reserve Army system enabled.");
/* ==========================================
   HIDE RESERVE LABEL + FASTER REINFORCEMENT
   ========================================== */

// რუკაზე დარჩეს მხოლოდ აქტიური ჯარის მაჩვენებელი.
if (typeof MW_renderBeforeReserveLabels === "function") {
  render = MW_renderBeforeReserveLabels;
}

// რეზერვის შევსება ოდნავ უფრო სწრაფად.
if (typeof mwMobilizeReserves === "function") {
  var source = mwMobilizeReserves.toString();

  if (source.indexOf("originalArmy * 0.0035") !== -1) {
    source = source.replace(
      "originalArmy * 0.0035",
      "originalArmy * 0.0045"
    );

    mwMobilizeReserves =
      new Function("return (" + source + ");")();
  }
}

console.log("Reserve hidden on map. Faster reinforcement enabled.");
/* =====================================================
   JOIN ONGOING WAR — NEUTRAL COUNTRIES
   JOIN SIDE A / B / C / D
   ALL SCENARIOS
   ===================================================== */

(function () {
  var selectedCountry = -1;

  // Popup design
  var style = document.createElement("style");

  style.textContent =
    "#mwJoinWarOverlay{" +
      "position:fixed;inset:0;z-index:99999;" +
      "display:none;align-items:center;justify-content:center;" +
      "background:rgba(0,0,0,.72);padding:15px;" +
    "}" +

    "#mwJoinWarBox{" +
      "width:min(360px,94vw);padding:22px;" +
      "background:linear-gradient(145deg,#142638,#091522);" +
      "border:1px solid rgba(100,180,220,.35);" +
      "border-radius:16px;color:#fff;" +
      "box-shadow:0 20px 60px rgba(0,0,0,.6);" +
      "font-family:Arial,sans-serif;text-align:center;" +
    "}" +

    "#mwJoinWarTitle{" +
      "font-size:20px;font-weight:900;" +
      "letter-spacing:2px;margin-bottom:8px;" +
      "color:#65caff;" +
    "}" +

    "#mwJoinWarCountry{" +
      "font-size:15px;font-weight:800;" +
      "margin-bottom:5px;color:#fff;" +
    "}" +

    "#mwJoinWarInfo{" +
      "font-size:12px;color:#a9bfd0;" +
      "margin-bottom:17px;" +
    "}" +

    ".mwJoinSideBtn{" +
      "width:100%;padding:13px;margin:5px 0;" +
      "border:1px solid rgba(255,255,255,.16);" +
      "border-radius:9px;color:white;" +
      "font-weight:900;letter-spacing:1px;" +
      "font-size:13px;cursor:pointer;" +
      "transition:.15s;" +
    "}" +

    ".mwJoinSideBtn:hover{" +
      "filter:brightness(1.25);transform:translateY(-2px);" +
    "}" +

    ".mwJoinCancel{" +
      "width:100%;padding:10px;margin-top:10px;" +
      "border:1px solid #455568;border-radius:9px;" +
      "background:#253548;color:#c7d4e0;" +
      "font-weight:800;cursor:pointer;" +
    "}";

  document.head.appendChild(style);

  // Create popup
  var overlay = document.createElement("div");
  overlay.id = "mwJoinWarOverlay";

  overlay.innerHTML =
    '<div id="mwJoinWarBox">' +
      '<div id="mwJoinWarTitle">JOIN THE WAR</div>' +
      '<div id="mwJoinWarCountry"></div>' +
      '<div id="mwJoinWarInfo"></div>' +

      '<button class="mwJoinSideBtn" data-join-side="1" ' +
        'style="background:#287dcc">JOIN SIDE A</button>' +

      '<button class="mwJoinSideBtn" data-join-side="2" ' +
        'style="background:#c74444">JOIN SIDE B</button>' +

      '<button class="mwJoinSideBtn" data-join-side="3" ' +
        'style="background:#279653">JOIN SIDE C</button>' +

      '<button class="mwJoinSideBtn" data-join-side="4" ' +
        'style="background:#c18b2c">JOIN SIDE D</button>' +

      '<button class="mwJoinCancel" id="mwJoinCancel">CANCEL</button>' +
    '</div>';

  document.body.appendChild(overlay);

  function closeJoinMenu() {
    overlay.style.display = "none";
    selectedCountry = -1;
  }

  function openJoinMenu(k) {
    var c = countries[k];

    if (!c || !c.alive || c.side !== 0) return;

    selectedCountry = k;

    var army = Math.max(0, Math.round(c.army || 0));

    rawEl("mwJoinWarCountry").textContent = c.name;

    rawEl("mwJoinWarInfo").textContent =
      "Active army: " +
      (typeof mwFormatSoldiers === "function"
        ? mwFormatSoldiers(army)
        : Math.round(army * 1000).toLocaleString("en-US")) +
      " soldiers";

    overlay.style.display = "flex";
  }

  // Close popup
  rawEl("mwJoinCancel").addEventListener(
    "click",
    closeJoinMenu
  );

  overlay.addEventListener("click", function (e) {
    if (e.target === overlay) closeJoinMenu();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeJoinMenu();
  });

  // Join selected side
  overlay.querySelectorAll("[data-join-side]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (phase !== "war") {
        closeJoinMenu();
        return;
      }

      var k = selectedCountry;
      var side = parseInt(
        btn.getAttribute("data-join-side"),
        10
      );

      var c = countries[k];

      if (
        k < 0 ||
        !c ||
        !c.alive ||
        c.side !== 0 ||
        side < 1 ||
        side > NSIDES
      ) {
        closeJoinMenu();
        return;
      }

      var name = c.name;

      // Keep the country's existing army.
      if (!isFinite(c.army)) {
        c.army = c.troops0 || 0;
      }

      // Initialize reserve only if it does not exist.
      if (
        typeof mwInitializeCountryReserve === "function" &&
        !isFinite(c.reserve)
      ) {
        mwInitializeCountryReserve(c);
      }

      // Add the country to the selected side.
      setSide(k, side);

      // A side can join or become active during the war.
      activeSides[side] = true;

      // Enable normal participation.
      c.alive = true;

      if (!isFinite(c.missiles)) {
        c.missiles = c.msl0 || 0;
      }

      addLog(
        "🤝 " + name + " joined " + SIDE_NAME[side] + "!"
      );

      setMsg(
        name + " joined " + SIDE_NAME[side] + "!"
      );

      updateSideUI();

      closeJoinMenu();
    });
  });

  // Intercept map clicks while war is active.
  var MW_previousOnMapClickForJoin = onMapClick;

  onMapClick = function (i) {
    if (phase !== "war") {
      MW_previousOnMapClickForJoin(i);
      return;
    }

    if (i < 0) return;

    var k = owner[i];

    if (k < 0 || !countries[k]) return;

    if (!countries[k].alive) return;

    if (countries[k].side !== 0) {
      setMsg(
        countries[k].name +
        " is already in " +
        SIDE_NAME[countries[k].side] + "."
      );
      return;
    }

    openJoinMenu(k);
  };

  console.log("Join ongoing war system enabled.");
})();
/* =====================================================
   FLAG VIEW — FULL COUNTRY TERRITORY
   National flags fill each country's actual map shape.
   All scenarios supported.
   ===================================================== */

var MW_FLAG_VIEW = false;
var MW_FLAG_IMAGES = Object.create(null);
var MW_FLAG_COUNTRY_CACHE = [];
var MW_FLAG_OWNER_SNAPSHOT = new Int16Array(N);

var MW_FLAG_OVERLAY = document.createElement("canvas");
MW_FLAG_OVERLAY.width = base.width;
MW_FLAG_OVERLAY.height = base.height;

var MW_FLAG_CTX = MW_FLAG_OVERLAY.getContext("2d");
var MW_FLAG_BUILD_TIMER = null;

/* ---------- COUNTRY NAME TO FLAG CODE ---------- */

var MW_FLAG_CODES = {
  unitedstatesofamerica:"us", unitedstates:"us", usa:"us",
  china:"cn", india:"in", russia:"ru", russianempire:"ru",
  japan:"jp", germany:"de", unitedkingdom:"gb", britain:"gb",
  greatbritain:"gb", british:"gb", britishempire:"gb",
  france:"fr", italy:"it", canada:"ca", brazil:"br",
  southkorea:"kr", australia:"au", mexico:"mx", spain:"es",
  indonesia:"id", turkey:"tr", ottomanempire:"tr",
  seljukempire:"tr", netherlands:"nl", saudiarabia:"sa",
  switzerland:"ch", poland:"pl", taiwan:"tw", belgium:"be",
  argentina:"ar", sweden:"se", ireland:"ie", austria:"at",
  austriahungary:"at", austrohungarianempire:"at",
  israel:"il", thailand:"th", unitedarabemirates:"ae",
  norway:"no", bangladesh:"bd", vietnam:"vn", malaysia:"my",
  iran:"ir", egypt:"eg", nigeria:"ng", denmark:"dk",
  southafrica:"za", philippines:"ph", colombia:"co",
  pakistan:"pk", chile:"cl", finland:"fi", romania:"ro",
  czechia:"cz", czechrepublic:"cz", portugal:"pt",
  newzealand:"nz", greece:"gr", peru:"pe", iraq:"iq",
  kazakhstan:"kz", algeria:"dz", ukraine:"ua", hungary:"hu",
  kuwait:"kw", morocco:"ma", ethiopia:"et", kenya:"ke",
  ecuador:"ec", dominicanrep:"do", dominicanrepublic:"do",
  guatemala:"gt", oman:"om", slovakia:"sk", qatar:"qa",
  cuba:"cu", venezuela:"ve", belarus:"by", uzbekistan:"uz",
  bulgaria:"bg", serbia:"rs", croatia:"hr", lithuania:"lt",
  slovenia:"si", tanzania:"tz", ghana:"gh", cotedivoire:"ci",
  ivorycoast:"ci", demrepcongo:"cd",
  democraticrepublicofthecongo:"cd", congo:"cg",
  angola:"ao", srilanka:"lk", myanmar:"mm", burma:"mm",
  uruguay:"uy", panama:"pa", costarica:"cr", luxembourg:"lu",
  libya:"ly", latvia:"lv", estonia:"ee", tunisia:"tn",
  jordan:"jo", uganda:"ug", lebanon:"lb", cameroon:"cm",
  bolivia:"bo", paraguay:"py", zambia:"zm", azerbaijan:"az",
  turkmenistan:"tm", georgia:"ge", kingdomofgeorgia:"ge",
  emirateoftiflis:"ge", armenia:"am", syria:"sy", yemen:"ye",
  afghanistan:"af", nepal:"np", cambodia:"kh", laos:"la",
  mongolia:"mn", mongolempire:"mn", greatkhanate:"mn",
  northkorea:"kp", senegal:"sn", mozambique:"mz",
  madagascar:"mg", zimbabwe:"zw", botswana:"bw",
  namibia:"na", gabon:"ga", eqguinea:"gq",
  equatorialguinea:"gq", sudan:"sd", ssudan:"ss",
  southsudan:"ss", somalia:"so", somaliland:"so",
  chad:"td", niger:"ne", mali:"ml", burkinafaso:"bf",
  mauritania:"mr", guinea:"gn", sierraleone:"sl",
  liberia:"lr", togo:"tg", benin:"bj", malawi:"mw",
  rwanda:"rw", burundi:"bi", eritrea:"er", djibouti:"dj",
  centralafricanrep:"cf", centralafricanrepublic:"cf",
  lesotho:"ls", eswatini:"sz", swaziland:"sz",
  gambia:"gm", guineabissau:"gw", wsahara:"eh",
  westernsahara:"eh", honduras:"hn", elsalvador:"sv",
  nicaragua:"ni", haiti:"ht", jamaica:"jm",
  trinidadandtobago:"tt", guyana:"gy", suriname:"sr",
  belize:"bz", moldova:"md", albania:"al",
  northmacedonia:"mk", macedonia:"mk",
  bosniaandherz:"ba", bosniaandherzegovina:"ba",
  montenegro:"me", kosovo:"xk", iceland:"is",
  cyprus:"cy", ncyprus:"cy", northerncyprus:"cy",
  kyrgyzstan:"kg", tajikistan:"tj", bhutan:"bt",
  brunei:"bn", papuanewguinea:"pg", fiji:"fj",
  solomonis:"sb", solomonislands:"sb", vanuatu:"vu",
  timorleste:"tl", palestine:"ps", greenland:"gl",
  puertorico:"pr", newcaledonia:"nc", falklandis:"fk",
  falklandislands:"fk"
};

/* ---------- LOAD FLAG IMAGE ---------- */

function mwGetFlagImage(code) {
  if (!code) return null;

  if (MW_FLAG_IMAGES[code]) {
    return MW_FLAG_IMAGES[code];
  }

  var img = new Image();

  MW_FLAG_IMAGES[code] = img;

  img.onload = function () {
    mwScheduleFlagBuild();
  };

  img.onerror = function () {
    console.warn("Flag image unavailable:", code);
  };

  img.src = "https://flagcdn.com/w320/" + code + ".png";

  return img;
}

function mwFlagCodeForCountry(c) {
  var key = norm(c.name);

  if (MW_FLAG_CODES[key]) {
    return MW_FLAG_CODES[key];
  }

  // Historical dependent territories can use their controller's flag.
  if (c.controllerIndex >= 0 && countries[c.controllerIndex]) {
    var controller = norm(countries[c.controllerIndex].name);

    if (MW_FLAG_CODES[controller]) {
      return MW_FLAG_CODES[controller];
    }
  }

  if (c.controllerName) {
    var control = norm(c.controllerName);

    if (MW_FLAG_CODES[control]) {
      return MW_FLAG_CODES[control];
    }
  }

  return null;
}

/* ---------- BUILD COUNTRY SHAPES ---------- */

function mwBuildFlagCountryCache() {
  MW_FLAG_COUNTRY_CACHE = [];

  for (var k = 0; k < countries.length; k++) {
    MW_FLAG_COUNTRY_CACHE[k] = {
      path: new Path2D(),
      minC: COLS,
      minR: ROWS,
      maxC: -1,
      maxR: -1,
      img: mwGetFlagImage(mwFlagCodeForCountry(countries[k]))
    };
  }

  // Build an exact mask from the map's country cells.
  for (var n = 0; n < landList.length; n++) {
    var i = landList[n];
    var k2 = owner[i];

    if (k2 < 0 || !MW_FLAG_COUNTRY_CACHE[k2]) continue;

    var item = MW_FLAG_COUNTRY_CACHE[k2];

    var r = (i / COLS) | 0;
    var col = i - r * COLS;

    item.path.rect(
      col * CELL,
      r * CELL,
      CELL + 0.02,
      CELL + 0.02
    );

    if (col < item.minC) item.minC = col;
    if (col > item.maxC) item.maxC = col;
    if (r < item.minR) item.minR = r;
    if (r > item.maxR) item.maxR = r;
  }

  MW_FLAG_OWNER_SNAPSHOT.set(owner);

  mwBuildFlagOverlay();
}

/* ---------- DRAW FLAGS INSIDE COUNTRY BORDERS ---------- */

function mwBuildFlagOverlay() {
  MW_FLAG_OVERLAY.width = base.width;
  MW_FLAG_OVERLAY.height = base.height;

  MW_FLAG_CTX = MW_FLAG_OVERLAY.getContext("2d");

  MW_FLAG_CTX.setTransform(SS, 0, 0, SS, 0, 0);

  for (var k = 0; k < MW_FLAG_COUNTRY_CACHE.length; k++) {
    var item = MW_FLAG_COUNTRY_CACHE[k];

    if (
      !item ||
      !item.img ||
      !item.img.complete ||
      !item.img.naturalWidth ||
      item.maxC < 0
    ) continue;

    var x = item.minC * CELL;
    var y = item.minR * CELL;

    var w = (item.maxC - item.minC + 1) * CELL;
    var h = (item.maxR - item.minR + 1) * CELL;

    MW_FLAG_CTX.save();

    // Clip the flag to the exact shape of the country.
    MW_FLAG_CTX.clip(item.path);

    MW_FLAG_CTX.drawImage(
      item.img,
      x,
      y,
      w,
      h
    );

    MW_FLAG_CTX.restore();
  }

  if (MW_FLAG_VIEW) {
    dirty = true;
  }
}

/* ---------- REBUILD WHEN FLAGS FINISH LOADING ---------- */

function mwScheduleFlagBuild() {
  if (MW_FLAG_BUILD_TIMER) {
    clearTimeout(MW_FLAG_BUILD_TIMER);
  }

  MW_FLAG_BUILD_TIMER = setTimeout(function () {
    MW_FLAG_BUILD_TIMER = null;

    if (MW_FLAG_VIEW) {
      mwBuildFlagCountryCache();
    }
  }, 250);
}

/* ---------- DRAW FLAG OVER THE NORMAL MAP ---------- */

var MW_drawBaseBeforeFlagView = drawBase;

drawBase = function () {
  MW_drawBaseBeforeFlagView();

  if (!MW_FLAG_VIEW) return;

  bctx.save();
  bctx.setTransform(1, 0, 0, 1, 0, 0);
  bctx.drawImage(MW_FLAG_OVERLAY, 0, 0);
  bctx.restore();
};

/* ---------- UPDATE FLAGS AFTER TERRITORY CHANGES ---------- */

function mwRebuildFlagCountry(k) {
  if (k < 0 || k >= countries.length) return;

  var item = MW_FLAG_COUNTRY_CACHE[k];
  if (!item) return;

  item.path = new Path2D();

  item.minC = COLS;
  item.minR = ROWS;
  item.maxC = -1;
  item.maxR = -1;

  for (var n = 0; n < landList.length; n++) {
    var i = landList[n];

    if (owner[i] !== k) continue;

    var r = (i / COLS) | 0;
    var col = i - r * COLS;

    item.path.rect(
      col * CELL,
      r * CELL,
      CELL + 0.02,
      CELL + 0.02
    );

    item.minC = Math.min(item.minC, col);
    item.maxC = Math.max(item.maxC, col);
    item.minR = Math.min(item.minR, r);
    item.maxR = Math.max(item.maxR, r);
  }
}

function mwUpdateFlagTerritoryCells(list) {
  if (!MW_FLAG_VIEW || !list || !list.length) return;

  var affected = Object.create(null);

  for (var n = 0; n < list.length; n++) {
    var i = list[n];

    var oldOwner = MW_FLAG_OWNER_SNAPSHOT[i];
    var newOwner = owner[i];

    if (oldOwner === newOwner) continue;

    if (oldOwner >= 0) affected[oldOwner] = true;
    if (newOwner >= 0) affected[newOwner] = true;

    MW_FLAG_OWNER_SNAPSHOT[i] = newOwner;
  }

  Object.keys(affected).forEach(function (k) {
    mwRebuildFlagCountry(Number(k));
  });

  if (Object.keys(affected).length) {
    mwBuildFlagOverlay();
  }
}

var MW_repaintBeforeFlagView = repaintCells;

repaintCells = function (list) {
  MW_repaintBeforeFlagView(list);

  if (!MW_FLAG_VIEW) return;

  mwUpdateFlagTerritoryCells(list);

  bctx.save();
  bctx.setTransform(1, 0, 0, 1, 0, 0);
  bctx.drawImage(MW_FLAG_OVERLAY, 0, 0);
  bctx.restore();
};

/* ---------- MAP BUILDERS ---------- */

var MW_buildWorldBeforeFlagView = buildWorld;

buildWorld = function (topo) {
  var result = MW_buildWorldBeforeFlagView(topo);

  mwBuildFlagCountryCache();

  return result;
};

var MW_buildHistoricalBeforeFlagView = mwBuildHistoricalWorld;

mwBuildHistoricalWorld = function (data) {
  var result = MW_buildHistoricalBeforeFlagView(data);

  mwBuildFlagCountryCache();

  return result;
};

/* ---------- RESET MAP ---------- */

var MW_resetBeforeFlagView = resetToSetup;

resetToSetup = function () {
  var result = MW_resetBeforeFlagView();

  if (MW_FLAG_VIEW) {
    mwBuildFlagCountryCache();
  }

  return result;
};

/* ---------- FLAG VIEW BUTTON ---------- */

(function () {
  var host = rawEl("mapBox") || document.body;

  if (host !== document.body) {
    var position = window.getComputedStyle(host).position;

    if (position === "static") {
      host.style.position = "relative";
    }
  }

  var button = document.createElement("button");

  button.id = "mwFlagViewButton";
  button.type = "button";
  button.textContent = "🏳 FLAG VIEW: OFF";

  button.style.cssText =
    "position:" + (host === document.body ? "fixed" : "absolute") + ";" +
    "top:10px;left:10px;z-index:150;" +
    "padding:10px 14px;" +
    "border:1px solid rgba(255,255,255,.3);" +
    "border-radius:9px;" +
    "background:linear-gradient(135deg,#263d52,#101d2b);" +
    "color:#fff;font-size:11px;font-weight:900;" +
    "letter-spacing:1px;cursor:pointer;" +
    "box-shadow:0 5px 15px rgba(0,0,0,.4);";

  button.addEventListener("click", function () {
    MW_FLAG_VIEW = !MW_FLAG_VIEW;

    button.textContent = MW_FLAG_VIEW
      ? "🏳 FLAG VIEW: ON"
      : "🏳 FLAG VIEW: OFF";

    button.style.background = MW_FLAG_VIEW
      ? "linear-gradient(135deg,#16864d,#075b38)"
      : "linear-gradient(135deg,#263d52,#101d2b)";

    if (MW_FLAG_VIEW) {
      mwBuildFlagCountryCache();
    }

    dirty = true;
    drawBase();
    dirty = false;
  });

  host.appendChild(button);
})();

console.log("Full territory Flag View system installed.");
/* =====================================================
   FLAG VIEW IN LOBBY — FIX
   ===================================================== */

var MW_lobbyFlagRefreshTimer = null;

function mwRefreshBothFlagMaps() {
  if (!landList.length) return;

  drawBase();
  dirty = false;

  // Update lobby preview
  paintLobbyMap();

  // Synchronize both buttons
  var gameBtn = rawEl("mwFlagViewButton");
  var lobbyBtn = rawEl("mwLobbyFlagViewButton");

  [gameBtn, lobbyBtn].forEach(function (btn) {
    if (!btn) return;

    btn.textContent = MW_FLAG_VIEW
      ? "🏳 FLAG VIEW: ON"
      : "🏳 FLAG VIEW: OFF";

    btn.style.background = MW_FLAG_VIEW
      ? "linear-gradient(135deg,#16864d,#075b38)"
      : "linear-gradient(135deg,#263d52,#101d2b)";
  });
}

// Create a separate button inside the lobby map.
(function () {
  var map = rawEl("lobbyMap");
  if (!map || !map.parentElement) return;

  var host = map.parentElement;

  if (getComputedStyle(host).position === "static") {
    host.style.position = "relative";
  }

  var btn = document.createElement("button");
  btn.id = "mwLobbyFlagViewButton";
  btn.type = "button";

  btn.style.cssText =
    "position:absolute;top:10px;left:10px;z-index:1000;" +
    "padding:10px 14px;border:1px solid rgba(255,255,255,.3);" +
    "border-radius:9px;color:white;font-size:11px;font-weight:900;" +
    "letter-spacing:1px;cursor:pointer;" +
    "box-shadow:0 5px 15px rgba(0,0,0,.4);";

  btn.addEventListener("click", function () {
    MW_FLAG_VIEW = !MW_FLAG_VIEW;

    if (MW_FLAG_VIEW) {
      mwBuildFlagCountryCache();
    }

    mwRefreshBothFlagMaps();
  });

  host.appendChild(btn);
  mwRefreshBothFlagMaps();
})();

// Existing gameplay button also refreshes the lobby preview.
var MW_gameFlagButton = rawEl("mwFlagViewButton");

if (MW_gameFlagButton) {
  MW_gameFlagButton.addEventListener("click", function () {
    setTimeout(mwRefreshBothFlagMaps, 50);
  });
}

// Refresh lobby after flag images finish loading.
var MW_previousFlagSchedule = mwScheduleFlagBuild;

mwScheduleFlagBuild = function () {
  MW_previousFlagSchedule();

  if (MW_lobbyFlagRefreshTimer) {
    clearTimeout(MW_lobbyFlagRefreshTimer);
  }

  MW_lobbyFlagRefreshTimer = setTimeout(function () {
    if (!MW_FLAG_VIEW) return;

    mwBuildFlagCountryCache();
    mwRefreshBothFlagMaps();
  }, 900);
};

// Initial synchronization.
mwRefreshBothFlagMaps();
/* =====================================================
   FLAG VIEW PERFORMANCE FIX
   Update only conquered cells instead of the whole map.
   ===================================================== */

(function () {
  if (
    typeof MW_FLAG_VIEW === "undefined" ||
    typeof MW_FLAG_OVERLAY === "undefined" ||
    typeof MW_FLAG_COUNTRY_CACHE === "undefined"
  ) {
    console.warn("Flag performance fix: FLAG VIEW not found.");
    return;
  }

  var FAST_SS = SS;
  var FAST_CELL = CELL;
  var FAST_STAMPS = new Int32Array(N);
  var FAST_STAMP_ID = 0;

  // Draw the flag texture of one map cell.
  function mwFastDrawFlagCell(i) {
    if (i < 0 || i >= N || !land[i]) return;

    var r = (i / COLS) | 0;
    var col = i - r * COLS;

    var px = col * FAST_CELL * FAST_SS;
    var py = r * FAST_CELL * FAST_SS;
    var size = Math.ceil(FAST_CELL * FAST_SS) + 1;

    var g = MW_FLAG_CTX;

    // Remove the previous owner's flag from this cell.
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(px, py, size, size);
    g.restore();

    var k = owner[i];
    var item = MW_FLAG_COUNTRY_CACHE[k];

    if (!item || !item.img ||
        !item.img.complete || !item.img.naturalWidth ||
        item.maxC < item.minC || item.maxR < item.minR) {
      return;
    }

    var img = item.img;

    // Preserve the flag's position relative to its country.
    var bw = Math.max(1, item.maxC - item.minC + 1);
    var bh = Math.max(1, item.maxR - item.minR + 1);

    var u = Math.max(0, Math.min(0.999, (col + 0.5 - item.minC) / bw));
    var v = Math.max(0, Math.min(0.999, (r + 0.5 - item.minR) / bh));

    var sx = Math.floor(u * img.naturalWidth);
    var sy = Math.floor(v * img.naturalHeight);

    var sw = Math.max(1, Math.ceil(img.naturalWidth / bw));
    var sh = Math.max(1, Math.ceil(img.naturalHeight / bh));

    sw = Math.min(sw, img.naturalWidth - sx);
    sh = Math.min(sh, img.naturalHeight - sy);

    g.save();
    g.setTransform(FAST_SS, 0, 0, FAST_SS, 0, 0);
    g.imageSmoothingEnabled = true;

    g.drawImage(
      img,
      sx, sy, sw, sh,
      col * FAST_CELL,
      r * FAST_CELL,
      FAST_CELL + 0.02,
      FAST_CELL + 0.02
    );

    g.restore();
  }

  // Update only cells whose owner changed.
  function mwFastUpdateFlags(list) {
    for (var n = 0; n < list.length; n++) {
      var i = list[n];

      if (i < 0 || i >= N) continue;

      var previous = MW_FLAG_OWNER_SNAPSHOT[i];
      var current = owner[i];

      if (previous === current) continue;

      MW_FLAG_OWNER_SNAPSHOT[i] = current;
      mwFastDrawFlagCell(i);
    }
  }

  // Keep the original local terrain and border repainting.
  var originalLocalRepaint = MW_repaintBeforeFlagView;

  repaintCells = function (list) {
    originalLocalRepaint(list);

    if (!MW_FLAG_VIEW || !list || !list.length) return;

    mwFastUpdateFlags(list);

    // Restore flag overlay only around changed cells.
    FAST_STAMP_ID++;

    var g = bctx;

    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);

    for (var n = 0; n < list.length; n++) {
      var i = list[n];

      var r = (i / COLS) | 0;
      var col = i - r * COLS;

      for (var dr = -1; dr <= 1; dr++) {
        for (var dc = -1; dc <= 1; dc++) {
          var rr = r + dr;
          var cc = col + dc;

          if (
            rr < 0 || rr >= ROWS ||
            cc < 0 || cc >= COLS
          ) continue;

          var j = rr * COLS + cc;

          if (!land[j] || FAST_STAMPS[j] === FAST_STAMP_ID) {
            continue;
          }

          FAST_STAMPS[j] = FAST_STAMP_ID;

          var x = Math.floor(cc * FAST_CELL * FAST_SS);
          var y = Math.floor(rr * FAST_CELL * FAST_SS);
          var w = Math.ceil(FAST_CELL * FAST_SS) + 1;
          var h = Math.ceil(FAST_CELL * FAST_SS) + 1;

          g.drawImage(
            MW_FLAG_OVERLAY,
            x, y, w, h,
            x, y, w, h
          );
        }
      }
    }

    g.restore();
  };

  // Release large Path2D objects after the initial flag rendering.
  var originalFlagBuild = mwBuildFlagOverlay;

  mwBuildFlagOverlay = function () {
    originalFlagBuild();

    for (var k = 0; k < MW_FLAG_COUNTRY_CACHE.length; k++) {
      var item = MW_FLAG_COUNTRY_CACHE[k];

      if (item) item.path = null;
    }
  };

  console.log("FLAG VIEW optimized: local cell updates enabled.");
})();
/* =====================================================
   FLAG VIEW — FINAL MAP REBUILD AFTER WAR
   ===================================================== */

var MW_originalEndWarFlagFix = endWar;

endWar = function (winner) {
  MW_originalEndWarFlagFix(winner);

  if (!MW_FLAG_VIEW) return;

  requestAnimationFrame(function () {
    try {
      // Rebuild country shapes using final ownership.
      mwBuildFlagCountryCache();

      // Redraw the complete flag map.
      drawBase();
      dirty = false;

      // Update the lobby preview too.
      paintLobbyMap();

      console.log("Final flag map rebuilt successfully.");

    } catch (error) {
      console.error("Final flag map rebuild failed:", error);
    }
  });
};
/* =====================================================
   OCCUPIED TERRITORY VISUAL MARKER — FLAG VIEW
   Captured land gets dark tint + diagonal white stripes.
   ===================================================== */

(function () {
  if (
    typeof MW_FLAG_VIEW === "undefined" ||
    typeof MW_FLAG_OVERLAY === "undefined" ||
    typeof MW_FLAG_COUNTRY_CACHE === "undefined" ||
    typeof MW_FLAG_OWNER_SNAPSHOT === "undefined"
  ) {
    console.warn("Occupied territory: FLAG VIEW system not found.");
    return;
  }

  function mwOccupiedCell(i) {
    return land[i] && owner[i] !== ownerInit[i];
  }

  // Draw the occupation pattern over one map cell.
  function mwDrawOccupiedPattern(i) {
    if (!mwOccupiedCell(i)) return;

    var r = (i / COLS) | 0;
    var col = i - r * COLS;

    var x = Math.floor(col * CELL * SS);
    var y = Math.floor(r * CELL * SS);
    var w = Math.ceil(CELL * SS);
    var h = Math.ceil(CELL * SS);

    var g = MW_FLAG_CTX;

    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);

    // Darken occupied territory.
    g.fillStyle = "rgba(0,0,0,0.32)";
    g.fillRect(x, y, w, h);

    // White diagonal occupation stripe.
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x + w, y);

    g.strokeStyle = "rgba(255,255,255,0.9)";
    g.lineWidth = 1.2;
    g.stroke();

    g.restore();
  }

  // Rebuild the flag image for a changed cell.
  function mwRefreshOccupiedFlagCell(i) {
    if (i < 0 || i >= N || !land[i]) return;

    var r = (i / COLS) | 0;
    var col = i - r * COLS;

    var x = Math.floor(col * CELL * SS);
    var y = Math.floor(r * CELL * SS);
    var w = Math.ceil(CELL * SS) + 1;
    var h = Math.ceil(CELL * SS) + 1;

    var g = MW_FLAG_CTX;

    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);

    // Clear old occupation marking.
    g.clearRect(x, y, w, h);

    var k = owner[i];
    var item = MW_FLAG_COUNTRY_CACHE[k];

    if (
      item &&
      item.img &&
      item.img.complete &&
      item.img.naturalWidth &&
      item.maxC >= item.minC &&
      item.maxR >= item.minR
    ) {
      var img = item.img;

      var bw = Math.max(1, item.maxC - item.minC + 1);
      var bh = Math.max(1, item.maxR - item.minR + 1);

      var u = Math.max(0, Math.min(0.999,
        (col + 0.5 - item.minC) / bw
      ));

      var v = Math.max(0, Math.min(0.999,
        (r + 0.5 - item.minR) / bh
      ));

      var sx = Math.floor(u * img.naturalWidth);
      var sy = Math.floor(v * img.naturalHeight);

      var sw = Math.max(1, Math.ceil(img.naturalWidth / bw));
      var sh = Math.max(1, Math.ceil(img.naturalHeight / bh));

      sw = Math.min(sw, img.naturalWidth - sx);
      sh = Math.min(sh, img.naturalHeight - sy);

      g.drawImage(
        img,
        sx, sy, sw, sh,
        x, y, w, h
      );
    }

    g.restore();

    // Add stripes only if the current owner differs
    // from the original map owner.
    mwDrawOccupiedPattern(i);

    // Update the visible map cell.
    bctx.save();
    bctx.setTransform(1, 0, 0, 1, 0, 0);

    bctx.drawImage(
      MW_FLAG_OVERLAY,
      x, y, w, h,
      x, y, w, h
    );

    bctx.restore();
  }

  // Add occupation markers after the complete flag map is built.
  var MW_occupiedOriginalFlagBuilder = mwBuildFlagOverlay;

  mwBuildFlagOverlay = function () {
    MW_occupiedOriginalFlagBuilder();

    if (!MW_FLAG_VIEW) return;

    for (var n = 0; n < landList.length; n++) {
      mwDrawOccupiedPattern(landList[n]);
    }
  };

  // Update occupation marking only on changed territory.
  var MW_occupiedOriginalRepaint = repaintCells;

  repaintCells = function (list) {
    MW_occupiedOriginalRepaint(list);

    if (!MW_FLAG_VIEW || !list || !list.length) return;

    for (var n = 0; n < list.length; n++) {
      mwRefreshOccupiedFlagCell(list[n]);
    }
  };

  console.log("Occupied territory flag markers enabled.");
})();
/* =====================================================
   RESTORE ORIGINAL FLAGS BEFORE EVERY NEW WAR
   Keeps conquered territories visible after war ends.
   Restores original ownership when a new war begins.
   ===================================================== */

(function () {

  function mwRestoreOriginalTerritories() {
    if (!countries.length || !landList.length) return;

    // Restore original ownership of every map cell.
    owner.set(ownerInit);

    // Restore each country's original territory statistics.
    countries.forEach(function (c, k) {
      c.cells = c.n0;
      c.sx = c.sx0;
      c.sy = c.sy0;
      c.alive = true;

      c.army = 0;
      c.missiles = 0;
      c.shield = 0;
      c.surge = 0;
      c.disrupt = 0;

      sideArr[k] = c.side || 0;
    });

    // Clear old frontline data.
    for (var k = 0; k < tg.length; k++) {
      tg[k].length = 0;
      tsrc[k].length = 0;
    }

    threat.fill(0);
    allyMat.fill(0);
    attMat.fill(0);
    allyCount.fill(0);

    frontList.length = 0;
    pending.length = 0;
    flashes.length = 0;

    // Rebuild original national flags and remove occupation marks.
    if (
      typeof MW_FLAG_VIEW !== "undefined" &&
      MW_FLAG_VIEW &&
      typeof mwBuildFlagCountryCache === "function"
    ) {
      mwBuildFlagCountryCache();
    }

    // Redraw map and lobby preview.
    drawBase();
    dirty = false;
    paintLobbyMap();

    updateSideUI();

    console.log("Original territories and flags restored.");
  }

  // Restore when the player presses RESTART / AGAIN.
  var MW_previousResetForOriginalFlags = resetToSetup;

  resetToSetup = function () {
    var result = MW_previousResetForOriginalFlags();

    mwRestoreOriginalTerritories();

    return result;
  };

  // Also guarantee original territories before a new war starts.
  var MW_previousStartForOriginalFlags = startWar;

  startWar = function () {
    mwRestoreOriginalTerritories();

    MW_previousStartForOriginalFlags();
  };

})();/* =====================================================
   OCCUPIED TERRITORY VISUAL MARKER — FLAG VIEW
   Captured land gets dark tint + diagonal white stripes.
   ===================================================== */

(function () {
  if (
    typeof MW_FLAG_VIEW === "undefined" ||
    typeof MW_FLAG_OVERLAY === "undefined" ||
    typeof MW_FLAG_COUNTRY_CACHE === "undefined" ||
    typeof MW_FLAG_OWNER_SNAPSHOT === "undefined"
  ) {
    console.warn("Occupied territory: FLAG VIEW system not found.");
    return;
  }

  function mwOccupiedCell(i) {
    return land[i] && owner[i] !== ownerInit[i];
  }

  // Draw the occupation pattern over one map cell.
  function mwDrawOccupiedPattern(i) {
    if (!mwOccupiedCell(i)) return;

    var r = (i / COLS) | 0;
    var col = i - r * COLS;

    var x = Math.floor(col * CELL * SS);
    var y = Math.floor(r * CELL * SS);
    var w = Math.ceil(CELL * SS);
    var h = Math.ceil(CELL * SS);

    var g = MW_FLAG_CTX;

    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);

    // Darken occupied territory.
    g.fillStyle = "rgba(0,0,0,0.32)";
    g.fillRect(x, y, w, h);

    // White diagonal occupation stripe.
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x + w, y);

    g.strokeStyle = "rgba(255,255,255,0.9)";
    g.lineWidth = 1.2;
    g.stroke();

    g.restore();
  }

  // Rebuild the flag image for a changed cell.
  function mwRefreshOccupiedFlagCell(i) {
    if (i < 0 || i >= N || !land[i]) return;

    var r = (i / COLS) | 0;
    var col = i - r * COLS;

    var x = Math.floor(col * CELL * SS);
    var y = Math.floor(r * CELL * SS);
    var w = Math.ceil(CELL * SS) + 1;
    var h = Math.ceil(CELL * SS) + 1;

    var g = MW_FLAG_CTX;

    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);

    // Clear old occupation marking.
    g.clearRect(x, y, w, h);

    var k = owner[i];
    var item = MW_FLAG_COUNTRY_CACHE[k];

    if (
      item &&
      item.img &&
      item.img.complete &&
      item.img.naturalWidth &&
      item.maxC >= item.minC &&
      item.maxR >= item.minR
    ) {
      var img = item.img;

      var bw = Math.max(1, item.maxC - item.minC + 1);
      var bh = Math.max(1, item.maxR - item.minR + 1);

      var u = Math.max(0, Math.min(0.999,
        (col + 0.5 - item.minC) / bw
      ));

      var v = Math.max(0, Math.min(0.999,
        (r + 0.5 - item.minR) / bh
      ));

      var sx = Math.floor(u * img.naturalWidth);
      var sy = Math.floor(v * img.naturalHeight);

      var sw = Math.max(1, Math.ceil(img.naturalWidth / bw));
      var sh = Math.max(1, Math.ceil(img.naturalHeight / bh));

      sw = Math.min(sw, img.naturalWidth - sx);
      sh = Math.min(sh, img.naturalHeight - sy);

      g.drawImage(
        img,
        sx, sy, sw, sh,
        x, y, w, h
      );
    }

    g.restore();

    // Add stripes only if the current owner differs
    // from the original map owner.
    mwDrawOccupiedPattern(i);

    // Update the visible map cell.
    bctx.save();
    bctx.setTransform(1, 0, 0, 1, 0, 0);

    bctx.drawImage(
      MW_FLAG_OVERLAY,
      x, y, w, h,
      x, y, w, h
    );

    bctx.restore();
  }

  // Add occupation markers after the complete flag map is built.
  var MW_occupiedOriginalFlagBuilder = mwBuildFlagOverlay;

  mwBuildFlagOverlay = function () {
    MW_occupiedOriginalFlagBuilder();

    if (!MW_FLAG_VIEW) return;

    for (var n = 0; n < landList.length; n++) {
      mwDrawOccupiedPattern(landList[n]);
    }
  };

  // Update occupation marking only on changed territory.
  var MW_occupiedOriginalRepaint = repaintCells;

  repaintCells = function (list) {
    MW_occupiedOriginalRepaint(list);

    if (!MW_FLAG_VIEW || !list || !list.length) return;

    for (var n = 0; n < list.length; n++) {
      mwRefreshOccupiedFlagCell(list[n]);
    }
  };

  console.log("Occupied territory flag markers enabled.");
})();/* =====================================================
   FORCE RESTORE ORIGINAL FLAGS BEFORE NEW WAR
   Fixes old button event listeners.
   ===================================================== */

function mwForceRestoreOriginalFlags() {
  if (!countries.length || !landList.length) return;

  // Restore original ownership.
  owner.set(ownerInit);

  // Restore original country territory sizes.
  countries.forEach(function (c, k) {
    c.cells = c.n0;
    c.sx = c.sx0;
    c.sy = c.sy0;
    c.alive = true;

    c.army = 0;
    c.missiles = 0;
    c.shield = 0;
    c.surge = 0;
    c.disrupt = 0;

    sideArr[k] = c.side || 0;
  });

  // Clear previous battle data.
  pending.length = 0;
  frontList.length = 0;
  flashes.length = 0;

  threat.fill(0);
  allyMat.fill(0);
  attMat.fill(0);
  allyCount.fill(0);

  for (var k = 0; k < tg.length; k++) {
    tg[k].length = 0;
    tsrc[k].length = 0;
  }

  // Rebuild original flags and remove occupation stripes.
  if (MW_FLAG_VIEW && typeof mwBuildFlagCountryCache === "function") {
    mwBuildFlagCountryCache();
  }

  drawBase();
  dirty = false;
  paintLobbyMap();
  updateSideUI();

  console.log("Original flags restored before new war.");
}

/* Capture phase runs BEFORE the original button handlers. */

["btnStart", "btnRestart", "btnAgain"].forEach(function (id) {
  var button = rawEl(id);

  if (!button || button.dataset.mwRestoreInstalled) return;

  button.dataset.mwRestoreInstalled = "1";

  button.addEventListener("click", function () {
    mwForceRestoreOriginalFlags();
  }, true);
});/* =====================================================
   KEEP PROGRESS — NEW WAR WITH OCCUPIED TERRITORIES
   ===================================================== */

(function () {

  // Prepare a new war without resetting territorial ownership.
  function mwStartNewWarKeepProgress() {
    if (phase !== "over") return;

    // Keep owner[] and ownerInit[] unchanged!
    // This preserves conquered territories and occupation markers.

    countries.forEach(function (c, k) {
      c.side = 0;
      sideArr[k] = 0;

      c.color = colorFor(k, 0);

      // Keep eliminated countries eliminated.
      c.alive = c.cells > 0;

      c.army = 0;
      c.missiles = 0;
      c.shield = 0;
      c.surge = 0;
      c.disrupt = 0;

      // Refill reserves for the next war.
      if (isFinite(c.reserve0)) {
        c.reserve = c.reserve0;
        c.reserveMobilized = 0;
      }
    });

    activeSides.fill(false);

    phase = "setup";
    paused = false;
    acc = 0;
    noFront = 0;
    tickCount = 0;

    fleets = [];
    navalFx = [];
    arcs = [];
    shots = [];
    rockets = [];
    flashes = [];
    frontList = [];
    pending = [];

    lastAidLog = -99;
    lastJointLog = -99;
    lastMslLog = {};

    threat.fill(0);
    allyMat.fill(0);
    attMat.fill(0);
    allyCount.fill(0);

    for (var k = 0; k < tg.length; k++) {
      tg[k].length = 0;
      tsrc[k].length = 0;
    }

    // Rebuild flags using the CURRENT ownership.
    if (MW_FLAG_VIEW && typeof mwBuildFlagCountryCache === "function") {
      mwBuildFlagCountryCache();
    }

    el("overlay").classList.add("hidden");

    updatePauseBtn();
    setSpeed(1);
    showMode();

    dirty = true;
    drawBase();
    dirty = false;

    paintLobbyMap();
    updateSideUI();

    setMsg(
      "Progress kept! Choose new sides and start another war."
    );

    console.log("New war setup created with occupied territories preserved.");
  }

  // Add KEEP PROGRESS underneath NEW WAR.
  var newWarButton = rawEl("btnAgain");

  if (newWarButton && newWarButton.parentNode) {

    // Give the existing button the requested label.
    newWarButton.textContent = "NEW WAR";

    var keepButton = rawEl("mwKeepProgressButton");

    if (!keepButton) {
      keepButton = document.createElement("button");

      keepButton.id = "mwKeepProgressButton";
      keepButton.type = "button";
      keepButton.textContent = "KEEP PROGRESS";

      keepButton.style.cssText =
        "display:block;width:100%;flex-basis:100%;" +
        "margin-top:10px;padding:12px 18px;" +
        "border:1px solid rgba(80,230,145,.55);" +
        "border-radius:10px;" +
        "background:linear-gradient(135deg,#20a85c,#08743c);" +
        "color:white;font-size:13px;font-weight:900;" +
        "letter-spacing:1.5px;cursor:pointer;" +
        "box-shadow:0 5px 18px rgba(20,180,90,.2);";

      newWarButton.parentNode.insertBefore(
        keepButton,
        newWarButton.nextSibling
      );

      keepButton.addEventListener(
        "click",
        mwStartNewWarKeepProgress
      );
    }
  }

  // Replace the old START WAR button to remove older
  // automatic territory-reset click handlers.
  var oldStartButton = rawEl("btnStart");

  if (oldStartButton && oldStartButton.parentNode) {

    var newStartButton = oldStartButton.cloneNode(true);

    oldStartButton.parentNode.replaceChild(
      newStartButton,
      oldStartButton
    );

    newStartButton.addEventListener("click", function () {

      if (typeof mwInitializeAllReserves === "function") {
        mwInitializeAllReserves();
      }

      // Call the original start function without the old
      // automatic territory restoration wrapper.
      if (typeof MW_startWarBeforeReserve === "function") {
        MW_startWarBeforeReserve();
      } else {
        startWar();
      }

    });
  }

  console.log("KEEP PROGRESS button installed.");

})();/* =====================================================
   KEEP PROGRESS — VICTORY REWARDS
   Winning countries gain permanent army strength
   according to the territory they captured.
   ===================================================== */

var MW_KEEP_START_OWNER = new Int16Array(N);
var MW_KEEP_START_CELLS = [];
var MW_KEEP_REWARDS = [];
var MW_KEEP_WINNER = 0;
var MW_KEEP_REWARD_READY = false;

// Save the map state immediately before each new war.
function mwSaveKeepWarSnapshot() {
  MW_KEEP_START_OWNER.set(owner);

  MW_KEEP_START_CELLS = countries.map(function (c) {
    return Math.max(1, c.cells);
  });

  MW_KEEP_REWARDS = [];
  MW_KEEP_WINNER = 0;
  MW_KEEP_REWARD_READY = false;
}

// The existing Start War button calls this function.
if (typeof MW_startWarBeforeReserve === "function") {
  var MW_keepOriginalStart = MW_startWarBeforeReserve;

  MW_startWarBeforeReserve = function () {
    mwSaveKeepWarSnapshot();
    return MW_keepOriginalStart.apply(this, arguments);
  };
}

// Calculate captured territory when the war ends.
var MW_keepOriginalEndWar = endWar;

endWar = function (winner) {
  MW_KEEP_REWARDS = [];
  MW_KEEP_WINNER = winner || 0;
  MW_KEEP_REWARD_READY = false;

  if (winner > 0 && MW_KEEP_START_CELLS.length === countries.length) {
    var captured = new Int32Array(countries.length);

    for (var n = 0; n < landList.length; n++) {
      var cell = landList[n];

      var originalOwner = MW_KEEP_START_OWNER[cell];
      var currentOwner = owner[cell];

      if (
        originalOwner !== currentOwner &&
        currentOwner >= 0 &&
        countries[currentOwner] &&
        countries[currentOwner].side === winner
      ) {
        captured[currentOwner]++;
      }
    }

    countries.forEach(function (c, k) {
      if (!c.alive || c.side !== winner) return;
      if (captured[k] <= 0) return;

      var beforeCells = Math.max(1, MW_KEEP_START_CELLS[k]);

      // 10% army growth for every 20% of starting
      // territory captured, with a maximum 50% bonus.
      var growth = Math.min(
        0.50,
        0.50 * captured[k] / beforeCells
      );

      var bonus = Math.max(
        1,
        Math.round(c.troops0 * growth)
      );

      MW_KEEP_REWARDS.push({
        countryIndex: k,
        name: c.name,
        capturedCells: captured[k],
        bonus: bonus
      });
    });

    MW_KEEP_REWARD_READY = true;
  }

  return MW_keepOriginalEndWar.apply(this, arguments);
};

// Apply rewards AFTER the existing KEEP PROGRESS handler.
var MW_keepRewardButton = rawEl("mwKeepProgressButton");

if (MW_keepRewardButton) {
  MW_keepRewardButton.addEventListener("click", function () {
    if (!MW_KEEP_REWARD_READY) return;

    var totalBonus = 0;
    var totalCaptured = 0;

    MW_KEEP_REWARDS.forEach(function (reward) {
      var c = countries[reward.countryIndex];

      if (!c) return;

      // Permanent increase to future active army.
      c.troops0 += reward.bonus;

      // Keep military strength consistent.
      c.power0 = c.troops0 * c.tech;

      // Recalculate reserve according to the new army.
      if (typeof mwInitializeCountryReserve === "function") {
        mwInitializeCountryReserve(c);
      } else {
        c.reserve0 = (c.reserve0 || 0) + reward.bonus;
        c.reserve = c.reserve0;
      }

      // Update the country's reset/editor baseline.
      if (typeof snapDef === "function") {
        c.def = snapDef(c);
      }

      totalBonus += reward.bonus;
      totalCaptured += reward.capturedCells;

      addLog(
        "🏆 " + c.name +
        " captured " + reward.capturedCells +
        " map cells · +" +
        mwFormatSoldiers(reward.bonus) +
        " permanent soldiers"
      );
    });

    MW_KEEP_REWARD_READY = false;

    updateSideUI();

    setMsg(
      "Victory rewards: +" +
      mwFormatSoldiers(totalBonus) +
      " soldiers · " +
      totalCaptured +
      " territories captured."
    );

    console.log("Victory rewards applied:", MW_KEEP_REWARDS);
  });
}

console.log("Keep Progress victory rewards enabled.");
/* =====================================================
   LIVE WAR CASUALTIES SYSTEM — ALL SCENARIOS
   Counts actual soldiers lost during battles.
   Internal army values are measured in thousands.
   ===================================================== */

// Format casualty numbers as actual soldiers.
function mwFormatCasualties(value) {
  var soldiers = Math.max(
    0,
    Math.round((Number(value) || 0) * 1000)
  );

  return soldiers.toLocaleString("en-US");
}

// Add casualties to a country.
function mwRecordCountryCasualties(country, amount) {
  if (!country) return;

  amount = Number(amount);

  if (!isFinite(amount) || amount <= 0) return;

  country.casualties =
    (Number(country.casualties) || 0) + amount;
}

/* ---------- PATCH ORIGINAL LAND BATTLES ---------- */

function mwPatchCasualtyFunction(fn, changes, label) {
  if (typeof fn !== "function") {
    console.warn("Casualties: function not found:", label);
    return fn;
  }

  var source = fn.toString();
  var changed = 0;

  changes.forEach(function (item) {
    if (source.indexOf(item[0]) >= 0) {
      source = source.replace(item[0], item[1]);
      changed++;
    }
  });

  if (!changed) {
    console.warn("Casualties: no formulas patched in", label);
    return fn;
  }

  try {
    return new Function(
      "return (" + source + ");"
    )();
  } catch (error) {
    console.error("Casualties patch failed:", label, error);
    return fn;
  }
}

// Land battle losses.
if (typeof MW_previousSimTick === "function") {
  MW_previousSimTick = mwPatchCasualtyFunction(
    MW_previousSimTick,
    [
      [
        "A.army = Math.max(0, A.army - lossA);",
        "mwRecordCountryCasualties(A, Math.min(A.army, lossA)); A.army = Math.max(0, A.army - lossA);"
      ],
      [
        "D.army = Math.max(0, D.army - lossD);",
        "mwRecordCountryCasualties(D, Math.min(D.army, lossD)); D.army = Math.max(0, D.army - lossD);"
      ]
    ],
    "Land battles"
  );
}

/* ---------- MISSILE CASUALTIES ---------- */

if (typeof fireSalvo === "function") {
  fireSalvo = mwPatchCasualtyFunction(
    fireSalvo,
    [
      [
        "D.army = Math.max(0, D.army - dmg);",
        "mwRecordCountryCasualties(D, Math.min(D.army, dmg)); D.army = Math.max(0, D.army - dmg);"
      ]
    ],
    "Missile attacks"
  );
}

/* ---------- NAVAL LANDING CASUALTIES ---------- */

if (typeof landing === "function") {
  landing = mwPatchCasualtyFunction(
    landing,
    [
      [
        "D.army = Math.max(0, D.army - lossD);",
        "mwRecordCountryCasualties(D, Math.min(D.army, lossD)); D.army = Math.max(0, D.army - lossD);"
      ],
      [
        "troops = Math.max(0, troops - lossA);",
        "mwRecordCountryCasualties(A, Math.min(troops, lossA)); troops = Math.max(0, troops - lossA);"
      ]
    ],
    "Naval battles"
  );
}

/* ---------- RESET CASUALTIES AT THE START OF EACH WAR ---------- */

var MW_simTickBeforeCasualties = simTick;

simTick = function () {
  if (phase === "war" && tickCount === 0) {
    countries.forEach(function (c) {
      c.casualties = 0;
    });
  }

  return MW_simTickBeforeCasualties.apply(this, arguments);
};

/* ---------- COUNTRY TOOLTIP ---------- */

var MW_showTipBeforeCasualties = showTip;

showTip = function (e, i) {
  MW_showTipBeforeCasualties(e, i);

  if (i < 0 || !land[i]) return;

  var k = owner[i];
  var c = countries[k];
  var tip = rawEl("tip");

  if (!c || !tip || tip.classList.contains("hidden")) return;

  tip.innerHTML +=
    "<br><span style='color:#ff8585;font-weight:800'>" +
    "☠ Casualties: " +
    mwFormatCasualties(c.casualties) +
    "</span>";
};

/* ---------- SIDE COUNTRY LIST ---------- */

var MW_listBeforeCasualties = listHtml;

listHtml = function (side) {
  var html = MW_listBeforeCasualties(side);

  countries.forEach(function (c) {
    if (c.side !== side) return;

    var marker = "<span>" + c.name;
    var start = html.indexOf(marker);

    if (start < 0) return;

    var end = html.indexOf("</em>", start);

    if (end < 0) return;

    var casualtyLine =
      '<small style="display:block;color:#ff8585;' +
      'font-size:9px;font-weight:700;">' +
      '☠ Lost: ' +
      mwFormatCasualties(c.casualties) +
      "</small>";

    html =
      html.slice(0, end) +
      casualtyLine +
      html.slice(end);
  });

  return html;
};

updateSideUI();

console.log("War casualties tracking enabled.");
/* =====================================================
   KEEP PROGRESS — PERMANENT ANNEXATION + FLAG FIX
   ===================================================== */

function mwCommitKeptTerritory() {
  if (!countries.length || !landList.length) return;

  var counts = new Int32Array(countries.length);
  var sumX = new Float64Array(countries.length);
  var sumY = new Float64Array(countries.length);

  // Count the current territory of every country.
  for (var n = 0; n < landList.length; n++) {
    var i = landList[n];
    var k = owner[i];

    if (k < 0 || k >= countries.length) continue;

    var r = (i / COLS) | 0;
    var col = i - r * COLS;

    counts[k]++;
    sumX[k] += col;
    sumY[k] += r;
  }

  // Make current ownership the new permanent baseline.
  ownerInit.set(owner);

  countries.forEach(function (c, k) {
    c.cells = counts[k];
    c.n0 = counts[k];

    c.sx = sumX[k];
    c.sy = sumY[k];

    c.sx0 = sumX[k];
    c.sy0 = sumY[k];

    c.alive = counts[k] > 0;
  });

  // Update flag ownership snapshot.
  if (typeof MW_FLAG_OWNER_SNAPSHOT !== "undefined") {
    MW_FLAG_OWNER_SNAPSHOT.set(owner);
  }

  // Clear old occupation and frontline data.
  frontList.length = 0;
  pending.length = 0;
  flashes.length = 0;

  for (var k = 0; k < tg.length; k++) {
    tg[k].length = 0;
    tsrc[k].length = 0;
  }

  threat.fill(0);
  allyMat.fill(0);
  attMat.fill(0);
  allyCount.fill(0);

  // Rebuild flags using the new country ownership.
  if (
    MW_FLAG_VIEW &&
    typeof mwBuildFlagCountryCache === "function"
  ) {
    mwBuildFlagCountryCache();
  }

  // Redraw both maps.
  dirty = true;
  drawBase();
  dirty = false;

  paintLobbyMap();
  updateSideUI();

  setMsg(
    "Progress saved! Captured territories are now permanently owned."
  );

  console.log("Kept territories annexed successfully.");
}

/* Run AFTER the existing KEEP PROGRESS click handler. */

var mwKeepCommitButton = rawEl("mwKeepProgressButton");

if (mwKeepCommitButton) {
  mwKeepCommitButton.addEventListener("click", function () {
    setTimeout(function () {
      mwCommitKeptTerritory();
    }, 100);
  });
}
/* =====================================================
   STOP WAR + WHITE PEACE
   All scenarios — permanent territorial settlement
   ===================================================== */

var MW_WAR_START_OWNER = new Int16Array(N);
var MW_WAR_START_SAVED = false;

/* ---------- SAVE MAP BEFORE WAR ---------- */

function mwSaveWarStartingTerritory() {
  MW_WAR_START_OWNER.set(owner);
  MW_WAR_START_SAVED = true;
}

// Capture the map before the START WAR button handlers.
var MW_stopWarStartButton = rawEl("btnStart");

if (MW_stopWarStartButton) {
  MW_stopWarStartButton.addEventListener("click", function () {
    if (phase !== "war") {
      mwSaveWarStartingTerritory();
    }
  }, true);
}

// Also support direct calls to startWar().
var MW_stopWarOriginalStart = startWar;

startWar = function () {
  if (phase !== "war" && !MW_WAR_START_SAVED) {
    mwSaveWarStartingTerritory();
  }

  var result = MW_stopWarOriginalStart.apply(this, arguments);
  mwUpdateWarControlButtons();

  return result;
};

/* ---------- RECOUNT TERRITORIES ---------- */

function mwRecountSettledTerritories() {
  var counts = new Int32Array(countries.length);
  var sx = new Float64Array(countries.length);
  var sy = new Float64Array(countries.length);

  for (var n = 0; n < landList.length; n++) {
    var cell = landList[n];
    var k = owner[cell];

    if (k < 0 || k >= countries.length) continue;

    var r = (cell / COLS) | 0;
    var col = cell - r * COLS;

    counts[k]++;
    sx[k] += col;
    sy[k] += r;
  }

  countries.forEach(function (c, k) {
    c.cells = counts[k];
    c.n0 = counts[k];

    c.sx = sx[k];
    c.sy = sy[k];

    c.sx0 = sx[k];
    c.sy0 = sy[k];

    c.alive = counts[k] > 0;

    if (!c.alive) {
      c.army = 0;
      c.missiles = 0;
    }

    sideArr[k] = c.side || 0;
  });

  // The settled map becomes the new permanent baseline.
  ownerInit.set(owner);
}

/* ---------- CLEAR BATTLE DATA ---------- */

function mwClearWarBattleData() {
  fleets = [];
  navalFx = [];
  arcs = [];
  shots = [];
  rockets = [];

  flashes = [];
  frontList = [];
  pending = [];

  threat.fill(0);
  allyMat.fill(0);
  attMat.fill(0);
  allyCount.fill(0);

  for (var k = 0; k < tg.length; k++) {
    tg[k].length = 0;
    tsrc[k].length = 0;
  }

  lastAidLog = -99;
  lastJointLog = -99;
  lastMslLog = {};
}

/* ---------- FINALIZE WAR ---------- */

function mwFinishWarDiplomatically(whitePeace) {
  if (phase !== "war") return;

  if (whitePeace) {
    // Return every territory to its owner at the start of this war.
    if (MW_WAR_START_SAVED) {
      owner.set(MW_WAR_START_OWNER);
    } else {
      owner.set(ownerInit);
    }
  }

  // Stop all fighting.
  phase = "over";
  paused = true;
  acc = 0;

  mwClearWarBattleData();

  // Recalculate the final map ownership.
  // This also updates the next game's starting map.
  mwRecountSettledTerritories();

  // Remove occupation stripes and rebuild national flags.
  if (
    MW_FLAG_VIEW &&
    typeof mwBuildFlagCountryCache === "function"
  ) {
    mwBuildFlagCountryCache();

    if (typeof MW_FLAG_OWNER_SNAPSHOT !== "undefined") {
      MW_FLAG_OWNER_SNAPSHOT.set(owner);
    }
  }

  dirty = true;
  drawBase();
  dirty = false;

  paintLobbyMap();

  updateSideUI();
  updatePauseBtn();
  showMode();

  // Diplomatic end screen.
  if (whitePeace) {
    el("ovTitle").textContent = "🕊 WHITE PEACE";
    el("ovTitle").style.color = "#8ee6bd";

    el("ovText").textContent =
      "All territories returned to their pre-war owners.";
  } else {
    el("ovTitle").textContent = "🛑 WAR STOPPED";
    el("ovTitle").style.color = "#f0c46b";

    el("ovText").textContent =
      "Current territorial control has been confirmed and saved.";
  }

  el("overlay").classList.remove("hidden");

  setMsg(
    whitePeace
      ? "White peace signed. Original borders restored."
      : "War stopped. Current borders saved permanently."
  );

  mwUpdateWarControlButtons();

  console.log(
    whitePeace
      ? "White peace completed."
      : "War stopped and territorial gains saved."
  );
}

/* ---------- BUTTONS ---------- */

function mwUpdateWarControlButtons() {
  var box = rawEl("mwWarDiplomacyControls");

  if (box) {
    box.style.display = phase === "war" ? "flex" : "none";
  }
}

(function () {
  var warPanel = rawEl("war");
  if (!warPanel) return;

  var controls = document.createElement("div");
  controls.id = "mwWarDiplomacyControls";

  controls.style.cssText =
    "display:none;flex-wrap:wrap;gap:8px;" +
    "width:100%;margin-top:10px;";

  var stop = document.createElement("button");
  stop.type = "button";
  stop.textContent = "🛑 STOP WAR";

  stop.style.cssText =
    "flex:1;min-width:120px;padding:11px;" +
    "border:1px solid #d8a34d;border-radius:9px;" +
    "background:linear-gradient(135deg,#a66a20,#704313);" +
    "color:#fff;font-weight:900;letter-spacing:1px;" +
    "cursor:pointer;";

  stop.addEventListener("click", function () {
    mwFinishWarDiplomatically(false);
  });

  var peace = document.createElement("button");
  peace.type = "button";
  peace.textContent = "🕊 WHITE PEACE";

  peace.style.cssText =
    "flex:1;min-width:120px;padding:11px;" +
    "border:1px solid #58c99a;border-radius:9px;" +
    "background:linear-gradient(135deg,#168b60,#075b43);" +
    "color:#fff;font-weight:900;letter-spacing:1px;" +
    "cursor:pointer;";

  peace.addEventListener("click", function () {
    mwFinishWarDiplomatically(true);
  });

  controls.appendChild(stop);
  controls.appendChild(peace);
  warPanel.appendChild(controls);

})();

mwUpdateWarControlButtons();

console.log("STOP WAR and WHITE PEACE installed.");
// FIX: SHOW STOP WAR AND WHITE PEACE BUTTONS
(function () {
  if (document.getElementById("mwDiplomaticControls")) return;

  const panel = document.createElement("div");
  panel.id = "mwDiplomaticControls";

  panel.style.cssText = `
    position: fixed;
    top: 15px;
    right: 15px;
    z-index: 999999;
    display: none;
    gap: 10px;
    padding: 10px;
    background: rgba(15, 20, 30, 0.95);
    border: 1px solid #687386;
    border-radius: 12px;
    box-shadow: 0 4px 18px #0008;
  `;

  function makeButton(id, label, color) {
    const button = document.createElement("button");
    button.id = id;
    button.textContent = label;
    button.style.cssText = `
      padding: 12px 17px;
      border: 0;
      border-radius: 8px;
      background: ${color};
      color: white;
      font-weight: bold;
      cursor: pointer;
      font-size: 13px;
    `;
    return button;
  }

  const stopBtn = makeButton(
    "mwStopWarNowBtn",
    "STOP WAR",
    "#b83232"
  );

  const peaceBtn = makeButton(
    "mwWhitePeaceNowBtn",
    "WHITE PEACE",
    "#3477bd"
  );

  panel.appendChild(stopBtn);
  panel.appendChild(peaceBtn);
  document.body.appendChild(panel);

  function updateButtons() {
    const warRunning =
      typeof phase !== "undefined" && phase === "war";

    panel.style.display = warRunning ? "flex" : "none";
  }

  stopBtn.addEventListener("click", function () {
    if (typeof mwFinishWarDiplomatically === "function") {
      mwFinishWarDiplomatically(false);
    }
    updateButtons();
  });

  peaceBtn.addEventListener("click", function () {
    if (typeof mwFinishWarDiplomatically === "function") {
      mwFinishWarDiplomatically(true);
    }
    updateButtons();
  });

  const startButton = document.getElementById("btnStart");

  if (startButton) {
    startButton.addEventListener("click", function () {
      setTimeout(updateButtons, 100);
    });
  }

  setInterval(updateButtons, 250);
  updateButtons();
})();

/* =====================================================
   AI DEFENSIVE MODE + STRATEGIC WALLS
   All scenarios
   ===================================================== */

(function () {
  if (window.MW_DEFENSE_AI_INSTALLED) return;
  window.MW_DEFENSE_AI_INSTALLED = true;

  if (
    typeof N !== "number" ||
    typeof countries === "undefined" ||
    typeof conquerSim !== "function" ||
    typeof simTick !== "function" ||
    typeof render !== "function"
  ) {
    console.error("Defensive AI: required game systems not found.");
    return;
  }

  // Wall data for the map.
  var wallLevels = new Uint8Array(N);
  var wallCells = [];
  var wallSegments = [];
  var lastWallBuildTick = -1;

  // Reset defensive mode for a new war.
  function resetDefenseAI() {
    countries.forEach(function (c) {
      c.mwDefensiveMode = false;
      c.mwDefenseLevel = 0;
      c.mwWallIntegrity = 0;
      c.mwDefenseLastLog = -999;
    });

    for (var i = 0; i < wallCells.length; i++) {
      wallLevels[wallCells[i]] = 0;
    }

    wallCells = [];
    wallSegments = [];
    lastWallBuildTick = -1;
  }

  // Detect countries that are losing.
  function updateDefensiveModes() {
    if (phase !== "war") return false;

    var changed = false;

    countries.forEach(function (c, k) {
      if (!c.alive || c.side <= 0) return;

      var startingCells = Math.max(1, Number(c.n0) || c.cells);
      var startingArmy = Math.max(1, Number(c.troops0) || 1);

      var territoryLoss = Math.max(
        0,
        1 - c.cells / startingCells
      );

      var armyRatio = Math.max(
        0,
        (Number(c.army) || 0) / startingArmy
      );

      var underPressure =
        typeof threat !== "undefined" && threat[k] > 0;

      var level = 0;

      // Critical situation.
      if (
        territoryLoss >= 0.40 ||
        (underPressure && armyRatio <= 0.22)
      ) {
        level = 3;
      }

      // Serious losses.
      else if (
        territoryLoss >= 0.25 ||
        (underPressure && armyRatio <= 0.40)
      ) {
        level = 2;
      }

      // Early defensive response.
      else if (
        territoryLoss >= 0.12 ||
        (underPressure && armyRatio <= 0.58)
      ) {
        level = 1;
      }

      if (level > 0 && !c.mwDefensiveMode) {
        c.mwDefensiveMode = true;
        c.mwDefenseLevel = level;
        c.mwWallIntegrity = 100;
        c.mwDefenseLastLog = -999;

        addLog(
          "🛡 " + c.name +
          " entered DEFENSIVE MODE · Level " + level
        );

        setMsg(
          c.name + " is losing and has started building strategic walls!"
        );

        changed = true;
      }

      // Defensive mode remains active until the war ends.
      if (c.mwDefensiveMode) {
        if (level > c.mwDefenseLevel) {
          c.mwDefenseLevel = level;
          changed = true;

          addLog(
            "🧱 " + c.name +
            " strengthened its defensive lines · Level " + level
          );
        }

        // Repair walls slowly when there is no active pressure.
        if (!underPressure && c.mwWallIntegrity < 100) {
          c.mwWallIntegrity = Math.min(
            100,
            c.mwWallIntegrity + 0.18
          );
        }
      }
    });

    return changed;
  }

  // Build visible wall segments from the active front lines.
  function rebuildStrategicWalls() {
    if (phase !== "war") {
      for (var q = 0; q < wallCells.length; q++) {
        wallLevels[wallCells[q]] = 0;
      }

      wallCells = [];
      wallSegments = [];
      return;
    }

    // Clear only the cells used by the previous wall.
    for (var old = 0; old < wallCells.length; old++) {
      wallLevels[wallCells[old]] = 0;
    }

    wallCells = [];
    wallSegments = [];

    var seen = new Uint8Array(N);

    for (var attackerK = 0; attackerK < countries.length; attackerK++) {
      var attacker = countries[attackerK];

      if (!attacker.alive || attacker.side <= 0) continue;

      var targets = tg[attackerK] || [];
      var sources = tsrc[attackerK] || [];
      var count = Math.min(targets.length, sources.length);

      for (var n = 0; n < count; n++) {
        var target = targets[n];
        var source = sources[n];

        if (target < 0 || target >= N) continue;
        if (source < 0 || source >= N) continue;

        var defenderK = owner[target];
        var defender = countries[defenderK];

        if (
          !defender ||
          !defender.alive ||
          !defender.mwDefensiveMode ||
          defender.mwWallIntegrity <= 0 ||
          defender.side <= 0 ||
          defender.side === attacker.side
        ) continue;

        var level = defender.mwDefenseLevel || 1;

        if (!seen[target]) {
          seen[target] = 1;
          wallLevels[target] = level;
          wallCells.push(target);

          // Direction from attacker to defender.
          var sr = (source / COLS) | 0;
          var sc = source - sr * COLS;
          var tr = (target / COLS) | 0;
          var tc = target - tr * COLS;

          var dx = tc - sc;
          var dy = tr - sr;
          var len = Math.sqrt(dx * dx + dy * dy) || 1;

          // Wall runs perpendicular to the attack direction.
          var nx = -dy / len;
          var ny = dx / len;

          var cx = (tc + 0.5) * CELL;
          var cy = (tr + 0.5) * CELL;
          var half = CELL * 0.48;

          wallSegments.push({
            x1: cx - nx * half,
            y1: cy - ny * half,
            x2: cx + nx * half,
            y2: cy + ny * half,
            level: level,
            strength: defender.mwWallIntegrity
          });
        }
      }
    }

    lastWallBuildTick = tickCount;
  }

  // Walls reduce the enemy's ability to capture territory.
  var originalConquerSim = conquerSim;

  conquerSim = function (attackerK, target) {
    var defenderK = owner[target];
    var attacker = countries[attackerK];
    var defender = countries[defenderK];

    var wallLevel =
      target >= 0 && target < N
        ? wallLevels[target]
        : 0;

    if (
      wallLevel > 0 &&
      attacker &&
      defender &&
      defender.mwDefensiveMode &&
      defender.mwWallIntegrity > 0 &&
      attacker.side !== defender.side
    ) {
      var attackPower = Math.max(
        0.01,
        attacker.army * attacker.tech
      );

      var defensePower = Math.max(
        0.01,
        defender.army * defender.tech
      );

      var pressure = attackPower / defensePower;

      // Higher wall levels provide stronger protection.
      var blockChance =
        0.42 +
        wallLevel * 0.09 +
        (defender.mwWallIntegrity / 100) * 0.12;

      // A much stronger attacking force can break through.
      blockChance -= Math.min(
        0.22,
        Math.max(0, pressure - 1) * 0.10
      );

      blockChance = Math.max(
        0.25,
        Math.min(0.82, blockChance)
      );

      // Extra losses for attacking troops at the wall.
      var extraLoss = Math.min(
        0.9,
        Math.max(0.02, attacker.army * (
          0.0006 + wallLevel * 0.00025
        ))
      );

      attacker.army = Math.max(
        0,
        attacker.army - extraLoss
      );

      if (Math.random() < blockChance) {
        // The wall holds.
        defender.mwWallIntegrity = Math.max(
          0,
          defender.mwWallIntegrity -
          (4 + Math.min(5, pressure * 2))
        );

        if (
          tickCount - defender.mwDefenseLastLog >= 15
        ) {
          addLog(
            "🧱 " + defender.name +
            "'s strategic wall stopped " +
            attacker.name + "'s advance!"
          );

          defender.mwDefenseLastLog = tickCount;
        }

        return;
      }

      // The attacker broke through this section.
      defender.mwWallIntegrity = Math.max(
        0,
        defender.mwWallIntegrity -
        (12 + Math.min(8, pressure * 2))
      );
    }

    return originalConquerSim.apply(this, arguments);
  };

  // Draw strategic walls over the map.
  var originalRender = render;

  render = function () {
    originalRender.apply(this, arguments);

    if (phase !== "war" || !wallSegments.length) return;

    ctx.save();

    ctx.setTransform(
      view.z, 0, 0, view.z,
      view.x, view.y
    );

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    wallSegments.forEach(function (wall) {
      var width = 5 / Math.max(0.5, view.z);

      // Dark outer wall.
      ctx.beginPath();
      ctx.moveTo(wall.x1, wall.y1);
      ctx.lineTo(wall.x2, wall.y2);
      ctx.lineWidth = width;
      ctx.strokeStyle = "rgba(0,0,0,0.9)";
      ctx.stroke();

      // Bright defensive wall.
      ctx.beginPath();
      ctx.moveTo(wall.x1, wall.y1);
      ctx.lineTo(wall.x2, wall.y2);
      ctx.lineWidth = width * 0.55;

      ctx.strokeStyle =
        wall.level >= 3 ? "#ff765d" :
        wall.level === 2 ? "#ffc65c" :
        "#65d9ff";

      ctx.stroke();

      // Small fortification marks.
      var mx = (wall.x1 + wall.x2) / 2;
      var my = (wall.y1 + wall.y2) / 2;

      ctx.beginPath();
      ctx.arc(mx, my, 1.8 / Math.max(0.5, view.z), 0, Math.PI * 2);
      ctx.fillStyle = "#fff3c2";
      ctx.fill();
    });

    ctx.restore();

    // Defensive status labels.
    var rect = cv.getBoundingClientRect();
    if (!rect.width) return;

    var scale = cv.width / rect.width;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.font = "bold " + Math.round(10 * scale) + "px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    countries.forEach(function (c) {
      if (
        !c.alive ||
        !c.mwDefensiveMode ||
        c.cells <= 0
      ) return;

      var x =
        (c.sx / c.cells + 0.5) * CELL * view.z + view.x;

      var y =
        (c.sy / c.cells + 0.5) * CELL * view.z + view.y;

      if (x < 0 || y < 0 || x > cv.width || y > cv.height) return;

      var label = "🛡 DEFENSIVE MODE";
      var w = ctx.measureText(label).width + 12 * scale;
      var h = 17 * scale;

      ctx.fillStyle = "rgba(5,15,25,0.9)";
      ctx.fillRect(x - w / 2, y - h / 2, w, h);

      ctx.fillStyle = "#ffd06b";
      ctx.fillText(label, x, y);
    });

    ctx.restore();
  };

  // Show defensive status when inspecting a country.
  var originalShowTip = showTip;

  showTip = function (e, i) {
    originalShowTip.apply(this, arguments);

    if (phase !== "war" || i < 0 || !land[i]) return;

    var defender = countries[owner[i]];
    var tip = rawEl("tip");

    if (
      !defender ||
      !tip ||
      !defender.mwDefensiveMode
    ) return;

    tip.innerHTML +=
      "<br><span style='color:#ffd06b;font-weight:900'>" +
      "🛡 DEFENSIVE MODE · LEVEL " +
      defender.mwDefenseLevel +
      "</span>" +
      "<br>Wall strength: " +
      Math.round(defender.mwWallIntegrity) + "%";
  };

  // Add a defensive badge to the country list.
  var originalListHtml = listHtml;

  listHtml = function (side) {
    var html = originalListHtml.apply(this, arguments);

    countries.forEach(function (c) {
      if (
        c.side !== side ||
        !c.mwDefensiveMode
      ) return;

      var marker = "<span>" + c.name;
      var replacement =
        marker +
        ' <small style="color:#ffd06b;font-weight:900;">🛡 DEFENSE</small>';

      html = html.replace(marker, replacement);
    });

    return html;
  };

  // Update mode and wall positions during every war tick.
  var originalSimTick = simTick;

  simTick = function () {
    var changedBefore = updateDefensiveModes();

    if (phase === "war" && changedBefore) {
      rebuildStrategicWalls();
    }

    var result = originalSimTick.apply(this, arguments);

    if (phase === "war") {
      var changedAfter = updateDefensiveModes();

      if (
        changedAfter ||
        tickCount !== lastWallBuildTick
      ) {
        rebuildStrategicWalls();
      }
    } else {
      rebuildStrategicWalls();
    }

    return result;
  };

  // Reset defensive mode before a new war.
  var startButton = rawEl("btnStart");

  if (startButton) {
    startButton.addEventListener("click", function () {
      resetDefenseAI();

      setTimeout(function () {
        if (phase === "war") {
          updateDefensiveModes();

          if (typeof rebuildTargets === "function") {
            rebuildTargets();
          }

          rebuildStrategicWalls();
        }
      }, 100);
    }, true);
  }

  // Also handle direct calls to startWar().
  var previousStartWar = startWar;

  startWar = function () {
    resetDefenseAI();

    var result = previousStartWar.apply(this, arguments);

    if (phase === "war") {
      updateDefensiveModes();

      if (typeof rebuildTargets === "function") {
        rebuildTargets();
      }

      rebuildStrategicWalls();
    }

    return result;
  };

  // Clear defensive mode when returning to setup.
  var previousResetToSetup = resetToSetup;

  resetToSetup = function () {
    var result = previousResetToSetup.apply(this, arguments);
    resetDefenseAI();
    return result;
  };

  console.log("AI DEFENSIVE MODE + STRATEGIC WALLS enabled.");
})();

/* =====================================================
   AIRSTRIKE + BIG EXPLOSION SYSTEM
   Abstract game mechanic — all non-medieval scenarios
   ===================================================== */

(function () {
  if (window.MW_BOMB_SYSTEM_INSTALLED) return;
  window.MW_BOMB_SYSTEM_INSTALLED = true;

  var MW_BOMB_EVENTS = [];
  var MW_BOMB_RADIATION_ZONES = [];
  var MW_BOMB_MAX_EVENTS = 60;
  var MW_BOMB_ACTIVE = false;
  var MW_BOMB_LAST_GLOBAL_TICK = -1;

  function mwBombClamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function mwBombReset() {
    MW_BOMB_EVENTS = [];
   MW_BOMB_RADIATION_ZONES = [];
    MW_BOMB_ACTIVE = false;
    MW_BOMB_LAST_GLOBAL_TICK = -1;

    countries.forEach(function (c) {
      c._mwBombLastTick = -99999;
    });
  }

  // Select an enemy map cell on the active front.
  function mwBombFindTarget(k) {
    var targets = tg[k] || [];

    if (!targets.length) return -1;

    for (var tries = 0; tries < 15; tries++) {
      var cell = targets[
        Math.floor(Math.random() * targets.length)
      ];

      if (cell < 0 || cell >= N) continue;

      var defenderK = owner[cell];
      var defender = countries[defenderK];

      if (
        !defender ||
        !defender.alive ||
        defender.side <= 0 ||
        defender.side === countries[k].side
      ) continue;

      return cell;
    }

    return -1;
  }

  // Calculate the abstract chance of a successful strike.
  function mwBombHitChance(attacker, defender) {
    var chance = 68;

    chance += (attacker.tech - defender.tech) * 8;
    chance -= (Number(defender.adef) || 0.15) * 24;

    // Defensive Mode reduces the chance.
    if (defender.mwDefensiveMode) {
      chance -= 8;
      chance -= (defender.mwDefenseLevel || 1) * 5;

      var wallStrength = Number(defender.mwWallIntegrity) || 0;
      chance -= wallStrength * 0.06;
    }

    return mwBombClamp(chance, 15, 90);
  }

  // Create a visible falling-bomb event.
  function mwBombCreateEvent(attackerK, defenderK, cell, chance) {
    var row = (cell / COLS) | 0;
    var col = cell - row * COLS;

    var x = (col + 0.5) * CELL;
    var y = (row + 0.5) * CELL;

    var successful = Math.random() * 100 < chance;

    MW_BOMB_EVENTS.push({
      attacker: attackerK,
      defender: defenderK,
      cell: cell,

      x: x,
      y: y,

      start: performance.now(),
      duration: 850,

      chance: Math.round(chance),
      successful: successful,

      resolved: false,
      impactAt: 0
    });

    if (MW_BOMB_EVENTS.length > MW_BOMB_MAX_EVENTS) {
      MW_BOMB_EVENTS.shift();
    }
  }

  // Countries periodically attempt a strike.
  function mwBombTryLaunches() {
    if (phase !== "war") return;

    // Modern-style airstrikes are disabled in medieval scenarios.
    if (
      typeof MW_MEDIEVAL_ACTIVE !== "undefined" &&
      MW_MEDIEVAL_ACTIVE
    ) return;

    if (tickCount % 14 !== 0) return;

    var launched = 0;

    for (var k = 0; k < countries.length; k++) {
      if (launched >= 3) break;

      var A = countries[k];

      if (
        !A.alive ||
        A.side <= 0 ||
        !tg[k] ||
        !tg[k].length
      ) continue;

      if (tickCount - (A._mwBombLastTick || -99999) < 28) {
        continue;
      }

      A._mwBombLastTick = tickCount;

      var launchChance = mwBombClamp(
        0.18 + (A.tech - 1) * 0.04,
        0.08,
        0.30
      );

      if (Math.random() > launchChance) continue;

      var target = mwBombFindTarget(k);
      if (target < 0) continue;

      var defenderK = owner[target];
      var D = countries[defenderK];

      if (!D) continue;

      var hitChance = mwBombHitChance(A, D);

      mwBombCreateEvent(
        k,
        defenderK,
        target,
        hitChance
      );

      launched++;
    }
  }

  // Apply abstract game damage after the animation reaches the map.
  function mwBombResolveEvents() {
    var now = performance.now();

    MW_BOMB_EVENTS.forEach(function (event) {
      if (event.resolved) return;

      if (now - event.start < event.duration) return;

      event.resolved = true;
      event.impactAt = now;

      var A = countries[event.attacker];
      var D = countries[event.defender];

      if (!event.successful) {
        if (A && D) {
          addLog(
            "🛡 " + D.name +
            " intercepted an airstrike from " + A.name +
            " · " + event.chance + "% success chance"
          );
        }

        return;
      }

      // The original target must still belong to the defender.
      if (
        !A ||
        !D ||
        !D.alive ||
        owner[event.cell] !== event.defender
      ) {
        addLog("💥 Airstrike missed its original target.");
        return;
      }

      // Abstract percentage-based army damage.
      var damagePercent =
        0.025 +
        Math.min(0.02, Math.max(0, A.tech - 1) * 0.008);

      // Defensive walls absorb part of the game damage.
      if (
        D.mwDefensiveMode &&
        (Number(D.mwWallIntegrity) || 0) > 0
      ) {
        damagePercent *= 0.55;

        D.mwWallIntegrity = Math.max(
          0,
          D.mwWallIntegrity - 10
        );
      }

      var damage = Math.min(
        D.army,
        D.army * damagePercent
      );

      D.army = Math.max(0, D.army - damage);

      if (typeof mwRecordCountryCasualties === "function") {
        mwRecordCountryCasualties(D, damage);
      }

      D.disrupt = Math.max(D.disrupt || 0, 1);
// Create a temporary animated green impact zone.
MW_BOMB_RADIATION_ZONES.push({
  x: event.x,
  y: event.y,
  start: now + 1300,
  end: now + 16000
});

if (MW_BOMB_RADIATION_ZONES.length > 25) {
  MW_BOMB_RADIATION_ZONES.shift();
}
      addLog(
        "💥 AIRSTRIKE HIT: " +
        A.name + " → " + D.name +
        " · " + event.chance + "% success chance" +
        " · " +
        (typeof mwFormatSoldiers === "function"
          ? mwFormatSoldiers(damage)
          : Math.round(damage * 1000).toLocaleString("en-US")) +
        " soldiers affected"
      );

      if (typeof updateSideUI === "function") {
        updateSideUI();
      }
    });

    MW_BOMB_EVENTS = MW_BOMB_EVENTS.filter(function (event) {
      return performance.now() <
        event.start + event.duration + 1100;
    });
  }

  // Draw the bomb falling from above the target.
  function mwBombDrawFalling(event, progress) {
    var startY = event.y - CELL * 18;

    var endY = event.successful
      ? event.y
      : event.y - CELL * 4;

    var x = event.x;
    var y = startY + (endY - startY) * progress;

    var size = 5 / Math.max(0.5, view.z);

    // Falling trail.
    ctx.beginPath();
    ctx.moveTo(x, y - size * 3);
    ctx.lineTo(x, y - size * 7);
    ctx.lineWidth = 2 / Math.max(0.5, view.z);
    ctx.strokeStyle = "rgba(255,190,90,0.8)";
    ctx.stroke();

    // Simple game marker.
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fillStyle = "#26313d";
    ctx.fill();

    ctx.lineWidth = 1 / Math.max(0.5, view.z);
    ctx.strokeStyle = "#fff0a8";
    ctx.stroke();

    // Small bright trail.
    ctx.beginPath();
    ctx.arc(x, y - size * 2, size * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd56b";
    ctx.fill();

    // Show the success percentage while falling.
    ctx.font = (9 / Math.max(0.5, view.z)) + "px Arial";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(
      event.chance + "%",
      x,
      y - size * 5
    );
  }

  // Draw a large, non-graphic explosion effect.
  function mwBombDrawExplosion(event, age) {
    var progress = mwBombClamp(age / 950, 0, 1);
    var x = event.x;
    var y = event.successful
      ? event.y
      : event.y - CELL * 4;

    var fade = 1 - progress;
    var zoom = Math.max(0.5, view.z);

    if (!event.successful) {
      // Small interception ]flash.
      ctx.beginPath();
      ctx.arc(
        x,
        y,
        (5 + progress * 10) / zoom,
        0,
        Math.PI * 2
      );

      ctx.lineWidth = 3 / zoom;
      ctx.strokeStyle = "rgba(100,205,255," + fade + ")";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, 3 / zoom, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(180,235,255," + fade + ")";
      ctx.fill();

      ctx.font = (10 / zoom) + "px Arial";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(170,225,255," + fade + ")";
      ctx.fillText("INTERCEPTED", x, y - 16 / zoom);

      return;
    }

    // Large expanding rings.
    var radius = (8 + 38 * progress) * CELL;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.lineWidth = 5 / zoom;
    ctx.strokeStyle = "rgba(255,155,55," + fade + ")";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, radius * 0.65, 0, Math.PI * 2);
    ctx.lineWidth = 3 / zoom;
    ctx.strokeStyle = "rgba(255,225,125," + (fade * 0.9) + ")";
    ctx.stroke();

    // Bright center flash.
    ctx.beginPath();
    ctx.arc(
      x,
      y,
      (4 + 10 * fade) * CELL,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "rgba(255,205,100," + (fade * 0.3) + ")";
    ctx.fill();

    ctx.font = (11 / zoom) + "px Arial";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,235,175," + fade + ")";
    ctx.fillText("HIT " + event.chance + "%", x, y - radius - 8 / zoom);
  }

 

  // Draw animated green radiation-style game effects.
  function mwBombDrawRadiationZones(now) {
    MW_BOMB_RADIATION_ZONES =
      MW_BOMB_RADIATION_ZONES.filter(function (z) {
        return now < z.end;
      });

    MW_BOMB_RADIATION_ZONES.forEach(function (zone) {
      if (now < zone.start) return;

      var elapsed = now - zone.start;
      var remaining = Math.min(1, (zone.end - now) / 1800);
      var pulse = 0.5 + 0.5 * Math.sin(elapsed / 240);
      var rotation = elapsed / 650;
      var fade = Math.min(1, elapsed / 500) * remaining;

      var x = zone.x;
      var y = zone.y;
      var radius = CELL * (4.5 + pulse * 0.6);

      ctx.save();

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);

      var gradient = ctx.createRadialGradient(
        x, y, radius * 0.08,
        x, y, radius
      );

      gradient.addColorStop(0, "rgba(80,255,100," + (0.28 * fade) + ")");
      gradient.addColorStop(0.6, "rgba(35,210,80," + (0.19 * fade) + ")");
      gradient.addColorStop(1, "rgba(20,130,60,0)");

      ctx.fillStyle = gradient;
      ctx.fill();

      for (var i = 0; i < 3; i++) {
        var ringProgress = (elapsed / 1700 + i / 3) % 1;
        var ringRadius = CELL * (1.4 + ringProgress * 4.3);

        ctx.beginPath();
        ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
        ctx.lineWidth = (2.5 - ringProgress) / Math.max(0.5, view.z);
        ctx.strokeStyle =
          "rgba(100,255,115," +
          ((1 - ringProgress) * 0.75 * fade) + ")";
        ctx.stroke();
      }

      for (var j = 0; j < 12; j++) {
        var angle = rotation + j * Math.PI * 2 / 12;
        var distance = CELL * (2.1 + 1.1 * Math.sin(elapsed / 500 + j));
        var px = x + Math.cos(angle) * distance;
        var py = y + Math.sin(angle) * distance;

        ctx.beginPath();
        ctx.arc(
          px, py,
          (2 + pulse * 1.5) / Math.max(0.5, view.z),
          0, Math.PI * 2
        );

        ctx.fillStyle = "rgba(160,255,145," + fade + ")";
        ctx.shadowColor = "#43ff65";
        ctx.shadowBlur = 9 / Math.max(0.5, view.z);
        ctx.fill();
      }

      ctx.shadowBlur = 12 / Math.max(0.5, view.z);
      ctx.shadowColor = "#38ff59";
      ctx.font = "bold " + (22 / Math.max(0.5, view.z)) + "px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(180,255,160," + fade + ")";
      ctx.fillText("☢", x, y);

      ctx.font = "bold " + (9 / Math.max(0.5, view.z)) + "px Arial";
      ctx.fillStyle = "rgba(190,255,180," + fade + ")";
      ctx.fillText("HAZARD ZONE", x, y + CELL * 1.5);

      ctx.restore();
    });
  }

  // Draw all active bomb and impact effects.
  function mwBombDrawEvents() {
    var now = performance.now();

    MW_BOMB_EVENTS = MW_BOMB_EVENTS.filter(function (event) {
      return now < event.start + event.duration + 1800;
    });

    ctx.save();

    ctx.setTransform(
      view.z, 0, 0, view.z,
      view.x, view.y
    );

    MW_BOMB_EVENTS.forEach(function (event) {
      var elapsed = now - event.start;

      if (elapsed < event.duration) {
        var progress = mwBombClamp(
          elapsed / event.duration,
          0,
          1
        );

        mwBombDrawFalling(event, progress);
      } else {
        mwBombDrawExplosion(
          event,
          elapsed - event.duration
        );
      }
    });

    // Draw green zones after the impact.
    mwBombDrawRadiationZones(now);

    ctx.restore();
  }

  // Connect to the existing simulation.
  var MW_bombOriginalSimTick = simTick;

  simTick = function () {
    var result = MW_bombOriginalSimTick.apply(this, arguments);

    if (phase === "war") {
      if (!MW_BOMB_ACTIVE) {
        MW_BOMB_EVENTS = [];

        countries.forEach(function (c) {
          c._mwBombLastTick = -99999;
        });

        MW_BOMB_ACTIVE = true;
      }

      mwBombTryLaunches();
      mwBombResolveEvents();
    }

    return result;
  };

  // Connect to the existing renderer.
  var MW_bombOriginalRender = render;

  render = function () {
    var result = MW_bombOriginalRender.apply(this, arguments);

    if (
      phase === "war" ||
      MW_BOMB_EVENTS.length ||
      MW_BOMB_RADIATION_ZONES.length
    ) {
      mwBombDrawEvents();
    }

    return result;
  };

  // Clear old effects when restarting.
  var MW_bombOriginalReset = resetToSetup;

  resetToSetup = function () {
    var result = MW_bombOriginalReset.apply(this, arguments);
    mwBombReset();
    return result;
  };

  var startButton = rawEl("btnStart");

  if (startButton) {
    startButton.addEventListener("click", function () {
      if (phase !== "war") {
        mwBombReset();
      }
    }, true);
  }

  console.log("AIRSTRIKE + EXPLOSION + GREEN ZONES enabled.");

})();

/* =====================================================
   WORLD CONQUEST — LIVE BATTLE GUIDE
   Animated tutorial, map legend and event explanations
   ===================================================== */


(function () {
  if (window.MW_LIVE_GUIDE_INSTALLED) return;
  window.MW_LIVE_GUIDE_INSTALLED = true;

  var guideStep = 0;
  var guideSeen = false;
  var guideToastTimer = null;
  var guideLastEvents = Object.create(null);

  var guideSlides = [
    {
      title: "⚔ FRONTLINE & ARMIES",
      text:
        "White flashing squares show the active frontline. " +
        "The soldier numbers near countries show their current active army. " +
        "The numbers can rise or fall during the battle.",
      demo:
        '<div class="mw-demo-front">' +
          '<span></span><span></span><span></span><span></span>' +
        '</div>'
    },
    {
      title: "🟢 ALLIED SUPPORT",
      text:
        "Green dashed lines mean that an allied country is sending reinforcements. " +
        "The moving green dot shows the support traveling between allied countries.",
      demo:
        '<div class="mw-demo-support">' +
          '<span class="mw-demo-node"></span>' +
          '<span class="mw-demo-route"></span>' +
          '<span class="mw-demo-orb"></span>' +
          '<span class="mw-demo-node"></span>' +
        '</div>'
    },
    {
      title: "💥 AIRSTRIKES",
      text:
        "A falling marker is an incoming airstrike. The percentage shows its game success chance. " +
        "Orange expanding rings mean the strike hit. A blue flash marked INTERCEPTED means it was stopped.",
      demo:
        '<div class="mw-demo-bomb">' +
          '<span class="mw-demo-bomb-icon">◆</span>' +
          '<span class="mw-demo-bomb-trail"></span>' +
          '<span class="mw-demo-bomb-ring"></span>' +
        '</div>'
    },
    {
      title: "🧱 STRATEGIC WALLS",
      text:
        "A country losing territory or soldiers can activate Defensive Mode. " +
        "Blue walls are Level 1, yellow walls are Level 2, and red walls are Level 3. " +
        "Walls reduce the chance of enemy territory advances.",
      demo:
        '<div class="mw-demo-walls">' +
          '<span class="mw-wall-blue"></span>' +
          '<span class="mw-wall-yellow"></span>' +
          '<span class="mw-wall-red"></span>' +
        '</div>'
    },
    {
      title: "🚀 MISSILES & EVENT LOG",
      text:
        "Long curved trails show missile animations. " +
        "The event log records important actions, victories, losses and reinforcements. " +
        "You can replay this guide at any time.",
      demo:
        '<div class="mw-demo-rocket">' +
          '<span class="mw-demo-rocket-trail"></span>' +
          '<span class="mw-demo-rocket-icon">➤</span>' +
        '</div>'
    }
  ];

  /* ---------- STYLES ---------- */

  var style = document.createElement("style");

  style.textContent = `
    #mwBattleGuideDock {
      position:fixed;
      z-index:90000;
      right:12px;
      bottom:12px;
      width:min(310px,calc(100vw - 24px));
      padding:13px;
      color:#edf5ff;
      background:rgba(8,19,33,.96);
      border:1px solid rgba(105,165,210,.38);
      border-radius:13px;
      box-shadow:0 8px 30px rgba(0,0,0,.48);
      font-family:Arial,sans-serif;
      backdrop-filter:blur(8px);
      display:none;
    }

    #mwBattleGuideHeader {
      display:flex;
      justify-content:space-between;
      align-items:center;
      gap:8px;
      font-size:12px;
      font-weight:900;
      letter-spacing:1.4px;
      color:#8bd2ff;
      margin-bottom:9px;
    }

    #mwBattleGuideHeader button {
      background:#21364c;
      color:white;
      border:1px solid #49647f;
      border-radius:6px;
      padding:5px 9px;
      cursor:pointer;
    }

    .mw-guide-row {
      display:flex;
      align-items:flex-start;
      gap:9px;
      padding:7px 4px;
      border-bottom:1px solid rgba(255,255,255,.07);
      font-size:11px;
      line-height:1.4;
    }

    .mw-guide-symbol {
      flex:0 0 24px;
      width:24px;
      text-align:center;
      font-size:16px;
    }

    .mw-guide-row b {
      display:block;
      color:#fff;
      font-size:11px;
    }

    .mw-guide-row small {
      display:block;
      color:#a9bbcc;
      font-size:10px;
      margin-top:2px;
    }

    #mwGuideReplay {
      width:100%;
      margin-top:10px;
      padding:9px;
      color:white;
      background:linear-gradient(135deg,#1875ad,#12456e);
      border:1px solid #438fc1;
      border-radius:8px;
      cursor:pointer;
      font-weight:900;
      letter-spacing:1px;
      font-size:10px;
    }

    #mwBattleGuideDock.mw-guide-collapsed #mwBattleGuideBody {
      display:none;
    }

    #mwBattleToast {
      position:fixed;
      z-index:95000;
      top:15px;
      left:50%;
      transform:translate(-50%,-18px);
      opacity:0;
      pointer-events:none;
      width:min(390px,calc(100vw - 24px));
      padding:13px 15px;
      border:1px solid rgba(100,190,240,.45);
      border-left:4px solid #55c7ff;
      border-radius:11px;
      background:rgba(7,19,32,.96);
      color:white;
      box-shadow:0 9px 30px rgba(0,0,0,.48);
      font-family:Arial,sans-serif;
      transition:opacity .25s,transform .25s;
    }

    #mwBattleToast.mw-toast-visible {
      opacity:1;
      transform:translate(-50%,0);
    }

    #mwBattleToast b {
      display:block;
      color:#9ce0ff;
      font-size:12px;
      letter-spacing:1px;
      margin-bottom:5px;
    }

    #mwBattleToast span {
      display:block;
      color:#e0eaf3;
      font-size:12px;
      line-height:1.45;
    }

    #mwGuideIntro {
      position:fixed;
      inset:0;
      z-index:100000;
      display:none;
      align-items:center;
      justify-content:center;
      padding:14px;
      background:rgba(2,8,16,.82);
      font-family:Arial,sans-serif;
      backdrop-filter:blur(5px);
    }

    #mwGuideCard {
      width:min(440px,95vw);
      padding:23px;
      color:#fff;
      background:linear-gradient(145deg,#142a42,#071522);
      border:1px solid rgba(105,190,245,.48);
      border-radius:18px;
      box-shadow:0 22px 70px rgba(0,0,0,.65);
      animation:mwGuideAppear .35s ease;
    }

    @keyframes mwGuideAppear {
      from { opacity:0; transform:translateY(18px) scale(.97); }
      to { opacity:1; transform:translateY(0) scale(1); }
    }

    #mwGuideTitle {
      font-size:18px;
      font-weight:1000;
      letter-spacing:1.6px;
      color:#91dcff;
      margin-bottom:12px;
    }

    #mwGuideText {
      color:#c6d8e8;
      font-size:13px;
      line-height:1.65;
      min-height:65px;
    }

    #mwGuideCounter {
      margin-top:12px;
      color:#86aecb;
      font-size:10px;
      letter-spacing:2px;
      font-weight:900;
    }

    .mw-guide-demo {
      height:95px;
      margin:16px 0;
      position:relative;
      overflow:hidden;
      display:flex;
      align-items:center;
      justify-content:center;
      border:1px solid rgba(120,180,220,.2);
      border-radius:11px;
      background:rgba(2,12,23,.7);
    }

    .mw-demo-front {
      display:flex;
      gap:6px;
      align-items:center;
    }

    .mw-demo-front span {
      width:23px;
      height:23px;
      background:#b9efff;
      border:2px solid white;
      animation:mwFrontPulse .8s infinite alternate;
    }

    .mw-demo-front span:nth-child(even) {
      animation-delay:.4s;
    }

    @keyframes mwFrontPulse {
      from { opacity:.25; box-shadow:0 0 2px #fff; }
      to { opacity:1; box-shadow:0 0 15px #a5eaff; }
    }

    .mw-demo-support {
      width:80%;
      display:flex;
      align-items:center;
      position:relative;
    }

    .mw-demo-node {
      width:17px;
      height:17px;
      background:#44db91;
      border:2px solid white;
      border-radius:50%;
      z-index:2;
    }

    .mw-demo-route {
      flex:1;
      border-top:3px dashed #42dc91;
    }

    .mw-demo-orb {
      position:absolute;
      left:0;
      width:10px;
      height:10px;
      border-radius:50%;
      background:#d5ffe7;
      box-shadow:0 0 13px #43ff9a;
      animation:mwAidMove 2s linear infinite;
    }

    @keyframes mwAidMove {
      from { left:8px; }
      to { left:calc(100% - 17px); }
    }

    .mw-demo-bomb {
      position:relative;
      width:100%;
      height:100%;
      display:flex;
      justify-content:center;
    }

    .mw-demo-bomb-icon {
      position:absolute;
      top:5px;
      color:#ffd36c;
      font-size:22px;
      animation:mwBombFall 1.2s ease-in infinite;
    }

    .mw-demo-bomb-trail {
      position:absolute;
      top:27px;
      height:42px;
      border-left:2px solid rgba(255,180,80,.7);
    }

    .mw-demo-bomb-ring {
      position:absolute;
      bottom:2px;
      width:14px;
      height:14px;
      border:2px solid #ffad54;
      border-radius:50%;
      animation:mwBombRing 1.2s ease-out infinite;
    }

    @keyframes mwBombFall {
      0% { transform:translateY(-2px); }
      80%,100% { transform:translateY(55px); }
    }

    @keyframes mwBombRing {
      0% { width:8px;height:8px;opacity:1; }
      100% { width:70px;height:70px;opacity:0; }
    }

    .mw-demo-walls {
      display:flex;
      align-items:center;
      gap:16px;
    }

    .mw-demo-walls span {
      width:65px;
      height:9px;
      border:2px solid #fff;
      border-radius:3px;
      animation:mwWallPulse 1s infinite alternate;
    }

    .mw-wall-blue { background:#65d9ff; }
    .mw-wall-yellow { background:#ffc65c; }
    .mw-wall-red { background:#ff765d; }

    @keyframes mwWallPulse {
      from { opacity:.35; }
      to { opacity:1; box-shadow:0 0 13px currentColor; }
    }

    .mw-demo-rocket {
      position:relative;
      width:80%;
      height:30px;
    }

    .mw-demo-rocket-trail {
      position:absolute;
      left:0;
      top:14px;
      width:100%;
      border-top:3px solid rgba(255,170,90,.7);
      transform:rotate(-9deg);
    }

    .mw-demo-rocket-icon {
      position:absolute;
      right:0;
      top:-3px;
      font-size:26px;
      color:#ffcc81;
      animation:mwRocketMove 1.4s ease-in-out infinite alternate;
    }

    @keyframes mwRocketMove {
      from { transform:translate(-60px,10px); }
      to { transform:translate(0,-5px); }
    }

    #mwGuideButtons {
      display:flex;
    }

    #mwGuideButtons button {
      flex:1;
      min-width:75px;
      padding:10px 8px;
      border-radius:8px;
      border:1px solid #496d89;
      background:#203b55;
      color:white;
      font-weight:900;
      cursor:pointer;
      font-size:10px;
    }

    #mwGuideNext {
      background:linear-gradient(135deg,#168bcb,#12527e)!important;
    }

    @media(max-width:600px) {
      #mwBattleGuideDock {
        right:6px;
        bottom:6px;
        width:min(265px,calc(100vw - 12px));
        padding:9px;
      }

      .mw-guide-row {
        padding:5px 2px;
      }

      #mwGuideCard {
        padding:17px;
      }

      #mwGuideTitle {
        font-size:15px;
      }
    }
  `;

  document.head.appendChild(style);

  /* ---------- BATTLE GUIDE PANEL ---------- */

  var dock = document.createElement("div");
  dock.id = "mwBattleGuideDock";

  dock.innerHTML = `
    <div id="mwBattleGuideHeader">
      <span>📘 LIVE BATTLE GUIDE</span>
      <button id="mwGuideCollapse" type="button">−</button>
    </div>

    <div id="mwBattleGuideBody">

      <div class="mw-guide-row">
        <span class="mw-guide-symbol">⬜</span>
        <div>
          <b>Flashing white squares</b>
          <small>Active frontline positions.</small>
        </div>
      </div>

      <div class="mw-guide-row">
        <span class="mw-guide-symbol" style="color:#42dc91">🟢</span>
        <div>
          <b>Green dashed lines</b>
          <small>Allied reinforcements traveling between countries.</small>
        </div>
      </div>

      <div class="mw-guide-row">
        <span class="mw-guide-symbol">🧱</span>
        <div>
          <b>Colored strategic walls</b>
          <small>Blue = Level 1 · Yellow = Level 2 · Red = Level 3.</small>
        </div>
      </div>

      <div class="mw-guide-row">
        <span class="mw-guide-symbol">⬇️</span>
        <div>
          <b>Falling bomb + percentage</b>
          <small>Incoming airstrike and its game success chance.</small>
        </div>
      </div>

      <div class="mw-guide-row">
        <span class="mw-guide-symbol" style="color:#ffad54">🟠</span>
        <div>
          <b>Orange expanding rings</b>
          <small>Airstrike successfully hit its target.</small>
        </div>
      </div>

      <div class="mw-guide-row">
        <span class="mw-guide-symbol" style="color:#72d8ff">🔵</span>
        <div>
          <b>Blue flash</b>
          <small>Airstrike intercepted. No successful hit.</small>
        </div>
      </div>

      <div class="mw-guide-row">
        <span class="mw-guide-symbol">🚀</span>
        <div>
          <b>Curved rocket trail</b>
          <small>Missile animation, separate from airstrikes.</small>
        </div>
      </div>

      <div class="mw-guide-row">
        <span class="mw-guide-symbol">⚔️</span>
        <div>
          <b>Army numbers near the front</b>
          <small>Current active soldiers, not reserve soldiers.</small>
        </div>
      </div>

      <button id="mwGuideReplay" type="button">
        ▶ REPLAY BATTLE GUIDE
      </button>
    </div>
  `;

  document.body.appendChild(dock);

  var toast = document.createElement("div");
  toast.id = "mwBattleToast";
  toast.innerHTML = "<b></b><span></span>";
  document.body.appendChild(toast);

  /* ---------- INTRO TUTORIAL ---------- */

  var intro = document.createElement("div");
  intro.id = "mwGuideIntro";

  intro.innerHTML = `
    <div id="mwGuideCard">
      <div id="mwGuideTitle"></div>
      <div id="mwGuideText"></div>
      <div class="mw-guide-demo" id="mwGuideDemo"></div>
      <div id="mwGuideCounter"></div>

      <div id="mwGuideButtons">
        <button id="mwGuideSkip" type="button">SKIP</button>
        <button id="mwGuideBack" type="button">BACK</button>
        <button id="mwGuideNext" type="button">NEXT →</button>
      </div>
    </div>
  `;

  document.body.appendChild(intro);

  var titleEl = document.getElementById("mwGuideTitle");
  var textEl = document.getElementById("mwGuideText");
  var demoEl = document.getElementById("mwGuideDemo");
  var counterEl = document.getElementById("mwGuideCounter");
  var backBtn = document.getElementById("mwGuideBack");
  var nextBtn = document.getElementById("mwGuideNext");

  function guideOpenStep(index) {
    guideStep = Math.max(
      0,
      Math.min(guideSlides.length - 1, index)
    );

    var slide = guideSlides[guideStep];

    titleEl.textContent = slide.title;
    textEl.textContent = slide.text;
    demoEl.innerHTML = slide.demo;

    counterEl.textContent =
      "BATTLE GUIDE · " +
      (guideStep + 1) +
      " / " +
      guideSlides.length;

    backBtn.style.display = guideStep === 0 ? "none" : "";
    nextBtn.textContent =
      guideStep === guideSlides.length - 1
        ? "FINISH ✓"
        : "NEXT →";

    intro.style.display = "flex";
  }

  function guideClose() {
    intro.style.display = "none";

    try {
      localStorage.setItem("mw_battle_guide_seen_v1", "yes");
    } catch (e) {}
  }

  function guideReplay() {
    guideOpenStep(0);
  }

  backBtn.addEventListener("click", function () {
    guideOpenStep(guideStep - 1);
  });

  nextBtn.addEventListener("click", function () {
    if (guideStep >= guideSlides.length - 1) {
      guideClose();
    } else {
      guideOpenStep(guideStep + 1);
    }
  });

  document.getElementById("mwGuideSkip").addEventListener(
    "click",
    guideClose
  );

  document.getElementById("mwGuideReplay").addEventListener(
    "click",
    guideReplay
  );

  document.getElementById("mwGuideCollapse").addEventListener(
    "click",
    function () {
      dock.classList.toggle("mw-guide-collapsed");

      this.textContent =
        dock.classList.contains("mw-guide-collapsed")
          ? "+"
          : "−";
    }
  );

  /* ---------- AUTOMATIC EVENT EXPLANATIONS ---------- */

  function guideNotify(title, message, key) {
    var now = Date.now();
    key = key || title;

    // Avoid repeating the same explanation too frequently.
    if (
      guideLastEvents[key] &&
      now - guideLastEvents[key] < 2500
    ) return;

    guideLastEvents[key] = now;

    var b = toast.querySelector("b");
    var s = toast.querySelector("span");

    b.textContent = title;
    s.textContent = message;

    toast.classList.remove("mw-toast-visible");

    void toast.offsetWidth;

    toast.classList.add("mw-toast-visible");

    if (guideToastTimer) {
      clearTimeout(guideToastTimer);
    }

    guideToastTimer = setTimeout(function () {
      toast.classList.remove("mw-toast-visible");
    }, 3900);
  }

  function guideExplainLog(message) {
    if (typeof message !== "string") return;

    var m = message.toLowerCase();

    if (m.indexOf("entered defensive mode") !== -1) {
      guideNotify(
        "🛡 DEFENSIVE MODE ACTIVATED",
        "This country is losing soldiers or territory. Its AI has started building strategic walls.",
        "defense"
      );

    } else if (m.indexOf("strategic wall stopped") !== -1) {
      guideNotify(
        "🧱 WALL HELD!",
        "The defensive wall stopped an enemy advance. Its strength can decrease after repeated attacks.",
        "wallheld"
      );

    } else if (m.indexOf("strengthened its defensive lines") !== -1) {
      guideNotify(
        "🧱 DEFENSE UPGRADED",
        "The country has suffered heavier losses. Its strategic walls have reached a higher defense level.",
        "wallupgrade"
      );

    } else if (m.indexOf("airstrike hit:") !== -1) {
      guideNotify(
        "💥 AIRSTRIKE HIT",
        "The orange expanding rings show a successful hit. The target's active army has been reduced.",
        "bombhit"
      );

    } else if (m.indexOf("intercepted an airstrike") !== -1) {
      guideNotify(
        "🔵 AIRSTRIKE INTERCEPTED",
        "The blue flash means the airstrike was stopped before a successful hit.",
        "bombintercept"
      );

    } else if (m.indexOf("airstrike missed") !== -1) {
      guideNotify(
        "💨 AIRSTRIKE MISSED",
        "The original target changed ownership before impact, so the strike had no effect.",
        "bombmiss"
      );

    } else if (
      m.indexOf("air cover to") !== -1 &&
      m.indexOf("sent") !== -1
    ) {
      guideNotify(
        "🟢 ALLIED REINFORCEMENTS",
        "An allied country is sending soldiers and support. Follow the green dashed line and moving dot on the map.",
        "allysupport"
      );

    } else if (m.indexOf("joint offensive") !== -1) {
      guideNotify(
        "⚔ ALLIED OFFENSIVE",
        "Several countries on the same side are attacking a shared enemy front.",
        "joint"
      );

    } else if (
      m.indexOf("fired") !== -1 &&
      m.indexOf("missiles") !== -1
    ) {
      guideNotify(
        "🚀 MISSILE LAUNCH",
        "Follow the curved rocket trail. This is a missile animation, not the falling airstrike marker.",
        "missile"
      );

    } else if (m.indexOf("was eliminated by") !== -1) {
      guideNotify(
        "🏳 COUNTRY ELIMINATED",
        "This country has lost all of its map territory and can no longer fight.",
        "eliminated"
      );

    } else if (m.indexOf("mobilized") !== -1 &&
               m.indexOf("reserve soldiers") !== -1) {
      guideNotify(
        "🪖 RESERVES MOBILIZED",
        "The country is moving reserve soldiers into its active army to reinforce its strength.",
        "reserve"
      );
    }
  }

  var originalGuideAddLog = addLog;

  addLog = function (message) {
    var result = originalGuideAddLog.apply(this, arguments);

    guideExplainLog(message);

    return result;
  };

  /* ---------- LABEL GREEN ALLIED ROUTES ON THE MAP ---------- */

  function guideDrawAllyLabels() {
    if (phase !== "war" || !arcs || !arcs.length) return;
    if (view.z < 1.15) return;

    var now = performance.now();
    var drawn = 0;

    ctx.save();

    ctx.setTransform(
      view.z, 0, 0, view.z,
      view.x, view.y
    );

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold " +
      (9 / Math.max(.5, view.z)) +
      "px Arial";

    for (var n = arcs.length - 1; n >= 0 && drawn < 2; n--) {
      var arc = arcs[n];

      if (now - arc.t > 1150) continue;

      var A = countries[arc.a];
      var B = countries[arc.b];

      if (!A || !B || A.cells <= 0 || B.cells <= 0) continue;

      var x1 = (A.sx / A.cells + .5) * CELL;
      var y1 = (A.sy / A.cells + .5) * CELL;

      var x2 = (B.sx / B.cells + .5) * CELL;
      var y2 = (B.sy / B.cells + .5) * CELL;

      var dx = x2 - x1;
      var dy = y2 - y1;

      var mx = (x1 + x2) / 2;
      var my = (y1 + y2) / 2 -
        Math.sqrt(dx * dx + dy * dy) * .25;

      ctx.fillStyle = "rgba(3,45,30,.92)";

      var width = 82 / Math.max(.5, view.z);
      var height = 15 / Math.max(.5, view.z);

      ctx.fillRect(
        mx - width / 2,
        my - height / 2,
        width,
        height
      );

      ctx.fillStyle = "#8affbd";
      ctx.fillText("ALLY SUPPORT", mx, my);

      drawn++;
    }

    ctx.restore();
  }

  var originalGuideRender = render;

  render = function () {
    var result = originalGuideRender.apply(this, arguments);

    guideDrawAllyLabels();

    return result;
  };

  /* ---------- SHOW GUIDE WHEN WAR BEGINS ---------- */

  try {
    guideSeen =
      localStorage.getItem("mw_battle_guide_seen_v1") === "yes";
  } catch (e) {
    guideSeen = false;
  }

  var guideIntroStarted = false;

  function guideUpdateVisibility() {
    dock.style.display =
      phase === "war" || phase === "over"
        ? "block"
        : "none";
  }

  var originalGuideSimTick = simTick;

  simTick = function () {
    var result = originalGuideSimTick.apply(this, arguments);

    guideUpdateVisibility();

    if (
      phase === "war" &&
      !guideSeen &&
      !guideIntroStarted
    ) {
      guideIntroStarted = true;

      setTimeout(function () {
        if (phase === "war") {
          guideOpenStep(0);
        }
      }, 500);
    }

    return result;
  };

  // Make the guide available after loading the game too.
  guideUpdateVisibility();

  console.log(
    "LIVE BATTLE GUIDE installed: tutorial, map legend and event explanations."
  );
})();

/* =====================================================
   WORLD CONQUEST — SILO + GREEN ROCKET TRAIL VISUALS
   Arcade-style visual effects only.
   ===================================================== */

(function () {
  if (window.MW_SILO_VISUALS_INSTALLED) return;
  window.MW_SILO_VISUALS_INSTALLED = true;

  if (
    typeof rockets === "undefined" ||
    typeof launchRocket !== "function" ||
    typeof msPoint !== "function"
  ) {
    console.error("Silo visuals: required functions missing.");
    return;
  }

  var siloAnchors = [];
  var siloLaunchEvents = [];
  var activeLaunchCountry = -1;
  var lastLaunchTick = {};
  var previousWarPhase = false;

  /* ---------- FIND COUNTRY SILO POSITIONS ---------- */

  function rebuildSiloAnchors() {
    siloAnchors = new Array(countries.length).fill(-1);

    var bestDistance = new Float64Array(countries.length);
    bestDistance.fill(Infinity);

    var centers = countries.map(function (c) {
      return {
        x: c.sx / Math.max(1, c.cells),
        y: c.sy / Math.max(1, c.cells)
      };
    });

    // Find a real land cell close to each country's center.
    for (var n = 0; n < landList.length; n++) {
      var cell = landList[n];
      var k = owner[cell];

      if (k < 0 || k >= countries.length) continue;

      var r = (cell / COLS) | 0;
      var col = cell - r * COLS;

      var dx = col - centers[k].x;
      var dy = r - centers[k].y;
      var dist = dx * dx + dy * dy;

      if (dist < bestDistance[k]) {
        bestDistance[k] = dist;
        siloAnchors[k] = cell;
      }
    }
  }

  /* ---------- CONNECT MAP BUILDERS ---------- */

  if (typeof buildWorld === "function") {
    var oldSiloBuildWorld = buildWorld;

    buildWorld = function () {
      var result = oldSiloBuildWorld.apply(this, arguments);
      rebuildSiloAnchors();
      return result;
    };
  }

  if (typeof mwBuildHistoricalWorld === "function") {
    var oldSiloHistoricalBuilder = mwBuildHistoricalWorld;

    mwBuildHistoricalWorld = function () {
      var result = oldSiloHistoricalBuilder.apply(this, arguments);
      rebuildSiloAnchors();
      return result;
    };
  }

  /* ---------- COUNTRY SILO ICON ---------- */

  function drawSiloIcon(x, y, country, zoom) {
    var size = CELL * 0.8;
    var scale = Math.max(0.65, Math.min(1.4, zoom));

    // Soft green glow.
    ctx.save();

    ctx.shadowColor = "#35ff99";
    ctx.shadowBlur = 15 / scale;

    ctx.beginPath();
    ctx.arc(x, y, size * 0.75, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(25,210,105,0.15)";
    ctx.fill();

    ctx.restore();

    // Abstract launch facility marker.
    ctx.save();

    ctx.fillStyle = "#092c24";
    ctx.strokeStyle = "#60ffa9";
    ctx.lineWidth = 1.8 / scale;

    ctx.beginPath();
    ctx.roundRect(
      x - size * 0.45,
      y - size * 0.25,
      size * 0.9,
      size * 0.7,
      3 / scale
    );
    ctx.fill();
    ctx.stroke();

    // Center light.
    ctx.beginPath();
    ctx.arc(
      x,
      y - size * 0.05,
      size * 0.13,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#baffd5";
    ctx.fill();

    ctx.shadowColor = "#45ff9f";
    ctx.shadowBlur = 9 / scale;
    ctx.stroke();

    ctx.restore();

    // Label only when zoomed in.
    if (zoom >= 1.6) {
      ctx.save();

      ctx.font = "bold " + (8 / scale) + "px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";

      ctx.lineWidth = 3 / scale;
      ctx.strokeStyle = "rgba(0,0,0,0.9)";
      ctx.strokeText("SILO", x, y - size * 0.4);

      ctx.fillStyle = "#8dffbd";
      ctx.fillText("SILO", x, y - size * 0.4);

      ctx.restore();
    }
  }

  function drawAllSilos() {
    if (phase !== "war") return;

    if (
      typeof MW_MEDIEVAL_ACTIVE !== "undefined" &&
      MW_MEDIEVAL_ACTIVE
    ) return;

    if (siloAnchors.length !== countries.length) {
      rebuildSiloAnchors();
    }

    var zoom = view.z;

    ctx.save();
    ctx.setTransform(
      zoom, 0, 0, zoom,
      view.x, view.y
    );

    for (var k = 0; k < countries.length; k++) {
      var c = countries[k];
      var cell = siloAnchors[k];

      if (
        !c.alive ||
        c.side <= 0 ||
        (c.msl0 || 0) <= 0 ||
        cell < 0 ||
        owner[cell] !== k
      ) continue;

      var r = (cell / COLS) | 0;
      var col = cell - r * COLS;

      drawSiloIcon(
        (col + 0.5) * CELL,
        (r + 0.5) * CELL,
        c,
        zoom
      );
    }

    ctx.restore();
  }

  /* ---------- CAPTURE WHICH COUNTRY IS LAUNCHING ---------- */

  function wrapLaunchOwner(functionName) {
    var oldFunction = window[functionName];

    if (typeof oldFunction !== "function") return;

    window[functionName] = function (k) {
      var previous = activeLaunchCountry;
      activeLaunchCountry = k;

      try {
        return oldFunction.apply(this, arguments);
      } finally {
        activeLaunchCountry = previous;
      }
    };
  }

  wrapLaunchOwner("fireSalvo");
  wrapLaunchOwner("missileShip");

  /* ---------- ADD SILO ORIGIN TO EXISTING ROCKET ---------- */

  var oldLaunchRocket = launchRocket;

  launchRocket = function (
    src,
    target,
    jitter,
    intercepted,
    side,
    delay,
    duration
  ) {
    if (siloAnchors.length !== countries.length) {
      rebuildSiloAnchors();
    }

    var result = oldLaunchRocket.apply(this, arguments);

    var missile = rockets[rockets.length - 1];

    if (!missile) return result;

    var k = activeLaunchCountry;

    if (
      k >= 0 &&
      countries[k] &&
      siloAnchors[k] >= 0
    ) {
      var cell = siloAnchors[k];
      var r = (cell / COLS) | 0;
      var col = cell - r * COLS;

      // This changes only the displayed flight origin.
      missile.x1 = (col + 0.5) * CELL;
      missile.y1 = (r + 0.5) * CELL;

      missile._mwSiloCountry = k;

      // One launch glow per country per simulation tick.
      var launchKey = k + ":" + tickCount;

      if (lastLaunchTick[launchKey] !== true) {
        lastLaunchTick[launchKey] = true;

        siloLaunchEvents.push({
          x: missile.x1,
          y: missile.y1,
          side: side,
          start: performance.now(),
          duration: 950
        });
      }
    }

    return result;
  };

  /* ---------- DRAW LAUNCH GLOW ---------- */

  function drawSiloLaunchEffects(now) {
    siloLaunchEvents = siloLaunchEvents.filter(function (event) {
      return now - event.start < event.duration;
    });

    ctx.save();

    ctx.setTransform(
      view.z, 0, 0, view.z,
      view.x, view.y
    );

    siloLaunchEvents.forEach(function (event) {
      var p = Math.max(
        0,
        Math.min(1, (now - event.start) / event.duration)
      );

      var alpha = 1 - p;
      var radius = CELL * (0.5 + p * 2.3);

      // Expanding launch ring.
      ctx.beginPath();
      ctx.arc(event.x, event.y, radius, 0, Math.PI * 2);
      ctx.lineWidth = 3 / view.z;
      ctx.strokeStyle =
        "rgba(75,255,165," + alpha + ")";
      ctx.stroke();

      // Vertical light column, purely decorative.
      ctx.beginPath();
      ctx.moveTo(event.x, event.y);
      ctx.lineTo(
        event.x,
        event.y - CELL * (1.5 + p * 2)
      );

      ctx.lineWidth = 2 / view.z;
      ctx.strokeStyle =
        "rgba(125,255,190," + (alpha * 0.65) + ")";
      ctx.stroke();

      // Small flash at the facility.
      ctx.beginPath();
      ctx.arc(
        event.x,
        event.y,
        (4 + 8 * alpha) / view.z,
        0,
        Math.PI * 2
      );

      ctx.fillStyle =
        "rgba(190,255,220," + alpha + ")";
      ctx.fill();
    });

    ctx.restore();
  }

  /* ---------- GREEN ROCKET TRAIL ---------- */

  function drawGreenRocketTrail(missile, now) {
    if (!missile || !missile.dur) return;

    var progress = (now - missile.t0) / missile.dur;

    if (progress < 0) return;

    var maxProgress = missile.ic
      ? Math.min(progress, 0.62)
      : Math.min(progress, 1);

    var start = Math.max(0, maxProgress - 0.28);

    if (maxProgress <= start) return;

    ctx.save();

    // Green luminous trail.
    ctx.beginPath();

    var points = 15;

    for (var n = 0; n <= points; n++) {
      var u = start +
        (maxProgress - start) * (n / points);

      var point = msPoint(missile, u);

      if (n === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
    }

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.shadowColor = "#39ff91";
    ctx.shadowBlur = 14 / view.z;

    ctx.strokeStyle = "rgba(50,255,135,0.85)";
    ctx.lineWidth = 4 / view.z;
    ctx.stroke();

    // Bright inner line.
    ctx.shadowBlur = 5 / view.z;
    ctx.strokeStyle = "rgba(190,255,215,0.95)";
    ctx.lineWidth = 1.4 / view.z;
    ctx.stroke();

    // Moving green particles behind the rocket.
    for (var q = 1; q <= 5; q++) {
      var u2 = maxProgress - q * 0.035;

      if (u2 < 0) continue;

      var particle = msPoint(missile, u2);
      var alpha = 1 - q / 6;

      ctx.beginPath();

      ctx.arc(
        particle.x,
        particle.y,
        (2.8 - q * 0.3) / view.z,
        0,
        Math.PI * 2
      );

      ctx.fillStyle =
        "rgba(95,255,165," + alpha + ")";
      ctx.fill();
    }

    // Rocket head.
    var head = msPoint(missile, maxProgress);

    ctx.beginPath();
    ctx.arc(
      head.x,
      head.y,
      4 / view.z,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#e0ffe9";
    ctx.shadowColor = "#46ffa0";
    ctx.shadowBlur = 15 / view.z;
    ctx.fill();

    ctx.restore();
  }

  /* ---------- DRAW ALL ROCKET TRAILS ---------- */

  function drawAllRocketTrails() {
    if (phase !== "war" || !rockets.length) return;

    var now = performance.now();

    ctx.save();

    ctx.setTransform(
      view.z, 0, 0, view.z,
      view.x, view.y
    );

    rockets.forEach(function (missile) {
      drawGreenRocketTrail(missile, now);
    });

    ctx.restore();
  }

  /* ---------- DRAW EVERYTHING ON TOP OF THE MAP ---------- */

  var oldRender = render;

  render = function () {
    var result = oldRender.apply(this, arguments);

    if (phase === "war") {
      drawAllSilos();
      drawSiloLaunchEffects(performance.now());
      drawAllRocketTrails();
    }

    return result;
  };

  /* ---------- RESET VISUAL EVENTS ---------- */

  var oldReset = resetToSetup;

  resetToSetup = function () {
    var result = oldReset.apply(this, arguments);

    siloLaunchEvents = [];
    lastLaunchTick = {};
    rebuildSiloAnchors();

    return result;
  };

  // Initial map setup.
  if (landList.length) {
    rebuildSiloAnchors();
  }

  console.log(
    "SILO ICONS + GREEN ROCKET TRAILS + LAUNCH ANIMATIONS enabled."
  );
})();

function drawSiloIcon(x, y, country, zoom) {
  var size = CELL * 0.72;
  var t = performance.now() / 1000;
  var pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
  var rotation = t * 0.9;

  ctx.save();
  ctx.translate(x, y);

  // Ground shadow.
  ctx.beginPath();
  ctx.ellipse(
    0, size * 0.18,
    size * 1.05, size * 0.43,
    0, 0, Math.PI * 2
  );
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fill();

  // Glowing energy platform.
  ctx.save();
  ctx.shadowColor = "#38ff9b";
  ctx.shadowBlur = size * (0.35 + pulse * 0.35);

  ctx.beginPath();
  ctx.ellipse(
    0, 0,
    size, size * 0.48,
    0, 0, Math.PI * 2
  );
  ctx.fillStyle = "#073d30";
  ctx.fill();

  ctx.lineWidth = Math.max(0.7, size * 0.09);
  ctx.strokeStyle = "#45ffa7";
  ctx.stroke();
  ctx.restore();

  // Outer animated rings.
  ctx.save();
  ctx.rotate(rotation);

  for (var i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.ellipse(
      0, 0,
      size * (1.12 + i * 0.12),
      size * (0.51 + i * 0.08),
      0, i * Math.PI, i * Math.PI + Math.PI * 1.35
    );

    ctx.strokeStyle = i === 0
      ? "rgba(115,255,190,0.95)"
      : "rgba(50,210,145,0.55)";

    ctx.lineWidth = Math.max(0.7, size * 0.045);
    ctx.stroke();
  }

  ctx.restore();

  // Central futuristic launch structure.
  ctx.save();

  ctx.shadowColor = "#42ffae";
  ctx.shadowBlur = size * (0.35 + pulse * 0.45);

  var body = ctx.createLinearGradient(
    0, -size * 1.35,
    0, size * 0.25
  );

  body.addColorStop(0, "#c4ffe0");
  body.addColorStop(0.25, "#43df9c");
  body.addColorStop(0.7, "#087958");
  body.addColorStop(1, "#063b35");

  ctx.beginPath();
  ctx.moveTo(0, -size * 1.4);
  ctx.lineTo(size * 0.48, -size * 0.72);
  ctx.lineTo(size * 0.34, size * 0.12);
  ctx.lineTo(-size * 0.34, size * 0.12);
  ctx.lineTo(-size * 0.48, -size * 0.72);
  ctx.closePath();

  ctx.fillStyle = body;
  ctx.fill();

  ctx.lineWidth = Math.max(0.7, size * 0.06);
  ctx.strokeStyle = "#c2ffe0";
  ctx.stroke();

  // Bright central energy line.
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.05);
  ctx.lineTo(0, size * 0.02);
  ctx.strokeStyle = "#e2fff0";
  ctx.lineWidth = Math.max(0.8, size * 0.09);
  ctx.stroke();

  ctx.restore();

  // Small pulsing light above the structure.
  ctx.save();

  ctx.globalAlpha = 0.45 + pulse * 0.55;
  ctx.shadowColor = "#8affc1";
  ctx.shadowBlur = size * 0.65;

  ctx.beginPath();
  ctx.arc(
    0,
    -size * 1.42,
    size * (0.09 + pulse * 0.045),
    0,
    Math.PI * 2
  );

  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  // Three animated orbiting energy particles.
  for (var j = 0; j < 3; j++) {
    var angle = rotation * (j % 2 ? -1 : 1) +
      j * Math.PI * 2 / 3;

    var px = Math.cos(angle) * size * 0.83;
    var py = Math.sin(angle) * size * 0.37;

    ctx.save();
    ctx.shadowColor = "#48ffad";
    ctx.shadowBlur = size * 0.4;

    ctx.beginPath();
    ctx.arc(
      px, py,
      size * 0.075,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#caffdf";
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/* =====================================================
   WORLD CONQUEST — SANDBOX: METEOR SHOWER
   Population loss + black craters + screen shake
   ===================================================== */

(function () {
  if (window.MW_METEOR_SANDBOX_INSTALLED) return;
  window.MW_METEOR_SANDBOX_INSTALLED = true;

  if (
    typeof countries === "undefined" ||
    typeof landList === "undefined" ||
    typeof render !== "function" ||
    typeof resetToSetup !== "function"
  ) {
    console.error("Meteor Sandbox: game systems missing.");
    return;
  }

  var meteorEvents = [];
  var meteorCraters = [];
  var showerActive = false;
  var meteorsRemaining = 0;
  var nextMeteorAt = 0;
  var shakeUntil = 0;
  var shakePower = 0;
  var nextCraterId = 1;
  var statusEl = null;

  function meteorLog(message) {
    if (typeof addLog === "function") addLog(message);
  }

  // Select a random country and a real land cell.
  function pickMeteorTarget() {
    if (!landList.length) return null;

    for (var tries = 0; tries < 80; tries++) {
      var cell = landList[
        Math.floor(Math.random() * landList.length)
      ];

      var countryIndex = owner[cell];
      var country = countries[countryIndex];

      if (country && country.alive !== false && country.pop > 0) {
        var row = (cell / COLS) | 0;
        var col = cell - row * COLS;

        return {
          countryIndex: countryIndex,
          country: country,
          x: (col + 0.5) * CELL,
          y: (row + 0.5) * CELL
        };
      }
    }

    return null;
  }

  // The strongest air defense receives 100% interception chance.
  function meteorDefenseChance(country) {
    var score = Math.max(0, Number(country.adef) || 0);
    var best = 0;

    countries.forEach(function (c) {
      best = Math.max(best, Number(c.adef) || 0);
    });

    if (best <= 0) return 18;

    return Math.max(
      18,
      Math.min(100, 18 + 82 * score / best)
    );
  }

  function spawnMeteor(now) {
    var target = pickMeteorTarget();
    if (!target) return false;

    var chance = meteorDefenseChance(target.country);
    var intercepted = Math.random() * 100 < chance;

    var startX = target.x + (Math.random() - 0.5) * CELL * 9;
    var startY = target.y - CELL * (13 + Math.random() * 7);

    meteorEvents.push({
      x: target.x,
      y: target.y,
      startX: startX,
      startY: startY,

      endX: intercepted
        ? target.x + (Math.random() - 0.5) * CELL * 8
        : target.x,

      endY: intercepted
        ? target.y - CELL * (2.3 + Math.random() * 2)
        : target.y,

      start: now,
      duration: 1050 + Math.random() * 250,

      countryIndex: target.countryIndex,
      countryName: target.country.name,

      defenseChance: Math.round(chance),
      intercepted: intercepted,
      resolved: false,
      impactAt: 0,
      seed: nextCraterId++
    });

    return true;
  }

  // Resolve a meteor when its animation reaches the destination.
  function resolveMeteor(event, now) {
    if (event.resolved) return;

    event.resolved = true;
    event.impactAt = now;

    if (event.intercepted) {
      meteorLog(
        "🛡 METEOR DEFLECTED near " +
        event.countryName +
        " · Air Defense " +
        event.defenseChance +
        "%"
      );
      return;
    }

    var country = countries[event.countryIndex];

    if (!country || !(Number(country.pop) > 0)) return;

    // Population is stored in millions.
    var lossRate = 0.001 + Math.random() * 0.0025;
    var lost = Number(country.pop) * lossRate;

    country.pop = Math.max(0.001, Number(country.pop) - lost);

    country.gdppc =
      Number(country.gdp || 0) /
      Math.max(0.001, country.pop) * 1000;

    event.peopleLost = Math.max(
      1,
      Math.round(lost * 1000000)
    );

    // Leave a permanent black crater.
    meteorCraters.push({
      x: event.x,
      y: event.y,
      radius: CELL * (2.2 + Math.random() * 0.8),
      seed: event.seed
    });

    if (meteorCraters.length > 90) {
      meteorCraters.shift();
    }

    // Brief screen shake.
    shakeUntil = now + 380;
    shakePower = 5.5;

    meteorLog(
      "☄ METEOR IMPACT: " +
      country.name +
      " · Population reduced by " +
      event.peopleLost.toLocaleString("en-US") +
      " people"
    );

    if (typeof updateSideUI === "function") {
      try {
        updateSideUI();
      } catch (e) {}
    }
  }

  function updateMeteorSandbox(now) {
    if (showerActive && now >= nextMeteorAt) {
      if (meteorsRemaining > 0) {
        if (spawnMeteor(now)) meteorsRemaining--;

        nextMeteorAt = now + 150 + Math.random() * 90;
      }

      if (meteorsRemaining <= 0) {
        showerActive = false;

        if (statusEl) {
          statusEl.textContent = "Meteor shower finished.";
        }
      }
    }

    meteorEvents.forEach(function (event) {
      if (
        !event.resolved &&
        now >= event.start + event.duration
      ) {
        resolveMeteor(event, now);
      }
    });

    meteorEvents = meteorEvents.filter(function (event) {
      return now < event.start + event.duration + 650;
    });
  }

  // Draw permanent black impact craters.
  function drawMeteorCrater(crater) {
    var r = crater.radius;
    var seed = crater.seed;

    ctx.save();
    ctx.translate(crater.x, crater.y);
    ctx.beginPath();

    for (var i = 0; i <= 24; i++) {
      var angle = i / 24 * Math.PI * 2;

      var wobble =
        0.86 +
        0.08 * Math.sin(angle * 5 + seed) +
        0.05 * Math.sin(angle * 9 + seed * 0.7);

      var px = Math.cos(angle) * r * wobble;
      var py = Math.sin(angle) * r * wobble * 0.72;

      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }

    ctx.closePath();

    var soot = ctx.createRadialGradient(
      0, 0, r * 0.08,
      0, 0, r
    );

    soot.addColorStop(0, "rgba(3,5,7,0.96)");
    soot.addColorStop(0.58, "rgba(10,13,15,0.90)");
    soot.addColorStop(0.86, "rgba(28,27,25,0.72)");
    soot.addColorStop(1, "rgba(12,13,14,0.02)");

    ctx.fillStyle = soot;
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(
      0, 0, r * 0.72, r * 0.52,
      0, 0, Math.PI * 2
    );

    ctx.lineWidth = 2 / Math.max(0.5, view.z);
    ctx.strokeStyle = "rgba(2,4,6,0.9)";
    ctx.stroke();

    ctx.restore();
  }

  // Draw a glowing meteor with a long animated tail.
 
function drawMeteor(event, now) {
  var progress = Math.max(
    0,
    Math.min(1, (now - event.start) / event.duration)
  );

  var x = event.startX +
    (event.endX - event.startX) * progress;

  var y = event.startY +
    (event.endY - event.startY) * progress;

  var zoom = Math.max(0.5, view.z);
  var size = 7 / zoom;
  var length = CELL * 7.5;
  var flicker = Math.sin(now / 35);

  var dx = event.endX - event.startX;
  var dy = event.endY - event.startY;
  var angle = Math.atan2(dy, dx);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Long red-orange fire trail.
  var fire = ctx.createLinearGradient(
    -length, 0, size, 0
  );

  fire.addColorStop(0, "rgba(100,0,0,0)");
  fire.addColorStop(0.25, "rgba(180,15,5,0.5)");
  fire.addColorStop(0.55, "rgba(255,35,5,0.85)");
  fire.addColorStop(0.82, "rgba(255,105,15,0.95)");
  fire.addColorStop(1, "rgba(255,235,135,1)");

  ctx.beginPath();
  ctx.moveTo(-length, 0);

  ctx.bezierCurveTo(
    -length * 0.65, -size * 2.1,
    -size * 2, -size * 1.7,
    size * 0.2, -size * 0.35
  );

  ctx.quadraticCurveTo(
    size * 1.4, 0,
    size * 0.2, size * 0.35
  );

  ctx.bezierCurveTo(
    -size * 2, size * 1.7,
    -length * 0.65, size * 2.1,
    -length, 0
  );

  ctx.closePath();

  ctx.fillStyle = fire;
  ctx.shadowColor = "#ff2600";
  ctx.shadowBlur = 22 / zoom;
  ctx.fill();

  // Animated red flame tongues.
  for (var i = 0; i < 5; i++) {
    var wave = Math.sin(now / 45 + i * 2);

    ctx.beginPath();
    ctx.moveTo(-size * (1.5 + i * 0.8), 0);

    ctx.quadraticCurveTo(
      -size * (3 + i * 1.4),
      wave * size * 1.6,
      -size * (4.2 + i * 1.5),
      wave * size * 0.8
    );

    ctx.strokeStyle =
      i % 2 === 0
        ? "rgba(255,35,5,0.9)"
        : "rgba(255,150,25,0.9)";

    ctx.lineWidth = (2.2 - i * 0.2) / zoom;
    ctx.lineCap = "round";
    ctx.stroke();
  }   
  for (var j = 0; j < 9; j++) {
    var u = ((now / 55 + j * 13) % 55) / 55;

    var px = -size * 2 - u * length * 0.8;
    var py = Math.sin(now / 55 + j * 2) *
      size * (0.6 + u);

    ctx.beginPath();
    ctx.arc(
      px,
      py,
      (1.2 + (j % 3) * 0.6) / zoom,
      0,
      Math.PI * 2
    );

    ctx.fillStyle =
      j % 2 === 0 ? "#ff350d" : "#ffb12e";

    ctx.shadowColor = "#ff3b05";
    ctx.shadowBlur = 10 / zoom;
    ctx.fill();
  }

  // Red glow around the black meteor.
  var glow = ctx.createRadialGradient(
    0, 0, size * 0.1,
    0, 0, size * 2.4
  );

  glow.addColorStop(0, "rgba(255,45,5,0.85)");
  glow.addColorStop(0.4, "rgba(255,55,5,0.4)");
  glow.addColorStop(1, "rgba(255,20,0,0)");

  ctx.beginPath();
  ctx.arc(0, 0, size * 2.4, 0, Math.PI * 2);
  ctx.fillStyle = glow;
  ctx.fill();

  // Large black rocky meteor ball.
  var rock = ctx.createRadialGradient(
    -size * 0.38,
    -size * 0.45,
    size * 0.08,
    0, 0,
    size * 1.35
  );

  rock.addColorStop(0, "#716056");
  rock.addColorStop(0.27, "#292522");
  rock.addColorStop(0.65, "#111214");
  rock.addColorStop(1, "#020304");

  ctx.beginPath();
  ctx.arc(
    0, 0,
    size * (1.05 + flicker * 0.035),
    0, Math.PI * 2
  );

  ctx.fillStyle = rock;
  ctx.strokeStyle = "#a62b14";
  ctx.lineWidth = 1.2 / zoom;
  ctx.shadowColor = "#ff3000";
  ctx.shadowBlur = 13 / zoom;
  ctx.fill();
  ctx.stroke();


   // Hot red-orange cracks on the rock.
  ctx.beginPath();
  ctx.moveTo(-size * 0.45, -size * 0.25);
  ctx.lineTo(-size * 0.12, size * 0.05);
  ctx.lineTo(size * 0.12, -size * 0.18);

  ctx.moveTo(size * 0.15, size * 0.3);
  ctx.lineTo(size * 0.4, size * 0.05);

  ctx.strokeStyle = "#ff4a12";
  ctx.lineWidth = 1.5 / zoom;
  ctx.shadowColor = "#ff2500";
  ctx.shadowBlur = 7 / zoom;
  ctx.stroke();

  ctx.restore();

  // Air defense indicator.
  ctx.save();

  ctx.font = "bold " + (9 / zoom) + "px Arial";
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff1d0";
  ctx.shadowColor = "#550900";
  ctx.shadowBlur = 5 / zoom;

  ctx.fillText(
    "AIR DEFENSE " + event.defenseChance + "%",
    x,
    y - 22 / zoom
  );

  ctx.restore();
}
  function drawInterception(event, now) {
        var age = now - event.impactAt;

    if (age < 0 || age > 550) return;

    var fade = 1 - age / 550;
    var zoom = Math.max(0.5, view.z);

    ctx.save();

    ctx.beginPath();
    ctx.arc(
      event.endX,
      event.endY,
      (5 + age * 0.035) / zoom,
      0,
      Math.PI * 2
    );

    ctx.lineWidth = 3 / zoom;
    ctx.strokeStyle = "rgba(100,220,255," + fade + ")";
    ctx.shadowColor = "#56dfff";
    ctx.shadowBlur = 14 / zoom;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(event.endX, event.endY, 4 / zoom, 0, Math.PI * 2);

    ctx.fillStyle = "rgba(190,245,255," + fade + ")";
    ctx.fill();

    ctx.restore();
  }

  // Create Sandbox menu.
  var host = rawEl("mapBox") || document.body;

  if (
    host !== document.body &&
    window.getComputedStyle(host).position === "static"
  ) {
    host.style.position = "relative";
  }

  var sandboxButton = document.createElement("button");
  sandboxButton.type = "button";
  sandboxButton.textContent = "☄ SANDBOX";

  sandboxButton.style.cssText =
    "position:" +
    (host === document.body ? "fixed" : "absolute") +
    ";top:12px;right:12px;z-index:200000;" +
    "padding:10px 13px;border:1px solid #8b673d;" +
    "border-radius:9px;background:linear-gradient(135deg,#49351c,#201b16);" +
    "color:#ffe3a8;font-weight:900;letter-spacing:1px;cursor:pointer;";

  host.appendChild(sandboxButton);

  var panel = document.createElement("div");

  panel.style.cssText =
    "position:" +
    (host === document.body ? "fixed" : "absolute") +
    ";display:none;top:56px;right:12px;z-index:200001;" +
    "width:235px;padding:13px;background:rgba(13,20,29,.97);" +
    "color:#fff;border:1px solid rgba(255,190,100,.5);" +
    "border-radius:12px;box-shadow:0 8px 26px rgba(0,0,0,.5);" +
    "font:12px Arial,sans-serif;";

  panel.innerHTML =
    '<div style="font-weight:900;color:#ffd28b;margin-bottom:7px">METEOR SHOWER</div>' +
    '<div style="color:#c5d0dc;line-height:1.4;margin-bottom:10px">Meteors can reduce population. Strong air defense can deflect them.</div>' +
    '<button id="mwMeteorStart" type="button" style="width:100%;padding:9px;margin-bottom:7px;background:#87531f;color:#fff;border:0;border-radius:7px;font-weight:900;cursor:pointer">START METEOR SHOWER</button>' +
    '<button id="mwMeteorStop" type="button" style="width:100%;padding:8px;background:#303b48;color:#fff;border:1px solid #657487;border-radius:7px;font-weight:900;cursor:pointer">STOP SPAWNING</button>' +
    '<div id="mwMeteorStatus" style="margin-top:9px;color:#aebdca">Ready.</div>';

  host.appendChild(panel);

  statusEl = panel.querySelector("#mwMeteorStatus");

  sandboxButton.addEventListener("click", function () {
    panel.style.display =
      panel.style.display === "none" ? "block" : "none";
  });

  panel.querySelector("#mwMeteorStart").addEventListener("click", function () {
    showerActive = true;
    meteorsRemaining = 45;
    nextMeteorAt = performance.now();

    statusEl.textContent = "Meteor shower running...";
    meteorLog("☄ SANDBOX: Meteor shower started.");
  });

  panel.querySelector("#mwMeteorStop").addEventListener("click", function () {
    showerActive = false;
    meteorsRemaining = 0;

    statusEl.textContent =
      "Stopped. Meteors already in flight will finish.";
  });

  // Connect meteor effects to the existing renderer.
  var previousMeteorRender = render;

  render = function () {
    var now = performance.now();
    updateMeteorSandbox(now);

    var offsetX = 0;
    var offsetY = 0;
    var remaining = shakeUntil - now;

    if (remaining > 0) {
      var fade = Math.min(1, remaining / 380);

      offsetX = (Math.random() - 0.5) * 2 * shakePower * fade;
      offsetY = (Math.random() - 0.5) * 2 * shakePower * fade;
    }

    var oldX = view.x;
    var oldY = view.y;
    var result;

    try {
      view.x = oldX + offsetX;
      view.y = oldY + offsetY;

      result = previousMeteorRender.apply(this, arguments);
    } finally {
      view.x = oldX;
      view.y = oldY;
    }

    ctx.save();

    ctx.setTransform(
      view.z, 0, 0, view.z,
      view.x + offsetX,
      view.y + offsetY
    );

    meteorCraters.forEach(drawMeteorCrater);

    meteorEvents.forEach(function (event) {
      if (now < event.start + event.duration) {
        drawMeteor(event, now);
      } else if (event.intercepted) {
        drawInterception(event, now);
      }
    });

    ctx.restore();

    return result;
  };

  // Reset meteor effects when restarting.
  var previousMeteorReset = resetToSetup;

  resetToSetup = function () {
    var result = previousMeteorReset.apply(this, arguments);

    meteorEvents = [];
    meteorCraters = [];
    showerActive = false;
    meteorsRemaining = 0;
    shakeUntil = 0;
    shakePower = 0;

    if (statusEl) statusEl.textContent = "Ready.";

    return result;
  };

  console.log("SANDBOX METEOR SHOWER enabled.");

})();
/* =====================================================
   WORLD CONQUEST — EXTRA GAME SPEEDS: 10X + 15X
   ===================================================== */

(function () {
  if (window.MW_EXTRA_SPEEDS_INSTALLED) return;

  var anchor = rawEl("spd8") || rawEl("spd4") || rawEl("spd1");

  if (!anchor || !anchor.parentNode) {
    console.error("Extra speeds: speed buttons not found.");
    return;
  }

  window.MW_EXTRA_SPEEDS_INSTALLED = true;

  var group = anchor.parentNode;

  function createSpeedButton(value) {
    var id = "spd" + value;

    if (rawEl(id)) return;

    var button = anchor.cloneNode(true);

    button.id = id;
    button.type = "button";
    button.textContent = value + "X";

    button.addEventListener("click", function () {
      setSpeed(value);
    });

    group.appendChild(button);
  }

  // Add new speed buttons.
  createSpeedButton(10);
  createSpeedButton(15);

  // Update active button highlighting.
  var originalSetSpeed = setSpeed;

  setSpeed = function (value) {
    originalSetSpeed(value);

    [1, 2, 4, 8, 10, 15].forEach(function (v) {
      var button = rawEl("spd" + v);

      if (button) {
        button.classList.toggle("on", v === value);
      }
    });
  };

  setSpeed(speed || 1);

  console.log("10X + 15X GAME SPEEDS ENABLED.");
})();

/* =====================================================
   WORLD CONQUEST — CLICKABLE CITIES
   Live owner + captured city information panel
   ===================================================== */

(function () {
  if (window.MW_CLICKABLE_CITIES_INSTALLED) return;
  window.MW_CLICKABLE_CITIES_INSTALLED = true;

  if (!cv || !ctx || typeof render !== "function") {
    console.error("City system: map canvas or renderer missing.");
    return;
  }

  // [City name, latitude, longitude]
  var CITY_DATA = [
    ["Washington, D.C.",38.9072,-77.0369],
    ["New York",40.7128,-74.0060],
    ["Los Angeles",34.0522,-118.2437],
    ["Toronto",43.6532,-79.3832],
    ["Mexico City",19.4326,-99.1332],
    ["Havana",23.1136,-82.3666],
    ["Panama City",8.9824,-79.5199],
    ["Bogotá",4.7110,-74.0721],
    ["Lima",-12.0464,-77.0428],
    ["Santiago",-33.4489,-70.6693],
    ["Buenos Aires",-34.6037,-58.3816],
    ["São Paulo",-23.5505,-46.6333],
    ["Rio de Janeiro",-22.9068,-43.1729],
    ["London",51.5072,-0.1276],
    ["Paris",48.8566,2.3522],
    ["Berlin",52.5200,13.4050],
    ["Madrid",40.4168,-3.7038],
    ["Rome",41.9028,12.4964],
    ["Moscow",55.7558,37.6173],
    ["Kyiv",50.4501,30.5234],
    ["Istanbul",41.0082,28.9784],
    ["Athens",37.9838,23.7275],
    ["Warsaw",52.2297,21.0122],
    ["Stockholm",59.3293,18.0686],
    ["Vienna",48.2082,16.3738],
    ["Cairo",30.0444,31.2357],
    ["Casablanca",33.5731,-7.5898],
    ["Algiers",36.7538,3.0588],
    ["Lagos",6.5244,3.3792],
    ["Nairobi",-1.2921,36.8219],
    ["Addis Ababa",8.9806,38.7578],
    ["Johannesburg",-26.2041,28.0473],
    ["Riyadh",24.7136,46.6753],
    ["Dubai",25.2048,55.2708],
    ["Baghdad",33.3152,44.3661],
    ["Tehran",35.6892,51.3890],
    ["Jerusalem",31.7683,35.2137],
    ["Tbilisi",41.7151,44.8271],
    ["Baku",40.4093,49.8671],
    ["Delhi",28.6139,77.2090],
    ["Mumbai",19.0760,72.8777],
    ["Karachi",24.8607,67.0011],
    ["Dhaka",23.8103,90.4125],
    ["Bangkok",13.7563,100.5018],
    ["Singapore",1.3521,103.8198],
    ["Jakarta",-6.2088,106.8456],
    ["Manila",14.5995,120.9842],
    ["Hanoi",21.0278,105.8342],
    ["Beijing",39.9042,116.4074],
    ["Shanghai",31.2304,121.4737],
    ["Seoul",37.5665,126.9780],
    ["Tokyo",35.6762,139.6503],
    ["Taipei",25.0330,121.5654],
    ["Kuala Lumpur",3.1390,101.6869],
    ["Sydney",-33.8688,151.2093],
    ["Melbourne",-37.8136,144.9631],
    ["Wellington",-41.2866,174.7756],
    ["Ankara",39.9334,32.8597],
    ["Kabul",34.5553,69.2075],
    ["Islamabad",33.6844,73.0479],
    ["Kolkata",22.5726,88.3639],
    ["Ho Chi Minh City",10.8231,106.6297],
    ["Minsk",53.9006,27.5590],
    ["Bucharest",44.4268,26.1025],
    ["Belgrade",44.7866,20.4489],
    ["Prague",50.0755,14.4378],
    ["Helsinki",60.1699,24.9384],
    ["Accra",5.6037,-0.1870],
    ["Kinshasa",-4.4419,15.2663]
  ];

  var cities = [];
  var selectedCity = null;
  var lastCountriesRef = null;
  var lastLandListRef = null;

  var host = rawEl("mapBox") || cv.parentElement || document.body;

  if (
    host !== document.body &&
    window.getComputedStyle(host).position === "static"
  ) {
    host.style.position = "relative";
  }

  // City information popup.
  var cityPopup = document.createElement("div");
  cityPopup.id = "mwCityInfoPopup";

  cityPopup.style.cssText =
    "position:" +
    (host === document.body ? "fixed" : "absolute") +
    ";display:none;z-index:190000;width:230px;" +
    "max-width:calc(100vw - 28px);" +
    "padding:11px 12px;" +
    "border:1px solid rgba(255,215,130,.55);" +
    "border-radius:11px;" +
    "background:rgba(7,17,27,.97);" +
    "color:#f2f7fc;" +
    "box-shadow:0 9px 28px rgba(0,0,0,.55);" +
    "font:12px Arial,sans-serif;";

  cityPopup.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">' +
      '<b id="mwCityPopupName" style="font-size:14px;color:#ffdf9a"></b>' +
      '<button id="mwCityPopupClose" type="button" style="border:0;border-radius:5px;background:#26384a;color:white;padding:3px 8px;cursor:pointer">×</button>' +
    '</div>' +
    '<div style="color:#9fb3c7;font-size:10px;letter-spacing:1px;font-weight:900">CURRENT CONTROLLER</div>' +
    '<div id="mwCityPopupOwner" style="font-weight:900;font-size:13px;margin:3px 0 7px;color:#fff"></div>' +
    '<div id="mwCityPopupStatus" style="font-weight:900;font-size:11px;margin-bottom:5px"></div>' +
    '<div id="mwCityPopupOrigin" style="color:#aebdca;font-size:11px"></div>';

  host.appendChild(cityPopup);

  // Find the nearest real land cell for a city.
  function findNearestLandCell(lat, lon) {
    var baseCol = Math.floor((lon - LON0) / DL);
    var baseRow = Math.floor((LAT1 - lat) / DL);

    var bestCell = -1;
    var bestDistance = Infinity;

    var cosLat = Math.max(
      0.15,
      Math.cos(lat * Math.PI / 180)
    );

    for (var radius = 0; radius <= 10; radius++) {
      for (var dr = -radius; dr <= radius; dr++) {
        for (var dc = -radius; dc <= radius; dc++) {
          if (Math.max(Math.abs(dr), Math.abs(dc)) !== radius) continue;

          var row = baseRow + dr;
          var col = baseCol + dc;

          if (
            row < 0 || row >= ROWS ||
            col < 0 || col >= COLS
          ) continue;

          var cell = row * COLS + col;
          if (!land[cell]) continue;

          var dx = dc * cosLat;
          var distance = dx * dx + dr * dr;

          if (distance < bestDistance) {
            bestDistance = distance;
            bestCell = cell;
          }
        }
      }

      if (bestCell >= 0 && bestDistance <= radius * radius) {
        break;
      }
    }

    return bestCell;
  }

  // Build cities after the world map has loaded.
  function buildCities() {
    if (!landList.length || !countries.length) return;

    cities = [];

    CITY_DATA.forEach(function (entry) {
      var cell = findNearestLandCell(entry[1], entry[2]);
      if (cell < 0) return;

      var countryIndex = owner[cell];
      var original = countries[countryIndex];

      if (!original) return;

      var row = (cell / COLS) | 0;
      var col = cell - row * COLS;

      cities.push({
        name: entry[0],
        lat: entry[1],
        lon: entry[2],
        cell: cell,
        x: (col + 0.5) * CELL,
        y: (row + 0.5) * CELL,
        originalOwner: original.name
      });
    });

    lastCountriesRef = countries;
    lastLandListRef = landList;
  }

  // Read the live controller from the map ownership array.
  function getCityController(city) {
    var index = owner[city.cell];

    return (
      index >= 0 && countries[index]
        ? countries[index]
        : null
    );
  }

  function cityScreenPosition(city) {
    var rect = cv.getBoundingClientRect();

    return {
      x: rect.left +
        (city.x * view.z + view.x) *
        rect.width / cv.width,

      y: rect.top +
        (city.y * view.z + view.y) *
        rect.height / cv.height
    };
  }

  // Update the popup every render so conquest appears immediately.
  function updateCityPopup() {
    if (!selectedCity) return;

    var current = getCityController(selectedCity);
    var ownerName = current ? current.name : "Uncontrolled";

    var captured =
      !!current &&
      current.name !== selectedCity.originalOwner;

    var nameEl = cityPopup.querySelector("#mwCityPopupName");
    var ownerEl = cityPopup.querySelector("#mwCityPopupOwner");
    var statusEl = cityPopup.querySelector("#mwCityPopupStatus");
    var originEl = cityPopup.querySelector("#mwCityPopupOrigin");

    nameEl.textContent = "🏙 " + selectedCity.name;

    ownerEl.textContent =
      ownerName +
      (
        current && current.side > 0
          ? " · " + SIDE_NAME[current.side]
          : ""
      );

    if (captured) {
      statusEl.textContent = "● CAPTURED CITY";
      statusEl.style.color = "#ffad72";

      originEl.textContent =
        "Originally part of: " + selectedCity.originalOwner;
    } else {
      statusEl.textContent = current
        ? "● ORIGINAL OWNER CONTROLS THIS CITY"
        : "● NO CONTROLLER";

      statusEl.style.color = current ? "#82e6a5" : "#c8c8c8";

      originEl.textContent =
        "Original owner: " + selectedCity.originalOwner;
    }

    var p = cityScreenPosition(selectedCity);
    var hostRect = host.getBoundingClientRect();

    var left = p.x - hostRect.left + 13;
    var top = p.y - hostRect.top + 13;

    var popupWidth = Math.min(230, host.clientWidth - 16);
    var popupHeight = 135;

    if (left + popupWidth > host.clientWidth - 5) {
      left = p.x - hostRect.left - popupWidth - 13;
    }

    if (top + popupHeight > host.clientHeight - 5) {
      top = p.y - hostRect.top - popupHeight - 13;
    }

    cityPopup.style.left =
      Math.max(5, Math.min(
        host.clientWidth - popupWidth - 5,
        left
      )) + "px";

    cityPopup.style.top =
      Math.max(5, Math.min(
        host.clientHeight - popupHeight - 5,
        top
      )) + "px";

    cityPopup.style.display = "block";
  }

  // Draw the city markers over the map.
  function drawCityMarkers() {
    if (!cities.length) return;

    ctx.save();

    ctx.setTransform(
      view.z, 0, 0, view.z,
      view.x, view.y
    );

    cities.forEach(function (city) {
      var current = getCityController(city);

      var color =
        current && current.color
          ? current.color
          : "#d9b56d";

      var r = 4.2 / Math.max(0.7, view.z);

      ctx.save();

      ctx.shadowColor = "rgba(0,0,0,.9)";
      ctx.shadowBlur = 4 / Math.max(0.7, view.z);

      // Dark outer border.
      ctx.beginPath();
      ctx.arc(city.x, city.y, r * 1.55, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(4,10,16,.9)";
      ctx.fill();

      // Country-colored city marker.
      ctx.beginPath();
      ctx.arc(city.x, city.y, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      ctx.lineWidth = 1.1 / Math.max(0.7, view.z);
      ctx.strokeStyle = "#fff0c5";
      ctx.stroke();

      // White center.
      ctx.beginPath();
      ctx.arc(city.x, city.y, r * 0.27, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      ctx.restore();

      // City names at closer zoom.
      if (view.z >= 1.8) {
        ctx.save();

        ctx.font = "bold " + (9 / view.z) + "px Arial";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";

        var labelX = city.x + r * 1.9;
        var labelY = city.y - r * 1.4;
        var width = ctx.measureText(city.name).width;

        ctx.fillStyle = "rgba(3,9,15,.82)";

        ctx.fillRect(
          labelX - 3 / view.z,
          labelY - 6 / view.z,
          width + 6 / view.z,
          12 / view.z
        );

        ctx.fillStyle = "#fff1ce";
        ctx.fillText(city.name, labelX, labelY);

        ctx.restore();
      }
    });

    ctx.restore();
  }

  // Catch city clicks before the normal country-selection handler.
  cv.addEventListener("pointerup", function (e) {
    if (!pdrag || pdrag.pointerId !== e.pointerId || pdrag.moved) return;
    if (Date.now() < ignoreMapTapUntil) return;

    if (pdrag.btn !== 0 && e.pointerType !== "touch") return;
    if (!cities.length) return;

    var bestCity = null;
    var bestDistance = Infinity;

    cities.forEach(function (city) {
      var p = cityScreenPosition(city);

      var dx = e.clientX - p.x;
      var dy = e.clientY - p.y;

      var distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < bestDistance) {
        bestDistance = distance;
        bestCity = city;
      }
    });

    if (
      bestCity &&
      bestDistance <= (e.pointerType === "touch" ? 21 : 15)
    ) {
      selectedCity = bestCity;

      el("tip").classList.add("hidden");

      // Finish pointer gesture because normal map click is cancelled.
      delete activeMapPointers[e.pointerId];

      try {
        cv.releasePointerCapture(e.pointerId);
      } catch (err) {}

      pdrag = null;
      mapGesture = null;

      updateCityPopup();

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

    } else if (selectedCity) {
      selectedCity = null;
      cityPopup.style.display = "none";
    }
  }, true);

  cityPopup.querySelector("#mwCityPopupClose").addEventListener(
    "click",
    function () {
      selectedCity = null;
      cityPopup.style.display = "none";
    }
  );

  // Connect to the existing renderer.
  var previousCityRender = render;

  render = function () {
    if (
      landList.length &&
      (
        countries !== lastCountriesRef ||
        landList !== lastLandListRef ||
        !cities.length
      )
    ) {
      buildCities();
    }

    var result = previousCityRender.apply(this, arguments);

    if (cities.length) {
      drawCityMarkers();
      updateCityPopup();
    }

    return result;
  };

  // Close city popup after a full game reset.
  var previousCityReset = resetToSetup;

  resetToSetup = function () {
    var result = previousCityReset.apply(this, arguments);
    selectedCity = null;
    cityPopup.style.display = "none";

    return result;
  };

  console.log("CLICKABLE CITIES + LIVE COUNTRY CONTROL enabled.");

})();
/* =====================================================
   NUCLEAR WEAPONS — REAL NUCLEAR-ARMED COUNTRIES ONLY
   Rare, catastrophic strikes with a large black blast effect
   ===================================================== */

(function () {
  if (window.MW_NUKES_INSTALLED) return;
  window.MW_NUKES_INSTALLED = true;

  if (
    typeof countries === "undefined" ||
    typeof simTick !== "function" ||
    typeof render !== "function"
  ) {
    console.error("Nukes: required game systems missing.");
    return;
  }

  var NUKE_COUNTRIES = {
    unitedstatesofamerica: 7,
    russia: 7,
    china: 5,
    france: 3,
    unitedkingdom: 3,
    india: 3,
    pakistan: 3,
    northkorea: 2,
    israel: 2
  };

var nukeEvents = [];
var nukeFlashUntil = 0;

var nukeScars = [];
var nukeSmoke = [];

  function nukeAssignStocks() {
    countries.forEach(function (c) {
      var key = norm(c.name);
      var stock = NUKE_COUNTRIES[key];

      c.isNuclear = !!stock;
      c.nukes = stock || 0;
    });
  }

  // დასაწყისში და ყოველი ახალი რუკის ჩატვირთვისას
  nukeAssignStocks();

  ["buildWorld", "mwBuildHistoricalWorld"].forEach(function (name) {
    if (typeof window[name] !== "function") return;
    var old = window[name];
    window[name] = function () {
      var r = old.apply(this, arguments);
      nukeAssignStocks();
      return r;
    };
  });

  if (typeof resetToSetup === "function") {
    var oldReset = resetToSetup;
    resetToSetup = function () {
      var r = oldReset.apply(this, arguments);
      nukeAssignStocks();
      return r;
    };
  }

  // ---------- სროლის ადგილის/სამიზნის არჩევა ----------

  function nukePickTarget(k) {
    // ბირთვულ დარტყმას საერთო საზღვარი არ სჭირდება:
    // სამიზნე შეიძლება იყოს რუკის ნებისმიერ წერტილში მყოფი მტერი.
    var A = countries[k];
    if (!A || !A.alive || !landList || !landList.length) return -1;

    var enemies = [];
    for (var i = 0; i < landList.length; i++) {
      var cell = landList[i];
      var dk = owner[cell];
      var D = countries[dk];
      if (D && D.alive && D.side > 0 && D.side !== A.side) {
        enemies.push(cell);
      }
    }

    if (!enemies.length) return -1;
    return enemies[(Math.random() * enemies.length) | 0];
  }

  function nukeSiteFor(k) {
    var A = countries[k];
    var cr = Math.max(0, Math.min(ROWS - 1, Math.round(A.sy / Math.max(1, A.cells))));
    var cc = Math.max(0, Math.min(COLS - 1, Math.round(A.sx / Math.max(1, A.cells))));
    return cr * COLS + cc;
  }

  // ---------- გასროლის მცდელობა ----------

function nukeTryLaunches() {
  if (phase !== "war") return;
  if (typeof MW_MEDIEVAL_ACTIVE !== "undefined" && MW_MEDIEVAL_ACTIVE) return;
  if (tickCount % 20 !== 0) return;

  for (var k = 0; k < countries.length; k++) {
    var A = countries[k];

    if (!A.alive || A.side <= 0 || !A.isNuclear || A.nukes <= 0) continue;

    // ომის დროს ბირთვული დარტყმის შანსი.
    if (Math.random() > 0.16) continue;

    var target = nukePickTarget(k);
    if (target < 0) continue;

    var src = nukeSiteFor(k);

    nukeLaunch(k, src, target);
    A.nukes--;

    break;
  }
}
  function nukeLaunch(k, src, target) {
    var A = countries[k];
    var sr = (src / COLS) | 0, sc = src - sr * COLS;
    var tr = (target / COLS) | 0, tc = target - tr * COLS;

    nukeEvents.push({
      x1: (sc + 0.5) * CELL, y1: (sr + 0.5) * CELL,
      x2: (tc + 0.5) * CELL, y2: (tr + 0.5) * CELL,
      t0: performance.now(), dur: 2200,
      resolved: false, target: target, attacker: k
    });

    addLog("☢ NUCLEAR LAUNCH: " + A.name + " has launched a nuclear missile!");
  }

  function nukeResolve(ev) {
    ev.resolved = true;

    var dk = owner[ev.target];
    var D = countries[dk];
    var A = countries[ev.attacker];
    if (!D || !D.alive) return;

    // კატასტროფული ზიანი: ჯარი, მოსახლეობა, ტერიტორია ამ არეალში
    var lossArmy = D.army * (0.55 + Math.random() * 0.2);
    D.army = Math.max(0, D.army - lossArmy);
    D.disrupt = 8;

    if (D.pop) {
      D.pop = Math.max(0.01, D.pop * (0.75 + Math.random() * 0.1));
      D.gdppc = (D.gdp || 1) / Math.max(0.001, D.pop) * 1000;
    }

    if (typeof mwRecordCountryCasualties === "function") {
      mwRecordCountryCasualties(D, lossArmy);
    }

    // ტერიტორიული განადგურება სამიზნის გარშემო (გადადის ნეიტრალურზე)
    var tr = (ev.target / COLS) | 0, tc = ev.target - tr * COLS;
   nukeCreateResidue(ev);
    var rad = Math.max(2, Math.round(2.5 * K));
    for (var dr = -rad; dr <= rad; dr++) {
      for (var dc = -rad; dc <= rad; dc++) {
        if (dr * dr + dc * dc > rad * rad) continue;
        var rr = tr + dr, cc = tc + dc;
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
        var j = rr * COLS + cc;
        if (!land[j] || owner[j] !== dk) continue;
        var prevOwner = owner[j];
        owner[j] = dk; // მფლობელი იგივე რჩება, უბრალოდ "დამწვარი" ვიზუალი დაემატება
        if (typeof pending !== "undefined") pending.push(j);
      }
    }

    addLog("☢ NUCLEAR STRIKE on " + D.name + " by " + (A ? A.name : "unknown") +
      ": massive casualties, territory devastated.");

    nukeFlashUntil = performance.now() + 450;
    if (typeof updateSideUI === "function") updateSideUI();
    if (typeof repaintCells === "function" && pending && pending.length) {
      repaintCells(pending);
      pending.length = 0;
    }
  }

  // ---------- ვიზუალი: დიდი, ლამაზი შავი აფეთქება ----------

  function nukeDrawTrail(ev, progress) {
    var mx = (ev.x1 + ev.x2) / 2;
    var my = (ev.y1 + ev.y2) / 2 - Math.sqrt(
      (ev.x2 - ev.x1) * (ev.x2 - ev.x1) + (ev.y2 - ev.y1) * (ev.y2 - ev.y1)
    ) * 0.3;

    var a = (1 - progress) * (1 - progress), b = 2 * (1 - progress) * progress, c = progress * progress;
    var hx = a * ev.x1 + b * mx + c * ev.x2;
    var hy = a * ev.y1 + b * my + c * ev.y2;

    ctx.save();
    ctx.lineWidth = 2.4 / Math.max(0.5, view.z);
    ctx.strokeStyle = "rgba(255,80,30,0.85)";
    ctx.beginPath();
    var steps = 10;
    for (var i = 0; i <= steps; i++) {
      var u = Math.max(0, progress - 0.5 * (1 - i / steps));
      var aa = (1 - u) * (1 - u), bb = 2 * (1 - u) * u, cc2 = u * u;
      var px = aa * ev.x1 + bb * mx + cc2 * ev.x2;
      var py = aa * ev.y1 + bb * my + cc2 * ev.y2;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(hx, hy, 3 / Math.max(0.5, view.z), 0, Math.PI * 2);
    ctx.fillStyle = "#fff3c0";
    ctx.shadowColor = "#ff6a1a";
    ctx.shadowBlur = 12 / Math.max(0.5, view.z);
    ctx.fill();
    ctx.restore();
  }

  function nukeDrawBlast(ev, age) {
    var progress = Math.min(1, age / 1700);
    var x = ev.x2, y = ev.y2;
    var zoom = Math.max(0.5, view.z);
    var fade = 1 - progress;

    ctx.save();

    // დიდი, ლამაზი შავი ბურთი + ნარინჯისფერი ცეცხლის რგოლი
    var maxR = CELL * (10 + 30 * progress);

    var core = ctx.createRadialGradient(x, y, maxR * 0.02, x, y, maxR);
    core.addColorStop(0, "rgba(10,8,8," + (0.95 * fade) + ")");
    core.addColorStop(0.35, "rgba(25,15,12," + (0.85 * fade) + ")");
    core.addColorStop(0.7, "rgba(60,20,8," + (0.45 * fade) + ")");
    core.addColorStop(1, "rgba(255,120,30,0)");

    ctx.beginPath();
    ctx.arc(x, y, maxR, 0, Math.PI * 2);
    ctx.fillStyle = core;
    ctx.fill();

    // ცეცხლის კიდე
    ctx.beginPath();
    ctx.arc(x, y, maxR * 0.55, 0, Math.PI * 2);
    ctx.lineWidth = 4 / zoom;
    ctx.strokeStyle = "rgba(255,110,30," + (0.8 * fade) + ")";
    ctx.stroke();

    // მუშრუმის ბოლქვი (ზედა შავი ღრუბელი)
    ctx.beginPath();
    ctx.ellipse(x, y - maxR * 0.9, maxR * 0.55, maxR * 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(10,8,8," + (0.8 * fade) + ")";
    ctx.fill();

    ctx.restore();

    if (age < 120) {
      // პირველი თეთრი ბრჭყვიალა
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, CELL * 6 * (age / 120), 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,250,220," + (1 - age / 120) + ")";
      ctx.fill();
      ctx.restore();
    }
  }

function nukeCreateResidue(ev) {
  var x = ev.x2;
  var y = ev.y2;

  nukeScars.push({
    x: x,
    y: y,
    radius: CELL * (7 + Math.random() * 4),
    rotation: Math.random() * Math.PI
  });

  if (nukeScars.length > 100) {
    nukeScars.shift();
  }

  // დიდი, მოძრავი კვამლის ღრუბელი.
  for (var i = 0; i < 24; i++) {
    nukeSmoke.push({
      x: x + (Math.random() - 0.5) * CELL * 5,
      y: y + (Math.random() - 0.5) * CELL * 3,

      vx: (Math.random() - 0.5) * 0.025,
      vy: -(0.012 + Math.random() * 0.025),

      radius: CELL * (1.5 + Math.random() * 3),
      life: 9000 + Math.random() * 5000,
      start: performance.now()
    });
  }
}

function nukeDrawResidue(now) {
  // მუდმივი შავი დამწვარი კვალი.
  nukeScars.forEach(function (s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rotation);

    var gradient = ctx.createRadialGradient(
      0, 0, s.radius * 0.05,
      0, 0, s.radius
    );

    gradient.addColorStop(0, "rgba(5,5,5,0.92)");
    gradient.addColorStop(0.45, "rgba(15,13,12,0.82)");
    gradient.addColorStop(0.75, "rgba(30,25,20,0.55)");
    gradient.addColorStop(1, "rgba(25,20,15,0)");

    ctx.beginPath();
    ctx.ellipse(
      0, 0,
      s.radius,
      s.radius * 0.65,
      0, 0, Math.PI * 2
    );

    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.restore();
  });

  // მოძრავი კვამლის ღრუბლები.
  nukeSmoke = nukeSmoke.filter(function (s) {
    var age = now - s.start;
    return age < s.life;
  });

  nukeSmoke.forEach(function (s) {
    var age = now - s.start;
    var p = age / s.life;
    var fade = Math.sin(p * Math.PI) * 0.55;

    var x = s.x + s.vx * age;
    var y = s.y + s.vy * age;
    var radius = s.radius * (0.7 + p * 1.5);

    var gradient = ctx.createRadialGradient(
      x, y, radius * 0.05,
      x, y, radius
    );

    gradient.addColorStop(0, "rgba(8,8,9," + fade + ")");
    gradient.addColorStop(0.55, "rgba(24,23,22," + (fade * 0.8) + ")");
    gradient.addColorStop(1, "rgba(35,32,30,0)");

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
  });
}

  function nukeDrawEvents() {
    var now = performance.now();

    ctx.save();
    ctx.setTransform(view.z, 0, 0, view.z, view.x, view.y);
nukeDrawResidue(now);
    nukeEvents.forEach(function (ev) {
      var age = now - ev.t0;
      if (age < ev.dur) {
        nukeDrawTrail(ev, age / ev.dur);
      } else {
        if (!ev.resolved) nukeResolve(ev);
        nukeDrawBlast(ev, age - ev.dur);
      }
    });

    ctx.restore();

    nukeEvents = nukeEvents.filter(function (ev) {
      return now - ev.t0 < ev.dur + 1900;
    });

    // ეკრანის მთლიანი თეთრი ციმციმი დარტყმის მომენტში
    if (now < nukeFlashUntil) {
      var a = (nukeFlashUntil - now) / 450;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "rgba(255,255,255," + (0.5 * a) + ")";
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.restore();
    }
  }

  // ---------- ჩართვა არსებულ ციკლში ----------

  var nukeOldSimTick = simTick;
  simTick = function () {
    var r = nukeOldSimTick.apply(this, arguments);
    if (phase === "war") nukeTryLaunches();
    return r;
  };

  var nukeOldRender = render;
  render = function () {
    var r = nukeOldRender.apply(this, arguments);
   if (
  nukeEvents.length ||
  nukeScars.length ||
  nukeSmoke.length ||
  performance.now() < nukeFlashUntil
) {
  nukeDrawEvents();
}
    return r;
  };

  var nukeOldReset = resetToSetup;
  resetToSetup = function () {
    var r = nukeOldReset.apply(this, arguments);
    nukeEvents = [];
    nukeScars = [];
nukeSmoke = [];
    nukeFlashUntil = 0;
    nukeAssignStocks();
    return r;
  };

  // tooltip-ში ბირთვული სტატუსის ჩვენება
  if (typeof showTip === "function") {
    var nukeOldShowTip = showTip;
    showTip = function (e, i) {
      nukeOldShowTip.apply(this, arguments);
      if (i < 0) return;
      var c = countries[owner[i]];
      if (!c || !c.isNuclear) return;
      var tip = rawEl("tip");
      if (!tip || tip.classList.contains("hidden")) return;
      tip.innerHTML += "<br>☢ Nuclear power · " + c.nukes + " warhead(s) left";
    };
  }

  console.log("Nuclear weapons system enabled (real nuclear-armed countries only).");
})();


/* =========================================================
   WORLD CONQUEST — AUTOMATIC WAR ROCKET VISUALS
   Stylized in-game projectiles only; no extra combat damage.
   ========================================================= */
(function () {
  if (typeof simTick !== "function" ||
      typeof launchRocket !== "function" ||
      typeof landList === "undefined" ||
      typeof countries === "undefined") return;

  var oldWarRocketSimTick = simTick;
  var lastWarRocketTick = -999999;

  function wcWarRocketCellCenter(k, ownedCells) {
    if (!ownedCells || !ownedCells.length) return -1;

    var C = countries[k];
    var targetX = C && C.cells > 0 ? C.sx / C.cells : 0;
    var targetY = C && C.cells > 0 ? C.sy / C.cells : 0;
    var best = ownedCells[0];
    var bestD = Infinity;

    for (var i = 0; i < ownedCells.length; i++) {
      var cell = ownedCells[i];
      var row = (cell / COLS) | 0;
      var col = cell - row * COLS;
      var dx = col - targetX;
      var dy = row - targetY;
      var d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = cell;
      }
    }
    return best;
  }

  function wcWarRocketLaunchSalvos() {
    if (phase !== "war") return;
    if (typeof MW_MEDIEVAL_ACTIVE !== "undefined" && MW_MEDIEVAL_ACTIVE) return;
    if (tickCount - lastWarRocketTick < 8) return;

    var ownedByCountry = [];
    var cellsBySide = {};
    var countriesBySide = {};
    var activeSides = [];

    for (var k = 0; k < countries.length; k++) {
      var C = countries[k];
      if (!C || !C.alive || !(C.side > 0)) continue;
      if (!countriesBySide[C.side]) countriesBySide[C.side] = [];
      countriesBySide[C.side].push(k);
    }

    for (var s in countriesBySide) {
      if (Object.prototype.hasOwnProperty.call(countriesBySide, s)) {
        activeSides.push(Number(s));
        cellsBySide[s] = [];
      }
    }
    if (activeSides.length < 2) return;

    for (var i = 0; i < landList.length; i++) {
      var cell = landList[i];
      var ownerIndex = owner[cell];
      var C2 = countries[ownerIndex];
      if (!C2 || !C2.alive || !(C2.side > 0)) continue;

      if (!ownedByCountry[ownerIndex]) ownedByCountry[ownerIndex] = [];
      ownedByCountry[ownerIndex].push(cell);
      if (!cellsBySide[C2.side]) cellsBySide[C2.side] = [];
      cellsBySide[C2.side].push(cell);
    }

    var launched = 0;
    for (var si = 0; si < activeSides.length; si++) {
      var side = activeSides[si];
      var attackers = countriesBySide[side].filter(function (idx) {
        return ownedByCountry[idx] && ownedByCountry[idx].length;
      });
      var enemyCells = [];
      for (var sj = 0; sj < activeSides.length; sj++) {
        if (activeSides[sj] === side) continue;
        var group = cellsBySide[activeSides[sj]] || [];
        for (var ei = 0; ei < group.length; ei++) enemyCells.push(group[ei]);
      }
      if (!attackers.length || !enemyCells.length) continue;

      var attackerIndex = attackers[(Math.random() * attackers.length) | 0];
      var source = wcWarRocketCellCenter(attackerIndex, ownedByCountry[attackerIndex]);
      var target = enemyCells[(Math.random() * enemyCells.length) | 0];
      if (source < 0 || target < 0 || source === target) continue;

      var sr = (source / COLS) | 0;
      var sc = source - sr * COLS;
      var tr = (target / COLS) | 0;
      var tc = target - tr * COLS;
      var distance = Math.max(1, Math.sqrt((tr - sr) * (tr - sr) + (tc - sc) * (tc - sc)));
      var duration = Math.max(650, Math.min(2600, 650 + distance * 10 / Math.max(1, K)));

      // Existing map rocket renderer draws the curved trail and impact flash.
      // These visuals do not add damage or change territory.
      launchRocket(source, target, false, false, side, 0, duration);
      launched++;
    }

    if (launched > 0) lastWarRocketTick = tickCount;
  }

  simTick = function () {
    var result = oldWarRocketSimTick.apply(this, arguments);
    wcWarRocketLaunchSalvos();
    return result;
  };

  var oldWarRocketReset = resetToSetup;
  if (typeof oldWarRocketReset === "function") {
    resetToSetup = function () {
      var result = oldWarRocketReset.apply(this, arguments);
      lastWarRocketTick = -999999;
      if (typeof rockets !== "undefined") rockets = [];
      return result;
    };
  }

  console.log("World Conquest automatic war rocket visuals enabled.");
})();


/* =========================================================
   WORLD CONQUEST — IN-GAME ASSET BAR + MAP ACTIONS
   Asset bar is shown only after the map simulation starts.
   All effects are stylized, non-graphic game visuals.
   ========================================================= */
(function () {
  if (typeof cv === "undefined") return;

  var wcAsset = {
    category: "DISASTERS", selected: null, hidden: false,
    firstCountry: -1, effects: [], objects: [], xp: 0, level: 1,
    toast: "", toastUntil: 0, lastRender: 0
  };

  var wcItems = {
    DISASTERS: [
      { id:"storm", icon:"🌩️", name:"STORM", level:1 },
      { id:"tornado", icon:"🌪️", name:"TORNADO", level:2 },
      { id:"volcano", icon:"🌋", name:"VOLCANIC ERUPTION", level:3 }
    ],
    POLITICS: [
      { id:"populationUp", icon:"🟢＋", name:"POPULATION +", level:1 },
      { id:"populationDown", icon:"🔴－", name:"POPULATION −", level:1 },
      { id:"nuclearDuel", icon:"☢️", name:"NUCLEAR CONFRONTATION", level:4 },
      { id:"tsar", icon:"🚀", name:"TSAR-LEVEL IMPACT", level:5 }
    ],
    COSMIC: [
      { id:"meteor", icon:"☄️", name:"METEOR STRIKE", level:2 }
    ],
    CREATOR: [
      { id:"tree", icon:"🌳", name:"TREE", level:1 },
      { id:"building", icon:"🏢", name:"BUILDING", level:2 },
      { id:"tower", icon:"🗼", name:"TOWER", level:3 },
      { id:"statue", icon:"🗿", name:"STATUE", level:4 }
    ]
  };

  var style = document.createElement("style");
  style.textContent = `
  /* Desktop: slim vertical Asset Bar to the LEFT of the map. */
  #wcAssetDock{position:relative;z-index:80;flex:0 0 148px;width:148px;min-width:118px;max-width:160px;min-height:0;align-self:stretch;display:flex;flex-direction:column;align-items:stretch;gap:7px;margin:0 8px 0 0;box-sizing:border-box;pointer-events:auto}
  #wcAssetBar{position:relative;z-index:80;width:100%;max-height:calc(100vh - 150px);min-height:0;margin:0;padding:9px 8px;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;overflow:hidden;background:linear-gradient(180deg,rgba(13,31,53,.97),rgba(4,14,28,.98));border:1px solid rgba(117,190,255,.48);border-radius:13px;box-shadow:0 8px 30px rgba(0,0,0,.48),inset 0 1px rgba(255,255,255,.08);color:#eaf5ff;font:12px Arial,sans-serif;backdrop-filter:blur(8px)}
  #wcAssetBar.wc-hidden{display:none}#wcAssetBar .wc-top{display:flex;flex-direction:column;align-items:stretch;gap:6px;margin:0;padding-bottom:7px;border-bottom:1px solid rgba(117,190,255,.2)}#wcAssetBar .wc-brand{font-weight:900;letter-spacing:1px;color:#a9d9ff;text-align:center;font-size:11px}#wcAssetBar .wc-xp{font-weight:800;color:#bde7ff;font-size:10px;text-align:center}#wcAssetBar .wc-hide{border:1px solid #527b9e;background:#132c46;color:#eaf5ff;border-radius:7px;padding:6px 8px;font-size:10px;font-weight:800;cursor:pointer;width:100%}
  #wcAssetBar .wc-tabs{display:flex;flex-direction:column;gap:5px;overflow-y:auto;overflow-x:hidden;max-height:155px;padding:0 2px 3px;scrollbar-width:thin}#wcAssetBar button{font-family:inherit}#wcAssetBar .wc-tab{white-space:normal;text-align:center;width:100%;border:1px solid #355878;background:#102943;color:#c8e2f7;border-radius:7px;padding:7px 4px;font-size:9px;font-weight:900;letter-spacing:.45px;cursor:pointer}#wcAssetBar .wc-tab.active{background:linear-gradient(135deg,#1478b7,#1a4c7c);border-color:#79caff;color:#fff;box-shadow:0 0 12px #1b8bd866}
  #wcAssetBar .wc-slots{display:flex;flex:1 1 auto;min-height:90px;max-height:min(48vh,430px);flex-direction:column;gap:6px;overflow-y:auto;overflow-x:hidden;padding:2px 3px 5px 1px;scrollbar-width:thin}#wcAssetBar .wc-slot{position:relative;flex:0 0 auto;width:100%;min-height:48px;border:1px solid #35516c;border-radius:9px;background:linear-gradient(145deg,#17324d,#0b1c30);color:#eaf5ff;cursor:pointer;padding:6px 7px;display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:7px;text-align:left}#wcAssetBar .wc-slot .ico{font-size:20px;line-height:24px;flex:0 0 25px;text-align:center}#wcAssetBar .wc-slot .nm{font-size:8px;font-weight:900;text-align:left;line-height:1.2;letter-spacing:.15px;overflow-wrap:anywhere;padding-right:12px}#wcAssetBar .wc-slot .lv{position:absolute;right:4px;top:3px;font-size:8px;color:#9fc7e8}#wcAssetBar .wc-slot.selected{border-color:#77d6ff;box-shadow:0 0 0 2px #31a9e866,0 0 14px #31a9e866;background:linear-gradient(145deg,#20577d,#102b47)}#wcAssetBar .wc-slot.locked{opacity:.42;filter:grayscale(1);cursor:not-allowed}#wcAssetBar .wc-hint{color:#9bb9d2;font-size:9px;line-height:1.35;margin-top:0;min-height:28px;padding-top:6px;border-top:1px solid rgba(117,190,255,.2)}
  #wcAssetBar .wc-progress{height:4px;background:#142b40;border-radius:8px;overflow:hidden;width:100%;flex:0 0 4px;min-width:0}#wcAssetBar .wc-progress i{display:block;height:100%;background:linear-gradient(90deg,#29a7e8,#75e2ff);width:0%}
  #wcAssetToggle{position:relative;z-index:81;width:100%;margin:0;border:1px solid #6cbce9;background:#102b45;color:#eaf7ff;border-radius:9px;padding:9px 5px;font:bold 10px Arial;letter-spacing:.7px;cursor:pointer;box-shadow:0 5px 18px #0008}
  #wcAssetToast{position:relative;z-index:82;width:100%;margin:0;background:#07192bef;border:1px solid #65b9ed;color:#f0f8ff;padding:8px 7px;border-radius:9px;font:bold 10px Arial;pointer-events:none;opacity:0;transition:opacity .2s;max-width:100%;text-align:center;overflow-wrap:anywhere}#wcAssetToast.show{opacity:1}
  /* On narrow screens the map layout stacks, so the bar becomes a compact horizontal strip above it. */
  @media(max-width:860px){#wcAssetDock{width:100%;max-width:none;min-width:0;flex:0 0 auto;margin:0 0 8px 0}#wcAssetBar{width:100%;max-height:none;padding:8px;gap:7px}#wcAssetBar .wc-top{flex-direction:row;align-items:center;flex-wrap:wrap;gap:7px}#wcAssetBar .wc-brand{margin-right:auto}#wcAssetBar .wc-progress{flex:1 1 70px}#wcAssetBar .wc-hide{width:auto}#wcAssetBar .wc-tabs{flex-direction:row;max-height:none;overflow-x:auto;overflow-y:hidden;padding-bottom:5px}#wcAssetBar .wc-tab{width:auto;flex:0 0 auto;white-space:nowrap;padding:7px 9px}#wcAssetBar .wc-slots{flex-direction:row;min-height:0;max-height:none;overflow-x:auto;overflow-y:hidden;padding-bottom:5px}#wcAssetBar .wc-slot{width:76px;min-height:66px;flex:0 0 76px;flex-direction:column;justify-content:center;text-align:center;padding:7px 4px}#wcAssetBar .wc-slot .ico{font-size:22px;flex:0 0 auto}#wcAssetBar .wc-slot .nm{text-align:center;padding:0;font-size:8px}#wcAssetBar .wc-hint{min-height:0}#wcAssetToggle{width:auto;align-self:flex-start;padding:8px 14px}#wcAssetToast{max-width:100%}}
  @media(max-width:600px){#wcAssetDock{margin:0 0 7px 0}#wcAssetBar{padding:7px}#wcAssetBar .wc-slot{flex-basis:68px;width:68px;min-height:62px}#wcAssetBar .wc-brand{font-size:10px}}
  `;
  document.head.appendChild(style);

  var box = document.getElementById("mapBox") || cv.parentElement;
  if (!box || !box.parentElement) return;
  var dock = document.createElement("div");
  dock.id = "wcAssetDock";
  var assetParent = box.parentElement;
  var assetParentDisplay = window.getComputedStyle(assetParent).display;
  // Place the Asset Bar immediately BEFORE the map. On desktop it gets a
  // narrow fixed column; the map keeps the remaining available width.
  if (assetParentDisplay.indexOf("flex") !== 0) {
    assetParent.style.display = "flex";
    assetParent.style.alignItems = "stretch";
  }
  assetParent.style.flexWrap = "nowrap";
  assetParent.style.gap = "8px";
  dock.style.flex = "0 0 148px";
  dock.style.width = "148px";
  dock.style.minWidth = "118px";
  dock.style.maxWidth = "160px";
  box.style.flex = "1 1 0";
  box.style.minWidth = "0";
  box.style.width = "auto";
  assetParent.insertBefore(dock, box);

  function wcUpdateAssetLayout() {
    var compact = window.matchMedia && window.matchMedia("(max-width: 860px)").matches;
    if (compact) {
      dock.style.flex = "0 0 auto";
      dock.style.width = "100%";
      dock.style.minWidth = "0";
      dock.style.maxWidth = "none";
      dock.style.margin = "0 0 8px 0";
      box.style.flex = "1 1 auto";
      box.style.width = "100%";
    } else {
      dock.style.flex = "0 0 148px";
      dock.style.width = "148px";
      dock.style.minWidth = "118px";
      dock.style.maxWidth = "160px";
      dock.style.margin = "0 8px 0 0";
      box.style.flex = "1 1 0";
      box.style.width = "auto";
    }
  }
  wcUpdateAssetLayout();
  window.addEventListener("resize", wcUpdateAssetLayout);
  var bar = document.createElement("div");
  bar.id = "wcAssetBar";
  bar.innerHTML = '<div class="wc-top"><span class="wc-brand">✦ ASSET BAR</span><span class="wc-xp" id="wcAssetLevel">LEVEL 1</span><div class="wc-progress"><i id="wcAssetProgress"></i></div><span class="wc-xp" id="wcAssetXP">0 XP</span><button class="wc-hide" id="wcAssetHide">HIDE</button></div><div class="wc-tabs" id="wcAssetTabs"></div><div class="wc-slots" id="wcAssetSlots"></div><div class="wc-hint" id="wcAssetHint">Choose an item, then click a point on the map.</div>';
  var toggle = document.createElement("button");
  toggle.id = "wcAssetToggle"; toggle.textContent = "✦ ASSETS"; toggle.style.display = "none";
  var toast = document.createElement("div"); toast.id = "wcAssetToast";
  dock.appendChild(bar); dock.appendChild(toggle); dock.appendChild(toast);

  function wcSay(s) {
    wcAsset.toast = s; wcAsset.toastUntil = Date.now() + 2600;
    toast.textContent = s; toast.classList.add("show");
  }
  function wcAddXP(n) {
    wcAsset.xp += n;
    var newLevel = Math.min(10, 1 + Math.floor(wcAsset.xp / 25));
    if (newLevel > wcAsset.level) { wcAsset.level = newLevel; wcSay("LEVEL UP! ASSET LEVEL " + newLevel); }
    drawBar();
  }
  function drawBar() {
    var tabs = document.getElementById("wcAssetTabs");
    var slots = document.getElementById("wcAssetSlots");
    tabs.innerHTML = ""; slots.innerHTML = "";
    Object.keys(wcItems).forEach(function (cat) {
      var b = document.createElement("button"); b.className = "wc-tab" + (wcAsset.category === cat ? " active" : ""); b.textContent = cat;
      b.addEventListener("click", function () { wcAsset.category = cat; wcAsset.selected = null; wcAsset.firstCountry = -1; drawBar(); });
      tabs.appendChild(b);
    });
    wcItems[wcAsset.category].forEach(function (item, idx) {
      var locked = wcAsset.level < item.level;
      var b = document.createElement("button");
      b.className = "wc-slot" + (wcAsset.selected === item.id ? " selected" : "") + (locked ? " locked" : "");
      b.innerHTML = '<span class="lv">' + (locked ? "🔒" : (idx + 1)) + '</span><span class="ico">' + item.icon + '</span><span class="nm">' + item.name + '</span>';
      b.title = locked ? "Unlock at level " + item.level : item.name;
      b.addEventListener("click", function () {
        if (locked) { wcSay("UNLOCK AT LEVEL " + item.level); return; }
        wcAsset.selected = item.id; wcAsset.firstCountry = -1; drawBar();
        document.getElementById("wcAssetHint").textContent = item.name + " — click the map to use it.";
      });
      slots.appendChild(b);
    });
    document.getElementById("wcAssetLevel").textContent = "LEVEL " + wcAsset.level;
    document.getElementById("wcAssetXP").textContent = wcAsset.xp + " XP";
    document.getElementById("wcAssetProgress").style.width = ((wcAsset.xp % 25) / 25 * 100) + "%";
  }
  drawBar();
  document.getElementById("wcAssetHide").addEventListener("click", function () { wcAsset.hidden = true; bar.classList.add("wc-hidden"); toggle.style.display = "block"; });
  toggle.addEventListener("click", function () { wcAsset.hidden = false; bar.classList.remove("wc-hidden"); toggle.style.display = "none"; });

  function wcCellXY(cell) {
    var row = (cell / COLS) | 0, col = cell - row * COLS;
    return { x:(col + .5) * CELL, y:(row + .5) * CELL };
  }
  function wcCountryAt(cell) { var k = owner[cell]; return k >= 0 && countries[k] ? k : -1; }
  function wcDamageAt(cell, radius, fraction) {
    var center = wcCellXY(cell), hit = Object.create(null);
    for (var n = 0; n < landList.length; n++) {
      var c = landList[n], p = wcCellXY(c), dx = p.x-center.x, dy = p.y-center.y;
      if (dx*dx + dy*dy <= radius*radius) {
        var k = owner[c]; if (k >= 0 && countries[k]) hit[k] = 1;
      }
    }
    Object.keys(hit).forEach(function (key) {
      var C = countries[Number(key)];
      if (!C) return;
      C.pop = Math.max(.01, C.pop * (1 - fraction));
      if (typeof C.gdp === "number") C.gdp = Math.max(.01, C.gdp * (1 - fraction * .65));
    });
    return Object.keys(hit).length;
  }
  function wcEffect(type, cell, radius, duration) {
    var p = wcCellXY(cell);
    wcAsset.effects.push({type:type,x:p.x,y:p.y,radius:radius,t:performance.now(),duration:duration||9000,seed:Math.random()*1000});
    if (wcAsset.effects.length > 40) wcAsset.effects.shift();
  }
  function wcCountryCell(k) {
    var C = countries[k]; if (!C || !C.cells) return -1;
    var x = C.sx / C.cells, y = C.sy / C.cells;
    var c = Math.max(0,Math.min(COLS-1,Math.round(x))), r = Math.max(0,Math.min(ROWS-1,Math.round(y)));
    var best = -1, bd = Infinity;
    for (var n=0;n<landList.length;n++) { var i=landList[n]; if(owner[i]!==k)continue; var rr=(i/COLS)|0,cc=i-rr*COLS,d=(cc-x)*(cc-x)+(rr-y)*(rr-y);if(d<bd){bd=d;best=i;} }
    return best;
  }
  function wcUseAsset(cell) {
    var id = wcAsset.selected;
    if (!id || cell < 0 || !land[cell]) return false;
    var k = wcCountryAt(cell), now = performance.now(), count = 0;
    if (id === "populationUp" || id === "populationDown") {
      if (k < 0) return true;
      var C = countries[k], delta = id === "populationUp" ? 1.05 : .95;
      C.pop = Math.max(.01, C.pop * delta); if (typeof C.gdp === "number") C.gdp = Math.max(.01, C.gdp * (id === "populationUp" ? 1.02 : .98));
      wcEffect(id === "populationUp" ? "plus" : "minus", cell, CELL*5, 2600);
      wcSay(C.name + " population " + (id === "populationUp" ? "+5%" : "−5%")); wcAddXP(50); wcAsset.selected = null; drawBar(); return true;
    }
    if (id === "nuclearDuel") {
      if (k < 0) return true;
      if (wcAsset.firstCountry < 0) { wcAsset.firstCountry = k; wcSay("FIRST COUNTRY: " + countries[k].name + " — choose the second country."); return true; }
      if (k === wcAsset.firstCountry) { wcSay("Choose a different second country."); return true; }
      var a = wcCountryCell(wcAsset.firstCountry), b = wcCountryCell(k);
      if (a >= 0 && b >= 0) { launchRocket(a,b,false,false,countries[wcAsset.firstCountry].side||1,0,1800); launchRocket(b,a,false,false,countries[k].side||2,250,1800); wcEffect("nuclear",b,CELL*8,6000); }
      wcSay("NUCLEAR CONFRONTATION: " + countries[wcAsset.firstCountry].name + " ↔ " + countries[k].name + " — borders unchanged.");
      wcAsset.firstCountry=-1;wcAsset.selected=null;wcAddXP(100);drawBar();return true;
    }
    if (id === "tsar") {
      if (wcAsset.firstCountry < 0) { if (k < 0) return true; wcAsset.firstCountry = k; wcSay("SOURCE: " + countries[k].name + " — click the exact impact point."); return true; }
      var source = wcCountryCell(wcAsset.firstCountry); if (source < 0) source = cell;
      launchRocket(source,cell,false,false,countries[wcAsset.firstCountry].side||1,0,1500);
      count = wcDamageAt(cell,CELL*12,.12); wcEffect("tsar",cell,CELL*15,15000);
      wcSay("LARGE IMPACT EFFECT — population affected in " + count + " country/countries.");
      wcAsset.firstCountry=-1;wcAsset.selected=null;wcAddXP(100);drawBar();return true;
    }
    if (id === "meteor") {
      wcEffect("meteor",cell,CELL*11,12000); count=wcDamageAt(cell,CELL*7,.06);
      wcSay("METEOR STRIKE — impact at selected map point; " + count + " country/countries affected.");
    } else if (id === "storm" || id === "tornado" || id === "volcano") {
      var rad = id === "storm" ? CELL*8 : id === "tornado" ? CELL*5 : CELL*6;
      wcEffect(id,cell,rad,id === "tornado" ? 13000 : 11000); count=wcDamageAt(cell,rad,id === "storm" ? .025 : id === "tornado" ? .035 : .045);
      wcSay((id === "storm" ? "STORM" : id === "tornado" ? "TORNADO" : "VOLCANIC ERUPTION") + " at clicked point — " + count + " country/countries affected.");
    } else if (["tree","building","tower","statue"].indexOf(id)>=0) {
      var p = wcCellXY(cell); wcAsset.objects.push({id:id,x:p.x,y:p.y,t:now}); if(wcAsset.objects.length>300)wcAsset.objects.shift();
      wcSay(id.toUpperCase() + " placed at clicked map position.");
    } else return false;
    wcAsset.selected=null;wcAddXP(75);drawBar();return true;
  }

  var oldMapClick = onMapClick;
  onMapClick = function (i) {
    if (Number(MW_SELECTED_SCENARIO) === 2026 && phase !== "war" && phase !== "over" && wcAsset.selected && wcUseAsset(i)) return;
    oldMapClick.apply(this, arguments);
  };

  var oldRender = render;
  render = function () {
    oldRender.apply(this, arguments);
    // Asset Bar is available only in the 2026 scenario before the war starts.
    var active = Number(MW_SELECTED_SCENARIO) === 2026 && phase !== "war" && phase !== "over";
    bar.style.display = active ? "flex" : "none";
    if (!active) { toggle.style.display = "none"; return; }
    var now = performance.now();
    ctx.save(); ctx.setTransform(view.z,0,0,view.z,view.x,view.y);
    wcAsset.effects = wcAsset.effects.filter(function(e){return now-e.t<e.duration;});
    wcAsset.effects.forEach(function(e){
      var age=now-e.t, p=age/e.duration, pulse=1+0.12*Math.sin(age/120), r=e.radius*pulse;
      ctx.save(); ctx.globalAlpha=Math.max(0,1-p*.8);
      if(e.type==="meteor"){
        var fall=Math.min(1,age/1050), mx=e.x-r*.9*(1-fall), my=e.y-r*1.8*(1-fall);
        ctx.strokeStyle="rgba(255,205,105,.9)";ctx.lineWidth=Math.max(2,CELL*.16);ctx.beginPath();ctx.moveTo(mx-r*.32,my-r*.65);ctx.lineTo(mx,my);ctx.stroke();
      }
      if(e.type==="meteor"||e.type==="tsar"||e.type==="nuclear"){
        var rr=r*(.35+p*.65),g=ctx.createRadialGradient(e.x,e.y,2,e.x,e.y,rr);
        g.addColorStop(0,"rgba(255,245,190,.95)");g.addColorStop(.18,"rgba(255,130,45,.82)");g.addColorStop(.48,"rgba(70,65,62,.65)");g.addColorStop(1,"rgba(20,24,28,0)");ctx.fillStyle=g;ctx.beginPath();ctx.arc(e.x,e.y,rr,0,Math.PI*2);ctx.fill();
        for(var j=0;j<7;j++){var a=e.seed+j*2.399,dist=rr*(.3+(j%3)*.18);ctx.fillStyle="rgba(35,35,35,"+(0.28*(1-p))+")";ctx.beginPath();ctx.arc(e.x+Math.cos(a)*dist,e.y+Math.sin(a)*dist,rr*(.08+(j%2)*.035),0,Math.PI*2);ctx.fill();}
      }else if(e.type==="storm"){
        ctx.strokeStyle="rgba(160,210,255,.75)";ctx.lineWidth=2/view.z;for(var s=0;s<5;s++){ctx.beginPath();ctx.arc(e.x,e.y,r*(.35+s*.13),0,Math.PI*2);ctx.stroke();}
        ctx.fillStyle="rgba(70,100,130,.24)";ctx.beginPath();ctx.arc(e.x,e.y,r*.8,0,Math.PI*2);ctx.fill();
      }else if(e.type==="tornado"){
        var driftX=e.x+Math.sin(age/950+e.seed)*r*.75, driftY=e.y+Math.cos(age/1250+e.seed)*r*.22;
        ctx.strokeStyle="rgba(205,225,235,.8)";ctx.lineWidth=3/view.z;for(var t=0;t<5;t++){ctx.beginPath();ctx.ellipse(driftX+Math.sin(age/180+t)*r*.12,driftY,r*(.18+t*.07),r*(.65-t*.08),0,0,Math.PI*2);ctx.stroke();}
      }else if(e.type==="volcano"){
        ctx.fillStyle="rgba(55,45,42,.35)";ctx.beginPath();ctx.arc(e.x,e.y,r*.7,0,Math.PI*2);ctx.fill();ctx.strokeStyle="rgba(255,105,25,.85)";ctx.lineWidth=3/view.z;ctx.beginPath();ctx.arc(e.x,e.y,r*(.25+.05*Math.sin(age/100)),0,Math.PI*2);ctx.stroke();
      }else if(e.type==="plus"||e.type==="minus"){
        ctx.font="bold "+(CELL*2.2)+"px Arial";ctx.textAlign="center";ctx.fillStyle=e.type==="plus"?"#68ff9b":"#ff6969";ctx.fillText(e.type==="plus"?"+5%":"−5%",e.x,e.y-r*(.2+p));
      }
      ctx.restore();
    });
    wcAsset.objects.forEach(function(o){ctx.font=(CELL*1.8)+"px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(o.id==="tree"?"🌳":o.id==="building"?"🏢":o.id==="tower"?"🗼":"🗿",o.x,o.y);});
    ctx.restore();
    if(Date.now()>wcAsset.toastUntil)toast.classList.remove("show");
  };

  var oldReset = resetToSetup;
  resetToSetup = function(){
    var r=oldReset.apply(this,arguments);wcAsset.selected=null;wcAsset.firstCountry=-1;wcAsset.effects=[];wcAsset.objects=[];wcAsset.xp=0;wcAsset.level=1;wcAsset.hidden=false;bar.classList.remove("wc-hidden");toggle.style.display="none";drawBar();return r;
  };
  console.log("World Conquest in-game Asset Bar enabled.");
})();
/* =========================================
   MODERN WARS — REAL RELIEF VISION
   ========================================= */
(function () {
  var reliefButton = document.getElementById("btnRelief");
  if (!reliefButton) {
    console.error("RELIEF VISION button not found.");
    return;
  }

  var reliefOn = false;
  var reliefReady = false;
  var reliefLoading = false;
  var reliefClass = new Uint8Array(N);

  var TERRAIN_ZOOM = 4;

  function getReliefColor(i) {
    if (!reliefOn || !reliefReady) {
      return countries[owner[i]].color;
    }

    if (reliefClass[i] === 3) return "#f1f2f3";
    if (reliefClass[i] === 2) return "#858c93";
    if (reliefClass[i] === 1) return "#214d2b";

    return "#718b55";
  }

  /* გამოსახულების ჩატვირთვა და პიქსელების წაკითხვა */
  function loadPixelImage(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.crossOrigin = "anonymous";

      img.onload = function () {
        try {
          var canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth || img.width;
          canvas.height = img.naturalHeight || img.height;

          var context = canvas.getContext("2d", {
            willReadFrequently: true
          });

          context.drawImage(img, 0, 0);

          resolve({
            width: canvas.width,
            height: canvas.height,
            data: context.getImageData(
              0, 0, canvas.width, canvas.height
            ).data
          });
        } catch (error) {
          reject(error);
        }
      };

      img.onerror = function () {
        reject(new Error("Could not load terrain image."));
      };

      img.src = url;
    });
  }

  /* Mercator კოორდინატები */
  function reliefMercY(lat) {
    lat = Math.max(-85.05112878, Math.min(85.05112878, lat));
    var rad = lat * Math.PI / 180;

    return (
      1 - Math.log(
        Math.tan(rad) + 1 / Math.cos(rad)
      ) / Math.PI
    ) / 2;
  }

  /* ESA WorldCover — ტყეების რეალური მდებარეობა */
async function loadForestData() {
  var width = 720;
  var height = 286;

  var params = new URLSearchParams({
    SERVICE: "WMS",
    VERSION: "1.1.1",
    REQUEST: "GetMap",
    LAYERS: "esa-worldcover-map-10m-2021-v2_map",
    STYLES: "",
    SRS: "EPSG:4326",
    BBOX: "-180,-60,180,83",
    WIDTH: String(width),
    HEIGHT: String(height),
    FORMAT: "image/png"
  });

  var urls = [
    "https://titiler.terrascope.be/wms?" + params.toString(),
    "https://mapproxy.terrascope.be/mapproxy/service?" + params.toString()
  ];

  var lastError;

  for (var i = 0; i < urls.length; i++) {
    try {
      return await loadPixelImage(urls[i]);
    } catch (error) {
      lastError = error;
      console.warn("Forest source failed:", urls[i], error);
    }
  }

  throw lastError || new Error("Forest data unavailable.");
}
  /* AWS Terrain Tiles — რეალური სიმაღლეები */
 async function loadElevationTiles() {
  var z = 4;
  var tileCount = 1 << z;

  var needed = Object.create(null);

  // ვითხოვთ მხოლოდ იმ ფილებს, რომლებშიც ხმელეთია.
  for (var n = 0; n < landList.length; n++) {
    var i = landList[n];
    var row = (i / COLS) | 0;
    var col = i - row * COLS;

    var lon = LON0 + (col + 0.5) * DL;
    var lat = LAT1 - (row + 0.5) * DL;

    var x = Math.floor(
      (lon + 180) / 360 * tileCount
    );

    var y = Math.floor(
      reliefMercY(lat) * tileCount
    );

    x = Math.max(0, Math.min(tileCount - 1, x));
    y = Math.max(0, Math.min(tileCount - 1, y));

    needed[x + "/" + y] = { x: x, y: y };
  }

  var jobs = Object.keys(needed).map(function (key) {
    return needed[key];
  });

  var tiles = {};
  var nextJob = 0;
  var completed = 0;
  var loaded = 0;

  async function worker() {
    while (true) {
      var jobIndex = nextJob++;

      if (jobIndex >= jobs.length) return;

      var job = jobs[jobIndex];
      var key = job.x + "/" + job.y;

      var url =
        "https://s3.amazonaws.com/elevation-tiles-prod/" +
        "terrarium/" + z + "/" + job.x + "/" + job.y + ".png";

      try {
        tiles[key] = await loadPixelImage(url);
        loaded++;
      } catch (error) {
        tiles[key] = null;
        console.warn("Terrain tile unavailable:", url, error);
      }

      completed++;

      reliefButton.textContent =
        "RELIEF LOADING " + completed + "/" + jobs.length;
    }
  }

  var workers = [];

  for (var w = 0; w < 5; w++) {
    workers.push(worker());
  }

  await Promise.all(workers);

  if (loaded === 0) {
    throw new Error("No elevation tiles loaded.");
  }

  console.log(
    "Relief elevation tiles loaded:",
    loaded,
    "of",
    jobs.length
  );

  return {
    zoom: z,
    tiles: tiles
  };
}
  /* ორივე მონაცემთა წყაროს გაერთიანება */
  async function buildReliefData() {
    if (!landList.length) {
      throw new Error("The map is not ready yet.");
    }

    var results = await Promise.all([
      loadForestData(),
      loadElevationTiles()
    ]);

    var forestData = results[0];
    var elevationData = results[1];

    var z = elevationData.zoom;
    var tileCount = 1 << z;
    var tiles = elevationData.tiles;

    for (var n = 0; n < landList.length; n++) {
      var i = landList[n];

      var row = (i / COLS) | 0;
      var col = i - row * COLS;

      var lon = LON0 + (col + 0.5) * DL;
      var lat = LAT1 - (row + 0.5) * DL;

      /* ტყის მონაცემების პიქსელი */
      var forest = false;

      if (lat <= 83 && lat >= -60) {
        var fx = Math.floor(
          (lon + 180) / 360 * forestData.width
        );

        var fy = Math.floor(
          (83 - lat) / 143 * forestData.height
        );

        fx = Math.max(0, Math.min(forestData.width - 1, fx));
        fy = Math.max(0, Math.min(forestData.height - 1, fy));

        var forestOffset =
          (fy * forestData.width + fx) * 4;

        var fr = forestData.data[forestOffset];
        var fg = forestData.data[forestOffset + 1];
        var fb = forestData.data[forestOffset + 2];

        forest =
          (fr < 80 && fg > 50 && fg > fr * 1.35 && fg > fb * 1.25);
      }

      /* სიმაღლის კოორდინატები */
      var worldX = (lon + 180) / 360 * tileCount * 256;
      var worldY = reliefMercY(lat) * tileCount * 256;

      var tileX = Math.floor(worldX / 256);
      var tileY = Math.floor(worldY / 256);

      tileX = Math.max(0, Math.min(tileCount - 1, tileX));
      tileY = Math.max(0, Math.min(tileCount - 1, tileY));

      var pixelX = Math.floor(worldX - tileX * 256);
      var pixelY = Math.floor(worldY - tileY * 256);

      var tile = tiles[tileX + "/" + tileY];

      if (!tile) {
        if (forest) reliefClass[i] = 1;
        continue;
      }

      pixelX = Math.max(0, Math.min(tile.width - 1, pixelX));
      pixelY = Math.max(0, Math.min(tile.height - 1, pixelY));

      var elevationOffset =
        (pixelY * tile.width + pixelX) * 4;

      var er = tile.data[elevationOffset];
      var eg = tile.data[elevationOffset + 1];
      var eb = tile.data[elevationOffset + 2];
      var ea = tile.data[elevationOffset + 3];

      if (ea === 0) {
        if (forest) reliefClass[i] = 1;
        continue;
      }

      /* Terrarium სიმაღლის ფორმულა */
      var elevation =
        er * 256 + eg + eb / 256 - 32768;

      if (elevation >= 3200) {
        reliefClass[i] = 3;
      } else if (elevation >= 1600) {
        reliefClass[i] = 2;
      } else if (forest) {
        reliefClass[i] = 1;
      }
    }
  }

  /* ძირითადი რუკის გადახატვა */
  drawBase = function () {
    var g = bctx;

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#0b2239";
    g.fillRect(0, 0, base.width, base.height);
    g.setTransform(SS, 0, 0, SS, 0, 0);

    var n, i, r, c;

    for (n = 0; n < landList.length; n++) {
      i = landList[n];

      r = (i / COLS) | 0;
      c = i - r * COLS;

      g.fillStyle = getReliefColor(i);
      g.fillRect(c * CELL, r * CELL, CELL, CELL);
    }

    var bp = new Path2D();
    var cp = new Path2D();

    for (n = 0; n < landList.length; n++) {
      edgeSegs(landList[n], bp, cp);
    }

    strokePaths(g, bp, cp);
  };

  /* შეცვლილი უჯრების გადახატვა */
  repaintCells = function (list) {
    stampN++;

    var set = [];

    for (var a = 0; a < list.length; a++) {
      var t = list[a];
      var r = (t / COLS) | 0;
      var c = t - r * COLS;

      for (var dr = -1; dr <= 1; dr++) {
        for (var dc = -1; dc <= 1; dc++) {
          var rr = r + dr;
          var cc = c + dc;

          if (
            rr < 0 || rr >= ROWS ||
            cc < 0 || cc >= COLS
          ) continue;

          var j = rr * COLS + cc;

          if (land[j] && stamp[j] !== stampN) {
            stamp[j] = stampN;
            set.push(j);
          }
        }
      }
    }

    var g = bctx;
    g.setTransform(SS, 0, 0, SS, 0, 0);

    var n, i, r2, c2;

    for (n = 0; n < set.length; n++) {
      i = set[n];

      r2 = (i / COLS) | 0;
      c2 = i - r2 * COLS;

      g.fillStyle = getReliefColor(i);
      g.fillRect(c2 * CELL, r2 * CELL, CELL, CELL);
    }

    var bp = new Path2D();
    var cp = new Path2D();

    for (n = 0; n < set.length; n++) {
      edgeSegs(set[n], bp, cp);
    }

    strokePaths(g, bp, cp);
  };

  /* RELIEF VISION ღილაკი */
  reliefButton.addEventListener("click", async function () {
    if (reliefLoading) return;

    if (!reliefReady) {
      reliefLoading = true;
      reliefButton.disabled = true;
      reliefButton.textContent = "RELIEF LOADING...";

      try {
        await buildReliefData();

        reliefReady = true;
        reliefOn = true;

        reliefButton.disabled = false;
        reliefButton.textContent = "RELIEF VISION: ON";
        reliefButton.title = "Click to return to country colors.";

        reliefButton.classList.add("on");
        dirty = true;
      } catch (error) {
        console.error("Relief Vision error:", error);

        reliefButton.disabled = false;
        reliefButton.textContent = "RELIEF VISION: RETRY";
        reliefButton.title =
          "Relief data could not be loaded. Check your connection and retry.";

        if (typeof setMsg === "function") {
          setMsg("RELIEF DATA COULD NOT LOAD. TRY AGAIN.");
        }
      }

      reliefLoading = false;
      return;
    }

    reliefOn = !reliefOn;

    reliefButton.textContent = reliefOn
      ? "RELIEF VISION: ON"
      : "RELIEF VISION: OFF";


    dirty = true;
  });

  console.log("Modern Wars Relief Vision added.");
})();
/* =====================================================
   LIVE FLAG ADVANCE v3
   MANY NATIONAL FLAGS + BOTH SIDES IN BATTLE
   1 flag ≈ 500 soldiers
   ===================================================== */

(function () {
  if (window.MW_FLAG_ADVANCE_INSTALLED) return;

  if (
    typeof mwGetFlagImage !== "function" ||
    typeof mwFlagCodeForCountry !== "function" ||
    typeof render !== "function" ||
    typeof startWar !== "function" ||
    typeof resetToSetup !== "function" ||
    typeof simTick !== "function"
  ) {
    console.error("Flag Advance: required systems not found.");
    return;
  }

  window.MW_FLAG_ADVANCE_INSTALLED = true;

  // ---------- SETTINGS ----------

  var SOLDIERS_PER_FLAG = 0.5;
  var MAX_FLAGS_PER_COUNTRY = 100;
  var REBUILD_EVERY_TICKS = 3;

  var FLAG_SIZE = 1.45;

  var countryFlags = [];
  var lastRebuildTick = -999;
  var rebuildPending = false;
  var popEvents = [];

  // ---------- COUNTRY BORDER COLLECTION ----------

  function collectCountryBorders() {
    var borders = [];

    for (var k = 0; k < countries.length; k++) {
      borders[k] = [];
    }

    for (var n = 0; n < landList.length; n++) {
      var i = landList[n];
      var k = owner[i];

      if (k < 0 || k >= countries.length) continue;

      var r = (i / COLS) | 0;
      var c = i - r * COLS;

      var edge =
        (r === 0 || !land[i - COLS] || owner[i - COLS] !== k) ||
        (r === ROWS - 1 || !land[i + COLS] || owner[i + COLS] !== k) ||
        (c === 0 || !land[i - 1] || owner[i - 1] !== k) ||
        (c === COLS - 1 || !land[i + 1] || owner[i + 1] !== k);

      if (edge) {
        borders[k].push(i);
      }
    }

    return borders;
  }

  // ---------- SPREAD FLAGS EVENLY ----------

  function spreadPick(arr, amount) {
    if (!arr || !arr.length || amount <= 0) return [];

    amount = Math.min(amount, arr.length);

    if (arr.length <= amount) {
      return arr.slice();
    }

    var out = [];
    var step = arr.length / amount;

    for (var i = 0; i < amount; i++) {
      var index = Math.floor((i + 0.5) * step);
      out.push(arr[Math.min(arr.length - 1, index)]);
    }

    return out;
  }

  // ---------- BUILD FLAGS FOR ONE COUNTRY ----------

 function rebuildCountryFlags(k, border) {
  var country = countries[k];

  if (
    !country ||
    country.alive === false ||
    Number(country.side) <= 0 ||
    !border ||
    !border.length
  ) {
    countryFlags[k] = [];
    return;
  }

  var armyNow;

  if (phase === "setup") {
    armyNow = Number(country.troops0);
  } else {
    armyNow = Number(country.army);

    if (!isFinite(armyNow)) {
      armyNow = Number(country.troops0) || 0;
    }
  }

  if (!isFinite(armyNow) || armyNow <= 0) {
    countryFlags[k] = [];
    return;
  }

  // MUCH MORE FLAGS DURING WAR
  var inWar = phase === "war";

  var soldiersPerFlag = inWar ? 0.1 : 0.5;
  var maxFlags = inWar ? 250 : 100;

  var wantedFlags = Math.ceil(
    armyNow / soldiersPerFlag
  );

  wantedFlags = Math.max(
    1,
    Math.min(maxFlags, wantedFlags)
  );

  var spaceLimit = Math.max(
    1,
    Math.floor(border.length * (inWar ? 0.9 : 0.5))
  );

  wantedFlags = Math.min(
    wantedFlags,
    spaceLimit
  );

  var picked = spreadPick(border, wantedFlags);

  countryFlags[k] = picked.map(function (cell) {
    var row = (cell / COLS) | 0;
    var col = cell - row * COLS;

    return {
      cell: cell,
      x: (col + 0.5) * CELL,
      y: (row + 0.5) * CELL
    };
  });
}
  // ---------- REBUILD ALL COUNTRIES ----------

  function rebuildAllFlags() {
    var borders = collectCountryBorders();

    countryFlags = new Array(countries.length);

    for (var k = 0; k < countries.length; k++) {
      rebuildCountryFlags(k, borders[k]);
    }

    lastRebuildTick = tickCount;
    rebuildPending = false;
  }

  // ---------- WRAP START WAR ----------

  var oldStartWarForFlags3 = startWar;

  startWar = function () {
    var result = oldStartWarForFlags3.apply(this, arguments);

    rebuildAllFlags();

    return result;
  };

  // ---------- WRAP RESET ----------

  var oldResetForFlags3 = resetToSetup;

  resetToSetup = function () {
    var result = oldResetForFlags3.apply(this, arguments);

    countryFlags = [];
    popEvents = [];

    lastRebuildTick = -999;
    rebuildPending = false;

    return result;
  };

  // ---------- TERRITORY CAPTURE EFFECT ----------

  if (typeof conquerSim === "function") {
    var oldConquerForFlags3 = conquerSim;

    conquerSim = function (k, t) {
      var result = oldConquerForFlags3.apply(this, arguments);

      var row = (t / COLS) | 0;
      var col = t - row * COLS;

      popEvents.push({
        x: (col + 0.5) * CELL,
        y: (row + 0.5) * CELL,
        t: performance.now()
      });

      if (popEvents.length > 300) {
        popEvents.shift();
      }

      // Update both countries' flags after territory changes.
      rebuildPending = true;

      return result;
    };
  }

  // ---------- UPDATE FLAGS DURING WAR ----------

  var oldSimTickForFlags3 = simTick;

  simTick = function () {
    var result = oldSimTickForFlags3.apply(this, arguments);

    if (
      phase === "war" &&
      tickCount - lastRebuildTick >= REBUILD_EVERY_TICKS
    ) {
      rebuildPending = true;
    }

    return result;
  };

  // ---------- DRAW ONE FLAG ----------

  function drawCountryFlag(x, y, img) {
    if (
      !img ||
      !img.complete ||
      !img.naturalWidth
    ) return;

    var w = CELL * FLAG_SIZE;
    var h = w * (
      img.naturalHeight / img.naturalWidth
    );

    ctx.save();

    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = 2 / Math.max(0.5, view.z);

    ctx.drawImage(
      img,
      x - w / 2,
      y - h - CELL * 0.08,
      w,
      h
    );

    ctx.restore();
  }

  // ---------- DRAW ALL NATIONAL FLAGS ----------

  function drawFlagAdvance() {
    if (!countryFlags.length) return;

    ctx.save();

    ctx.setTransform(
      view.z, 0, 0, view.z,
      view.x, view.y
    );

    // Draw only flags around the visible screen area.
    var left = -Infinity;
    var right = Infinity;
    var top = -Infinity;
    var bottom = Infinity;

    if (typeof cv !== "undefined") {
      left = -view.x / view.z - CELL * 2;
      top = -view.y / view.z - CELL * 2;

      right = (cv.width - view.x) / view.z + CELL * 2;
      bottom = (cv.height - view.y) / view.z + CELL * 2;
    }

    // Every active country gets its own flags.
    // This includes BOTH opposing countries in battle.

    for (var k = 0; k < countryFlags.length; k++) {
      var arr = countryFlags[k];

      if (!arr || !arr.length) continue;

      var country = countries[k];

      if (!country || country.alive === false) continue;

      var code = mwFlagCodeForCountry(country);

      if (!code) continue;

      var img = mwGetFlagImage(code);

      if (!img || !img.complete || !img.naturalWidth) continue;

      for (var i = 0; i < arr.length; i++) {
        var flag = arr[i];

        if (
          flag.x < left ||
          flag.x > right ||
          flag.y < top ||
          flag.y > bottom
        ) continue;

        drawCountryFlag(
          flag.x,
          flag.y,
          img
        );
      }
    }

    // ---------- CAPTURE ANIMATION ----------

    var now = performance.now();

    popEvents = popEvents.filter(function (p) {
      return now - p.t < 500;
    });

    popEvents.forEach(function (p) {
      var age = now - p.t;
      var progress = age / 500;

      ctx.beginPath();

      ctx.arc(
        p.x,
        p.y,
        CELL * (0.3 + progress * 1.1),
        0,
        Math.PI * 2
      );

      ctx.strokeStyle =
        "rgba(255,255,255," +
        (0.8 * (1 - progress)) +
        ")";

      ctx.lineWidth =
        1.4 / Math.max(0.5, view.z);

      ctx.stroke();
    });

    ctx.restore();
  }

  // ---------- WRAP RENDER ----------

  var oldRenderForFlags3 = render;

  render = function () {
    var result = oldRenderForFlags3.apply(this, arguments);

    // Refresh flag positions after territory changes
    // and after army numbers change.
    if (rebuildPending) {
      rebuildAllFlags();
    }

    if (phase === "war" || phase === "over") {
      drawFlagAdvance();
    }

    return result;
  };

  // ---------- READY ----------

  console.log(
    "LIVE FLAG ADVANCE v3 ENABLED. " +
    "More flags, both countries visible, " +
    "1 flag per approximately 500 soldiers."
  );

})();
/* =====================================================
   MODERN WARS — SHIFT DRAG MULTI-COUNTRY ASSIGNMENT
   FIXED:
   1. SHIFT-drag does not pan or zoom the map.
   2. Every country inside the rectangle is assigned
      to the currently selected SIDE A/B/C/D/NEUTRAL.
   3. Uses setSide() so sideArr, country.side and colors
      stay synchronized for the war simulation.
   ===================================================== */

(function () {
  if (window.MW_RECT_SELECT_INSTALLED) return;

  var mapCanvas = document.getElementById("map");
  var mapBoxElement = document.getElementById("mapBox");

  if (!mapCanvas || !mapBoxElement) {
    console.error("Country selection: map elements missing.");
    return;
  }

  if (
    typeof countries === "undefined" ||
    typeof owner === "undefined" ||
    typeof land === "undefined" ||
    typeof landList === "undefined" ||
    typeof view === "undefined" ||
    typeof setSide !== "function" ||
    typeof render !== "function"
  ) {
    console.error("Country selection: required map variables are unavailable.");
    return;
  }

  window.MW_RECT_SELECT_INSTALLED = true;

  var selecting = false;
  var dragged = false;
  var startX = 0;
  var startY = 0;
  var currentX = 0;
  var currentY = 0;

  var selectedPath = new Path2D();
  var selectedCountryIds = [];
  var selectedCount = 0;

  // The rectangle is fixed to the screen, not attached to map movement.
  var marquee = document.createElement("div");
  marquee.id = "mwCountryMarquee";

  Object.assign(marquee.style, {
    position: "fixed",
    display: "none",
    pointerEvents: "none",
    boxSizing: "border-box",
    border: "2px solid rgba(35,155,255,0.98)",
    background: "rgba(35,130,255,0.18)",
    zIndex: "99999"
  });

  document.body.appendChild(marquee);

  function stopEvent(e) {
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();

    if (e.stopImmediatePropagation) {
      e.stopImmediatePropagation();
    }
  }

  // Read the game's actual selected tool.
  // setTool() updates this variable whenever A/B/C/D/NEUTRAL is clicked.
  function getSelectedSide() {
    var side = Number(tool);

    if (side >= 0 && side <= 4 && side === Math.floor(side)) {
      return side;
    }

    return null; // e.g. EDIT tool is selected
  }

  function updateMarquee(x, y) {
    currentX = x;
    currentY = y;

    marquee.style.left = Math.min(startX, currentX) + "px";
    marquee.style.top = Math.min(startY, currentY) + "px";
    marquee.style.width = Math.abs(currentX - startX) + "px";
    marquee.style.height = Math.abs(currentY - startY) + "px";
  }

  function clearSelection() {
    selectedPath = new Path2D();
    selectedCountryIds = [];
    selectedCount = 0;
    window.MW_SELECTED_COUNTRY_IDS = [];

    render();

    if (typeof setMsg === "function") {
      setMsg("Country selection cleared.");
    }
  }

  window.MW_CLEAR_COUNTRY_SELECTION = clearSelection;

  function finishSelection() {
    var rect = mapCanvas.getBoundingClientRect();

    if (!rect.width || !rect.height || !view.z) return;

    function screenToWorld(x, y) {
      var canvasX = (x - rect.left) * mapCanvas.width / rect.width;
      var canvasY = (y - rect.top) * mapCanvas.height / rect.height;

      return {
        x: (canvasX - view.x) / view.z,
        y: (canvasY - view.y) / view.z
      };
    }

    var a = screenToWorld(
      Math.min(startX, currentX),
      Math.min(startY, currentY)
    );

    var b = screenToWorld(
      Math.max(startX, currentX),
      Math.max(startY, currentY)
    );

    var minCol = Math.max(0, Math.floor(Math.min(a.x, b.x) / CELL));
    var maxCol = Math.min(COLS - 1, Math.floor(Math.max(a.x, b.x) / CELL));
    var minRow = Math.max(0, Math.floor(Math.min(a.y, b.y) / CELL));
    var maxRow = Math.min(ROWS - 1, Math.floor(Math.max(a.y, b.y) / CELL));

    // Find all countries touched by the selection rectangle.
    var found = new Uint8Array(countries.length);

    for (var row = minRow; row <= maxRow; row++) {
      for (var col = minCol; col <= maxCol; col++) {
        var cell = row * COLS + col;
        if (!land[cell]) continue;

        var countryIndex = owner[cell];

        if (countryIndex >= 0 && countryIndex < countries.length) {
          found[countryIndex] = 1;
        }
      }
    }

    selectedCountryIds = [];

    for (var k = 0; k < found.length; k++) {
      if (found[k]) selectedCountryIds.push(k);
    }

    selectedCount = selectedCountryIds.length;
    window.MW_SELECTED_COUNTRY_IDS = selectedCountryIds.slice();

    // Assign every selected country using the game's real setSide() function.
    // This updates BOTH countries[k].side and sideArr[k].
    var selectedSide = getSelectedSide();
    var assignedCount = 0;

    if (selectedSide !== null && selectedCount > 0) {
      selectedCountryIds.forEach(function (countryIndex) {
        if (!countries[countryIndex]) return;

        setSide(countryIndex, selectedSide);
        assignedCount++;
      });

      if (typeof updateSideUI === "function") {
        updateSideUI();
      }
    }

    // Highlight the complete countries, not only the rectangle area.
    selectedPath = new Path2D();

    for (var n = 0; n < landList.length; n++) {
      var cellIndex = landList[n];
      var ownerIndex = owner[cellIndex];

      if (ownerIndex < 0 || !found[ownerIndex]) continue;

      var cellRow = (cellIndex / COLS) | 0;
      var cellCol = cellIndex - cellRow * COLS;

      selectedPath.rect(
        cellCol * CELL,
        cellRow * CELL,
        CELL,
        CELL
      );
    }

    render();

    if (typeof setMsg === "function") {
      if (selectedSide === null) {
        setMsg(
          selectedCount +
          " COUNTRIES SELECTED. Choose SIDE A, B, C or D first."
        );
      } else {
        var sideName = selectedSide === 0
          ? "NEUTRAL"
          : "SIDE " + String.fromCharCode(64 + selectedSide);

        setMsg(
          assignedCount +
          " COUNTRIES ASSIGNED TO " +
          sideName +
          ". PRESS ESC TO CLEAR THE HIGHLIGHT."
        );
      }
    }

    console.log(
      "Shift selection:",
      selectedCountryIds,
      "assigned side:",
      selectedSide
    );
  }

  // CAPTURE PHASE: intercept SHIFT+left pointer before map pan handlers.
  window.addEventListener("pointerdown", function (e) {
    if (e.target !== mapCanvas) return;
    if (!e.shiftKey || e.button !== 0) return;

    stopEvent(e);

    selecting = true;
    dragged = false;
    startX = e.clientX;
    startY = e.clientY;
    currentX = startX;
    currentY = startY;

    marquee.style.display = "block";
    updateMarquee(currentX, currentY);
  }, true);

  // While selecting, block all map pointer handlers so the map cannot move.
  window.addEventListener("pointermove", function (e) {
    if (!selecting) return;

    stopEvent(e);

    if (
      Math.abs(e.clientX - startX) > 4 ||
      Math.abs(e.clientY - startY) > 4
    ) {
      dragged = true;
    }

    updateMarquee(e.clientX, e.clientY);
  }, true);

  window.addEventListener("pointerup", function (e) {
    if (!selecting) return;

    stopEvent(e);
    updateMarquee(e.clientX, e.clientY);

    selecting = false;
    marquee.style.display = "none";

    if (dragged) {
      finishSelection();
    }
  }, true);

  window.addEventListener("pointercancel", function (e) {
    if (!selecting) return;

    stopEvent(e);
    selecting = false;
    marquee.style.display = "none";
  }, true);

  // ESC clears only the highlight; assigned sides remain unchanged.
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && selectedCount > 0) {
      clearSelection();
    }
  });

  // Draw selection highlight after the normal game render.
  var originalRenderForCountrySelection = render;

  render = function () {
    var result = originalRenderForCountrySelection.apply(this, arguments);

    if (selectedCount > 0) {
      ctx.save();

      ctx.setTransform(
        view.z, 0, 0, view.z,
        view.x, view.y
      );

      ctx.fillStyle = "rgba(30,145,255,0.27)";
      ctx.fill(selectedPath);

      ctx.restore();
    }

    return result;
  };

  console.log(
    "Modern Wars: SHIFT-drag selection, map lock and side assignment enabled."
  );
})();


/* =====================================================
   MODERN WARS — Q / E KEYBOARD ZOOM + FIRST-ENTRY TUTORIAL
   Q = Zoom Out | E = Zoom In
   Original game code and existing features are preserved.
   ===================================================== */
(function () {
  "use strict";

  var MW_ZOOM_KEY_STEP = 1.25;
  var MW_TUTORIAL_SEEN_KEY = "mw_qe_zoom_tutorial_seen_v1";
  var MW_TUTORIAL_ID = "mwQEZoomTutorial";

  function mwIsTypingTarget(target) {
    if (!target) return false;
    var tag = (target.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" ||
      target.isContentEditable === true;
  }

  function mwKeyboardZoom(direction) {
    if (!cv || !view || !landList || !landList.length) return;
    var factor = direction === "in" ? MW_ZOOM_KEY_STEP : 1 / MW_ZOOM_KEY_STEP;
    zoomAt(cv.width / 2, cv.height / 2, factor);
  }

  window.addEventListener("keydown", function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (mwIsTypingTarget(e.target)) return;
    if (lobbyOpen || !rawEl("lobby") || !rawEl("lobby").classList.contains("hidden")) return;

    var key = String(e.key || "").toLowerCase();
    if (key !== "q" && key !== "e") return;

    e.preventDefault();
    if (e.repeat) return;
    mwKeyboardZoom(key === "e" ? "in" : "out");
  }, true);

  function mwCreateZoomTutorial() {
    if (rawEl(MW_TUTORIAL_ID)) return rawEl(MW_TUTORIAL_ID);

    var style = document.createElement("style");
    style.id = "mwQEZoomTutorialStyles";
    style.textContent =
      "#" + MW_TUTORIAL_ID + "{position:fixed;inset:0;z-index:99999;display:none;" +
      "align-items:center;justify-content:center;padding:18px;box-sizing:border-box;" +
      "background:rgba(2,8,15,.78);backdrop-filter:blur(5px)}" +
      "#" + MW_TUTORIAL_ID + " .mw-qe-card{width:min(440px,94vw);box-sizing:border-box;" +
      "padding:25px;border:1px solid rgba(75,220,150,.48);border-radius:18px;" +
      "background:linear-gradient(145deg,#102b29,#071522);color:#effff6;" +
      "font-family:Arial,sans-serif;text-align:center;box-shadow:0 20px 70px #0009}" +
      "#" + MW_TUTORIAL_ID + " h2{margin:0 0 8px;color:#68f0a5;font-size:23px;letter-spacing:2px}" +
      "#" + MW_TUTORIAL_ID + " .mw-qe-sub{margin:0 0 20px;color:#b5cfc4;font-size:12px;letter-spacing:1px}" +
      "#" + MW_TUTORIAL_ID + " .mw-qe-keys{display:flex;gap:12px;justify-content:center;margin:18px 0}" +
      "#" + MW_TUTORIAL_ID + " .mw-qe-key{flex:1;padding:15px 10px;border:1px solid #ffffff25;" +
      "border-radius:12px;background:#ffffff0b}" +
      "#" + MW_TUTORIAL_ID + " .mw-qe-key b{display:block;font-size:32px;color:#fff;margin-bottom:5px}" +
      "#" + MW_TUTORIAL_ID + " .mw-qe-key span{font-size:12px;color:#b8d9c8;font-weight:700}" +
      "#" + MW_TUTORIAL_ID + " .mw-qe-note{font-size:12px;color:#a9c3b6;line-height:1.5;margin:14px 0 20px}" +
      "#" + MW_TUTORIAL_ID + " button{width:100%;padding:13px;border:0;border-radius:10px;" +
      "background:linear-gradient(135deg,#22c875,#087b4c);color:#fff;font-weight:900;" +
      "letter-spacing:1.5px;cursor:pointer}";

    document.head.appendChild(style);

    var overlay = document.createElement("div");
    overlay.id = MW_TUTORIAL_ID;
    overlay.innerHTML =
      '<div class="mw-qe-card" role="dialog" aria-modal="true" aria-labelledby="mwQETitle">' +
        '<h2 id="mwQETitle">QUICK ZOOM TUTORIAL</h2>' +
        '<div class="mw-qe-sub">KEYBOARD CONTROLS</div>' +
        '<div class="mw-qe-keys">' +
          '<div class="mw-qe-key"><b>Q</b><span>ZOOM OUT</span></div>' +
          '<div class="mw-qe-key"><b>E</b><span>ZOOM IN</span></div>' +
        '</div>' +
        '<div class="mw-qe-note">Use these keys while playing to zoom the map. ' +
        'You can also use the mouse wheel or the + / − map buttons.</div>' +
        '<button type="button" id="mwQETutorialStart">GOT IT — START PLAYING</button>' +
      '</div>';

    document.body.appendChild(overlay);

    function closeTutorial() {
      overlay.style.display = "none";
      try { localStorage.setItem(MW_TUTORIAL_SEEN_KEY, "1"); } catch (err) {}
    }

    overlay.querySelector("#mwQETutorialStart").addEventListener("click", closeTutorial);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closeTutorial();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && overlay.style.display === "flex") closeTutorial();
    });

    return overlay;
  }

  function mwShowZoomTutorialOnce() {
    var seen = false;
    try { seen = localStorage.getItem(MW_TUTORIAL_SEEN_KEY) === "1"; } catch (err) {}
    if (seen) return;

    var overlay = mwCreateZoomTutorial();
    if (overlay) overlay.style.display = "flex";
  }

  // Show the tutorial after the selected map is opened and the game screen appears.
  if (typeof mwEnterSelectedScenario === "function") {
    var mwOriginalEnterSelectedScenarioForZoomTutorial = mwEnterSelectedScenario;
    mwEnterSelectedScenario = function () {
      var result = mwOriginalEnterSelectedScenarioForZoomTutorial.apply(this, arguments);
      window.setTimeout(mwShowZoomTutorialOnce, 250);
      return result;
    };
  }

  // Also support any direct entry path that opens the game through the original Play button.
  var mwPlayButton = rawEl("btnPlay");
  if (mwPlayButton) {
    mwPlayButton.addEventListener("click", function () {
      window.setTimeout(function () {
        if (!lobbyOpen) mwShowZoomTutorialOnce();
      }, 500);
    });
  }

  console.log("Modern Wars: Q = Zoom Out, E = Zoom In. First-entry zoom tutorial enabled.");
})();
