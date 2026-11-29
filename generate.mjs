// generate.mjs — draws the Global Edition poster for Sunday 29 November 2026
// (make.fun competition news-image-20261129) as an SVG, then renders it to
// entry.png with the locally cached Chromium headless shell.
//
// Why SVG + a pre-rendered PNG: the grading sandbox runs main.ts with no
// network and no dependable font stack, and earlier editions proved that
// programs which draw at grade time (Python/PIL, system fonts) die there.
// So all drawing happens here, at build time; main.ts only copies the
// finished entry.png into /output.
//
// Content rule for this poster: every story comes from SOURCES.md (57
// stories verified against named outlets for the 28 Nov 2026 UTC cycle,
// which is 29 Nov in Asia). Claims are printed as claims — the Russian
// drone figure carries a CLAIM chip, the Sanaa casualties are attributed
// to the Houthis in the headline itself — and no unverified superlative
// is printed as fact.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const CHROMIUM =
  process.env.CHROMIUM_BIN ??
  `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell`;

// ---------------------------------------------------------------- palette
const PAPER = "#f8f4e9";
const INK = "#17203a";
const FAINT = "#5a5f6e";
const ACCENT = "#b3232a";
const CARD = "#fffdf6";
const RULE = "#c9c2ae";

const REGION_COLORS = {
  "NORTH AMERICA": "#20509e",
  "LATIN AMERICA": "#1e7a4f",
  EUROPE: "#6a3fa0",
  "MIDDLE EAST": "#b06a00",
  AFRICA: "#a03a5e",
  "ASIA-PACIFIC": "#0e7d86",
  GLOBAL: "#444c5c",
};

const STATUS_COLORS = {
  CONFIRMED: "#1e7a4f",
  OFFICIAL: "#20509e",
  REPORTED: "#b06a00",
  CLAIM: "#b3232a",
};

// ---------------------------------------------------------------- helpers
function esc(s) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

// One SVG <text> element. opts: size, weight, fill, anchor, family, ls
// (letter-spacing), style.
function txt(x, y, s, opts = {}) {
  const {
    size = 11,
    weight = 400,
    fill = INK,
    anchor = "start",
    family = "sans",
    ls = null,
    italic = false,
  } = opts;
  const font =
    family === "serif"
      ? "Georgia, 'Times New Roman', serif"
      : "'DejaVu Sans', Arial, Helvetica, sans-serif";
  const lsAttr = ls === null ? "" : ` letter-spacing="${ls}"`;
  const styleAttr = italic ? ` font-style="italic"` : "";
  return `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${lsAttr}${styleAttr}>${esc(s)}</text>`;
}

function hline(x1, x2, y, w = 1, color = INK) {
  return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${color}" stroke-width="${w}"/>`;
}

function box(x, y, w, h, fill = CARD, stroke = RULE, sw = 1, r = 4) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
}

// A small filled label chip with white bold text.
function chip(x, y, label, color) {
  const w = 8 + label.length * 6.4;
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="14" rx="3" fill="${color}"/>` +
    txt(x + w / 2, y + 10.5, label, {
      size: 8.5,
      weight: 700,
      fill: "#ffffff",
      anchor: "middle",
    })
  );
}

// ---------------------------------------------------------------- the day
// Sunday 29 November 2026 (verified against the calendar: 2026-11-29 is a
// Sunday; the Spain election story in the sources is itself a Sunday vote).
const DAY_NAME = "SUNDAY";
const DATE_LINE = "29 NOVEMBER 2026";

// Weather for the day itself, Open-Meteo daily forecast for 29 Nov 2026
// (max temperature + WMO weather code, fetched at build time).
const WEATHER = [
  ["New York", 11, "overcast"],
  ["Mexico City", 18, "rain"],
  ["Madrid", 12, "fog"],
  ["Paris", 9, "rain"],
  ["Gaza", 22, "overcast"],
  ["Kinshasa", 32, "drizzle"],
  ["Taipei", 21, "overcast"],
  ["Melbourne", 18, "drizzle"],
];

// The six lead stories: region, status chip, headline (pre-broken lines),
// dek (pre-broken lines) and the outlet line.
const LEAD_MAIN = [
  {
    region: "ASIA-PACIFIC",
    status: "CONFIRMED",
    headline: ["Taiwan votes: KMT 11, DPP 10;", "nuclear referendum passes at 62%"],
    dek: [
      "All 22 local races called by 14:00 UTC. China answers with 33",
      "warplanes and 8 warships sent near the island the same day.",
    ],
    outlet: "AP · TAIPEI",
  },
  {
    region: "NORTH AMERICA",
    status: "CONFIRMED",
    headline: ["United Fidelity Bank seized in", "$5.9B failure — biggest in 2 years"],
    dek: [
      "First Citizens takes the deposits and assets; the FDIC puts",
      "the cost to its insurance fund at $1.83 billion.",
    ],
    outlet: "REUTERS · WASHINGTON",
  },
];

const LEAD_ROW = [
  {
    region: "EUROPE",
    status: "CONFIRMED",
    headline: ["Spain votes Sunday;", "right leads final polls"],
    dek: [
      "PP ahead of Sánchez's Socialists,",
      "Vox third; PP+Vox polled above",
      "the 176 seats needed to govern.",
    ],
    outlet: "REUTERS · MADRID",
  },
  {
    region: "AFRICA",
    status: "REPORTED",
    headline: ["Ebola tops 12,120 cases;", "5,947 dead in DR Congo"],
    dek: [
      "DRC SitRep N°195, updated 01:27 UTC.",
      "Uganda opens the first mRNA Ebola",
      "vaccine trial — 224 volunteers.",
    ],
    outlet: "LIVE EBOLA MAP",
  },
  {
    region: "MIDDLE EAST",
    status: "CONFIRMED",
    headline: ["MSF: Israeli strike", "kills two Gaza staff"],
    dek: [
      "Hit outside a Gaza City clinic",
      "late Friday — the aid group's",
      "17th staffer killed in Gaza.",
    ],
    outlet: "REUTERS / BBC",
  },
  {
    region: "EUROPE",
    status: "CLAIM",
    headline: ["Russia claims 1,246", "drones downed overnight"],
    dek: [
      "A record Defence Ministry figure",
      "that could not be independently",
      "verified. Printed as a claim.",
    ],
    outlet: "REUTERS · MOSCOW",
  },
];

// By-the-numbers band: big figure + two-line label.
const NUMBERS = [
  ["$5.9B", "United Fidelity Bank failure,", "biggest in two years"],
  ["12,120", "Ebola cases in DR Congo;", "5,947 dead (SitRep N°195)"],
  ["1,246", "drones Russia CLAIMS were", "downed overnight — unverified"],
  ["44,500", "marchers across France,", "turnout down sharply"],
  ["€556B", "Germany's record 2027", "budget, passed 317 votes"],
  ["62.0%", "vote Yes in Taiwan's", "nuclear-power referendum"],
];

// The day in UTC, from the timeline in SOURCES.md.
const TIMELINE = [
  ["01:27", "Ebola map update", "DRC SitRep N°195"],
  ["06:55", "WHO Ebola guidance", "published"],
  ["09:38", "Peru–Ecuador floods", "SCMP briefing"],
  ["13:30", "Macy's parade steps off", "08:30 in New York"],
  ["14:00", "Taiwan count complete", "all 22 races called"],
  ["17:00", "France marches wire", "Reuters timestamp"],
  ["17:35", "Chess Game 4 drawn", "after 3 h 35 min"],
];

// ------------------------------------------------------------- world map
// A hand-drawn dot-matrix world: 62 columns (longitude -180..180) by 24
// rows (latitude 78..-62), '#' is land. Stylised, not surveyed — the pins
// below carry the geography, placed by true longitude/latitude.
const MAP_ROWS = [
  "....#####..........######....####......#####..................",
  "..#######..##########..######..####..#########################",
  ".######..#############..###..##..#############################",
  ".......##########..#####......###############################",
  "........############..........##########################################",
  ".........##########...........#########################################",
  ".........##########..........####..###############################",
  ".........#########...........##################..#################",
  "..........#####..............#####################...#############",
  "..........####..##...........##################......###########..",
  "...........##......##........###########.##..........#########.....",
  "............##....#####......########..####............##########..",
  ".................#####.......#############.............################",
  ".................######......##################........################",
  "..................######.....##################..........##############",
  "..................######.....#################..#........#############.",
  "...................#####.....################..#.........############..",
  "...................#####......##############.............###########...",
  "....................####.......############..............##########....",
  "....................###..................................########.....",
  "....................##...................................#######......",
  "....................##....................................#####.......",
  "....................#.....................................###.........",
  "....................#.....................................#...........",
];

// Pins: [number, place, longitude, latitude, label dx, label dy]. The
// number badge is offset where true positions collide (Madrid/Paris).
const PINS = [
  [1, "New York", -74.0, 40.7, 0, 0],
  [2, "Mexico City", -99.1, 19.4, 0, 0],
  [3, "Brasília", -47.9, -15.8, 0, 0],
  [4, "Madrid", -3.7, 40.4, -11, 11],
  [5, "Paris", 2.35, 48.9, 11, -11],
  [6, "Moscow", 37.6, 55.8, 0, 0],
  [7, "Gaza City", 34.3, 31.5, 0, 0],
  [8, "Sanaa", 44.2, 15.4, 0, 0],
  [9, "Kinshasa", 15.3, -4.3, 0, 0],
  [10, "Kampala", 32.6, 0.35, 0, 0],
  [11, "Asadabad", 71.15, 34.87, 0, 0],
  [12, "Taipei", 121.6, 25.0, 0, 0],
  [13, "Melbourne", 145.0, -37.8, 0, 0],
];

// ------------------------------------------------------- picture panels
// Sixteen drawn scenes. Each icon is a few strokes inside a 118x40 stage.
const PANELS = [
  ["balloon", "Macy's parade · NYC"],
  ["bank", "Bank seized · US"],
  ["chart", "Stocks' best week"],
  ["ballot", "Spain votes Sunday"],
  ["march", "France marches"],
  ["boat", "Canaries boat deaths"],
  ["drone", "Drones over Ukraine"],
  ["chess", "Chess final · Geneva"],
  ["missile", "Missile at Riyadh"],
  ["cross", "Gaza clinic strike"],
  ["virus", "Ebola · DR Congo"],
  ["vial", "Vaccine trial · Uganda"],
  ["flood", "El Niño floods · Peru"],
  ["vote", "Taiwan counts votes"],
  ["coin", "Token halves · crypto"],
  ["plane", "Norse Atlantic files"],
];

// Simple stroke icons, drawn around centre (cx, cy) on a 40px-tall stage.
function icon(name, cx, cy) {
  const s = `stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  const f = `fill="${ACCENT}"`;
  switch (name) {
    case "balloon":
      return `<g ${s}><ellipse cx="${cx}" cy="${cy - 6}" rx="10" ry="12" fill="${ACCENT}"/><path d="M${cx - 6} ${cy + 3} L${cx - 3} ${cy + 11} M${cx + 6} ${cy + 3} L${cx + 3} ${cy + 11}"/><rect x="${cx - 4}" y="${cy + 11}" width="8" height="6"/></g>`;
    case "bank":
      return `<g ${s}><path d="M${cx - 14} ${cy - 6} L${cx} ${cy - 15} L${cx + 14} ${cy - 6} Z" fill="${ACCENT}"/><path d="M${cx - 10} ${cy - 2} V${cy + 9} M${cx} ${cy - 2} V${cy + 9} M${cx + 10} ${cy - 2} V${cy + 9}"/><path d="M${cx - 15} ${cy + 13} H${cx + 15}"/></g>`;
    case "chart":
      return `<g ${s}><path d="M${cx - 14} ${cy - 14} V${cy + 13} H${cx + 15}"/><polyline points="${cx - 11},${cy + 8} ${cx - 4},${cy + 2} ${cx + 2},${cy + 5} ${cx + 11},${cy - 8}" stroke="${ACCENT}" stroke-width="2.2"/><path d="M${cx + 5} ${cy - 9} H${cx + 12} V${cy - 2}" stroke="${ACCENT}" stroke-width="2.2"/></g>`;
    case "ballot":
      return `<g ${s}><rect x="${cx - 13}" y="${cy - 1}" width="26" height="13" rx="2"/><path d="M${cx - 6} ${cy - 1} H${cx + 6}"/><path d="M${cx - 5} ${cy - 14} H${cx + 7} V${cy - 1} H${cx - 5} Z" fill="${ACCENT}"/></g>`;
    case "march":
      return `<g ${s}><rect x="${cx - 15}" y="${cy - 14}" width="30" height="9" fill="${ACCENT}"/><path d="M${cx - 10} ${cy - 5} V${cy + 13} M${cx + 10} ${cy - 5} V${cy + 13}"/><circle cx="${cx - 6}" cy="${cy + 6}" r="3"/><circle cx="${cx + 2}" cy="${cy + 8}" r="3"/><circle cx="${cx + 9}" cy="${cy + 5}" r="3"/></g>`;
    case "boat":
      return `<g ${s}><path d="M${cx - 14} ${cy + 2} H${cx + 14} L${cx + 9} ${cy + 10} H${cx - 9} Z" fill="${ACCENT}"/><path d="M${cx} ${cy + 1} V${cy - 13} M${cx} ${cy - 13} L${cx + 9} ${cy - 4} H${cx}"/><path d="M${cx - 15} ${cy + 14} q4 -3 8 0 q4 3 8 0 q4 -3 8 0 q4 3 7 0"/></g>`;
    case "drone":
      return `<g ${s}><circle cx="${cx - 11}" cy="${cy - 10}" r="4"/><circle cx="${cx + 11}" cy="${cy - 10}" r="4"/><circle cx="${cx - 11}" cy="${cy + 10}" r="4"/><circle cx="${cx + 11}" cy="${cy + 10}" r="4"/><path d="M${cx - 8} ${cy - 7} L${cx + 8} ${cy + 7} M${cx + 8} ${cy - 7} L${cx - 8} ${cy + 7}"/><rect x="${cx - 4}" y="${cy - 3}" width="8" height="6" fill="${ACCENT}"/></g>`;
    case "chess":
      return `<g ${s}><path d="M${cx - 4} ${cy + 13} V${cy + 2} L${cx - 9} ${cy - 4} L${cx - 6} ${cy - 13} L${cx - 1} ${cy - 9} L${cx + 4} ${cy - 12} L${cx + 6} ${cy - 3} L${cx + 3} ${cy + 2} V${cy + 13} Z" fill="${ACCENT}"/><path d="M${cx - 8} ${cy + 13} H${cx + 8}"/></g>`;
    case "missile":
      return `<g ${s}><path d="M${cx - 12} ${cy + 10} L${cx + 6} ${cy - 8} L${cx + 12} ${cy - 12} L${cx + 10} ${cy - 4} L${cx - 6} ${cy + 12} L${cx - 9} ${cy + 6} Z" fill="${ACCENT}"/><path d="M${cx + 12} ${cy + 2} v6 M${cx + 9} ${cy + 5} h6 M${cx + 14} ${cy - 1} l4 4" stroke="${ACCENT}" stroke-width="2"/></g>`;
    case "cross":
      return `<g ${s}><circle cx="${cx}" cy="${cy}" r="14"/><path d="M${cx} ${cy - 8} V${cy + 8} M${cx - 8} ${cy} H${cx + 8}" stroke="${ACCENT}" stroke-width="4"/></g>`;
    case "virus":
      return `<g ${s}><circle cx="${cx}" cy="${cy}" r="8" fill="${ACCENT}"/><path d="M${cx} ${cy - 14} V${cy - 9} M${cx} ${cy + 9} V${cy + 14} M${cx - 14} ${cy} H${cx - 9} M${cx + 9} ${cy} H${cx + 14} M${cx - 10} ${cy - 10} L${cx - 7} ${cy - 7} M${cx + 10} ${cy - 10} L${cx + 7} ${cy - 7} M${cx - 10} ${cy + 10} L${cx - 7} ${cy + 7} M${cx + 10} ${cy + 10} L${cx + 7} ${cy + 7}"/><circle cx="${cx}" cy="${cy - 14}" r="2" fill="${INK}"/><circle cx="${cx}" cy="${cy + 14}" r="2" fill="${INK}"/><circle cx="${cx - 14}" cy="${cy}" r="2" fill="${INK}"/><circle cx="${cx + 14}" cy="${cy}" r="2" fill="${INK}"/></g>`;
    case "vial":
      return `<g ${s}><rect x="${cx - 3}" y="${cy - 4}" width="12" height="17" rx="2"/><path d="M${cx + 3} ${cy - 4} V${cy - 9} M${cx - 1} ${cy - 9} H${cx + 7}"/><path d="M${cx - 12} ${cy + 13} L${cx - 4} ${cy + 5} M${cx - 12} ${cy + 8} V${cy + 13} H${cx - 7}"/><path d="M${cx + 1} ${cy + 3} H${cx + 7}" stroke="${ACCENT}" stroke-width="2.4"/></g>`;
    case "flood":
      return `<g ${s}><path d="M${cx - 12} ${cy + 4} V${cy - 6} L${cx} ${cy - 13} L${cx + 12} ${cy - 6} V${cy + 4}"/><path d="M${cx - 16} ${cy + 8} q4 -3 8 0 q4 3 8 0 q4 -3 8 0 q4 3 8 0" stroke="${ACCENT}" stroke-width="2"/><path d="M${cx - 16} ${cy + 13} q4 -3 8 0 q4 3 8 0 q4 -3 8 0 q4 3 8 0" stroke="${ACCENT}" stroke-width="2"/></g>`;
    case "vote":
      return `<g ${s}><rect x="${cx - 12}" y="${cy - 12}" width="24" height="24" rx="3"/><path d="M${cx - 7} ${cy} L${cx - 2} ${cy + 6} L${cx + 8} ${cy - 7}" stroke="${ACCENT}" stroke-width="3"/></g>`;
    case "coin":
      return `<g ${s}><circle cx="${cx - 2}" cy="${cy}" r="12"/><path d="M${cx - 2} ${cy - 7} V${cy + 7} M${cx - 6} ${cy - 3} H${cx + 2} M${cx - 6} ${cy + 3} H${cx + 2}"/><path d="M${cx + 9} ${cy - 6} V${cy + 8} M${cx + 5} ${cy + 4} L${cx + 9} ${cy + 9} L${cx + 13} ${cy + 4}" stroke="${ACCENT}" stroke-width="2.2"/></g>`;
    case "plane":
      return `<g ${s}><path d="M${cx - 16} ${cy + 6} L${cx + 14} ${cy - 8} L${cx + 6} ${cy + 2} L${cx + 10} ${cy + 10} L${cx + 4} ${cy + 11} L${cx} ${cy + 4} L${cx - 8} ${cy + 12} L${cx - 11} ${cy + 11} L${cx - 8} ${cy + 3} Z" fill="${ACCENT}"/><path d="M${cx - 14} ${cy - 12} L${cx + 14} ${cy + 12}" stroke="${ACCENT}" stroke-width="2.4"/></g>`;
    default:
      return "";
  }
}

// ------------------------------------------------------------ the index
// All 57 stories, grouped for the three index columns. Headlines are
// condensed from SOURCES.md; the tag is the outlet (see the tag legend
// printed under the index header). Claims say so in the headline.
const INDEX_COLS = [
  {
    groups: [
      {
        region: "NORTH AMERICA",
        stories: [
          ["Macy's 100th parade marches, two days late", "AP"],
          ["United Fidelity Bank seized, $5.9B failure", "RTR"],
          ["Stocks jump; Wall Street's best week in a yr", "AP"],
          ["Black Friday: AI, higher costs steer carts", "AP"],
          ["Thanksgiving storm cleanup; power restored", "AP"],
          ["Supreme Court to rule on assault-gun bans", "AP"],
          ["Prosecutors seek 25 yrs for suicide-kit man", "AP"],
          ["Canada court upholds Quebec symbols ban", "RTR"],
        ],
      },
      {
        region: "LATIN AMERICA",
        stories: [
          ["Zapatistas start 'Tour for Life' to capital", "AP"],
          ["Argentina loses Falklands drilling bid", "AP"],
          ["Brazil pushes back on Macron meat remarks", "BBC"],
          ["Peru, Ecuador hit by El Niño floods", "SCMP"],
          ["Costa Rica holds UN rapporteur 2 nights", "WHN"],
          ["US Embassy bars staff from Guatemala siege", "RT"],
          ["Brazil police defend reports on top judges", "RT"],
          ["Brazil court extends Bolsonaro film probe", "RT"],
          ["Mexico hails security wins; trafficker held", "LM"],
        ],
      },
    ],
  },
  {
    groups: [
      {
        region: "EUROPE",
        stories: [
          ["Spain votes Sunday; right leads last polls", "RTR"],
          ["France marches: 44,500, turnout down sharply", "RTR"],
          ["Albania clashes; students want Rama out", "RTR"],
          ["Greece: 1,100 reach Crete in 2 days; 2 dead", "AP"],
          ["Canary Islands: 14 dead on migrant boat", "RTR"],
          ["EU delays hybrid rating update to 2030", "RTR"],
          ["Germany passes record €556B 2027 budget", "RND"],
          ["Russia claims 1,246 drones downed in a night", "RTR"],
          ["Russian drones kill 10 across Ukraine", "AP"],
          ["Gukesh–Sindarov Game 4 drawn; match 2–2", "CB"],
        ],
      },
      {
        region: "AFRICA",
        stories: [
          ["Ebola tops 12,120 cases; 5,947 dead", "LEM"],
          ["Uganda starts first mRNA Ebola jab trial", "AW"],
          ["Niger: IS attack kills 13 National Guard", "PLG"],
          ["Guinea-Bissau junta delays vote to 2028", "PLG"],
          ["Burundi bars opposition leader Rwasa", "PLG"],
          ["South Sudan lifts emergency in 4 states", "PLG"],
          ["Angola signs $1.45B fertilizer plant deal", "PLG"],
        ],
      },
    ],
  },
  {
    groups: [
      {
        region: "MIDDLE EAST",
        stories: [
          ["US disables another blockade-runner ship", "AP"],
          ["Saudi intercepts Houthi missile at Riyadh", "AFP"],
          ["Houthis: Saudi strikes on Sanaa wound 15", "AFP"],
          ["MSF: Israeli strike kills 2 Gaza staff", "RTR"],
          ["Israel kills 4 in Gaza; al-Hayya son lives", "AJ"],
          ["Eight nations urge PA vote by early 2027", "RTR"],
          ["Lebanon PM: plan to keep UN peacekeepers", "AP"],
          ["Iran urges Iraq to reject US interference", "RTR"],
        ],
      },
      {
        region: "ASIA-PACIFIC",
        stories: [
          ["Taiwan: KMT 11, DPP 10; nuclear vote passes", "AP"],
          ["China: 33 warplanes, 8 warships near Taiwan", "AP"],
          ["Victoria: Liberals end 12 yrs of Labor rule", "ABC"],
          ["Afghan school blast kills 7, wounds 90+", "AP"],
          ["Pakistan PM speaks to astronaut in orbit", "AP"],
          ["Pakistan, Turkey pledge backing for Saudi", "AP"],
          ["India police water-cannon Meta protest", "RTR"],
          ["India inflation may quicken — weather, supply", "RTR"],
        ],
      },
    ],
  },
];

// The Global group runs as a full-width band under the columns.
const GLOBAL_STORIES = [
  ["World Liberty token falls ~50% overnight", "RTR"],
  ["UN: hunger to worsen in 16 hotspots", "FAO"],
  ["Norse Atlantic files for bankruptcy", "RND"],
  ["Linux fixes critical NFS root exploit", "TIE"],
  ["Hex.pm RCE hits six registry servers", "TIE"],
  ["EPA: no contamination rise, Iowa blast", "AP"],
  ["Nvidia reinstates Huang as CEO", "BLB"],
];

const TAG_LEGEND =
  "OUTLET TAGS — RTR Reuters · AJ Al Jazeera · LM Le Monde · PLG Daily Plug · LEM Live Ebola Map · AW Africa Wire · RT Rio Times · CB ChessBase · BLB Bloomberg · WHN WH News · RND roundup · FAO FAO/WFP";

// ------------------------------------------------------------- sections
function masthead() {
  const cx = 512;
  return [
    hline(16, 1008, 10, 1),
    hline(16, 1008, 14, 3),
    txt(cx, 52, "THE GLOBAL EDITION", {
      size: 44,
      weight: 700,
      family: "serif",
      anchor: "middle",
      ls: 2,
    }),
    txt(cx, 71, "THE WHOLE WORLD IN ONE IMAGE · 57 STORIES · 7 REGIONS · ONE DAY", {
      size: 11.5,
      weight: 600,
      anchor: "middle",
      ls: 1.5,
    }),
    txt(16, 89, "make.fun — NEWS-IMAGE-20261129", { size: 10.5, weight: 700 }),
    txt(cx, 90, `${DAY_NAME} ${DATE_LINE}`, {
      size: 15,
      weight: 700,
      anchor: "middle",
      ls: 1,
    }),
    txt(1008, 89, "LATE EDITION", { size: 10.5, weight: 700, anchor: "end" }),
    hline(16, 1008, 97, 3),
    hline(16, 1008, 101, 1),
  ].join("\n");
}

// A lead card: chips row (region + status, outlet at right or, for the
// narrow row cards where the chips crowd it, at the bottom right), two
// headline lines, then dek lines.
function leadCard(x, y, w, h, lead, headSize, dekSize, headYs, dekYs, outletAt = "top") {
  const parts = [box(x, y, w, h)];
  const regionColor = REGION_COLORS[lead.region];
  parts.push(chip(x + 12, y + 9, lead.region, regionColor));
  const statusX = x + 12 + (8 + lead.region.length * 6.4) + 5;
  parts.push(chip(statusX, y + 9, lead.status, STATUS_COLORS[lead.status]));
  if (outletAt === "top") {
    parts.push(
      txt(x + w - 12, y + 19, lead.outlet, {
        size: 9.5,
        weight: 700,
        fill: FAINT,
        anchor: "end",
      }),
    );
  } else {
    parts.push(
      txt(x + w - 12, y + h - 8, lead.outlet, {
        size: 9.5,
        weight: 700,
        fill: FAINT,
        anchor: "end",
      }),
    );
  }
  lead.headline.forEach((line, i) => {
    parts.push(
      txt(x + 12, y + headYs[i], line, { size: headSize, weight: 700 }),
    );
  });
  lead.dek.forEach((line, i) => {
    parts.push(txt(x + 12, y + dekYs[i], line, { size: dekSize, fill: "#2c3247" }));
  });
  return parts.join("\n");
}

function worldMap() {
  const ox = 514;
  const oy = 132;
  const w = 482;
  const h = 126;
  const parts = [box(502, 108, 506, 198, "#fdfaf1")];
  parts.push(
    txt(514, 124, "WHERE THE DAY HAPPENED", { size: 12, weight: 700 }),
  );
  parts.push(
    txt(996, 124, "13 PINS", { size: 10, weight: 700, fill: FAINT, anchor: "end" }),
  );
  const rows = MAP_ROWS.map((r) => (r + ".".repeat(62)).slice(0, 62));
  const dots = [];
  rows.forEach((row, r) => {
    for (let c = 0; c < 62; c++) {
      if (row[c] === "#") {
        const cxp = ox + (c / 61) * w;
        const cyp = oy + (r / 23) * h;
        dots.push(
          `<circle cx="${cxp.toFixed(1)}" cy="${cyp.toFixed(1)}" r="2.0" fill="#8a93a8"/>`,
        );
      }
    }
  });
  parts.push(dots.join(""));
  for (const [num, , lon, lat, dx, dy] of PINS) {
    const px = ox + ((lon + 180) / 360) * w;
    const py = oy + ((78 - lat) / 140) * h;
    parts.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.6" fill="${ACCENT}"/>`);
    if (dx !== 0 || dy !== 0) {
      parts.push(
        `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${(px + dx).toFixed(1)}" y2="${(py + dy).toFixed(1)}" stroke="${ACCENT}" stroke-width="0.8"/>`,
      );
    }
    parts.push(
      `<circle cx="${(px + dx).toFixed(1)}" cy="${(py + dy).toFixed(1)}" r="7.5" fill="${ACCENT}" stroke="#ffffff" stroke-width="1.2"/>`,
    );
    parts.push(
      txt(px + dx, py + dy + 2.8, String(num), {
        size: 8,
        weight: 700,
        fill: "#ffffff",
        anchor: "middle",
      }),
    );
  }
  parts.push(
    txt(514, 282, "1 New York · 2 Mexico City · 3 Brasília · 4 Madrid · 5 Paris · 6 Moscow · 7 Gaza City", {
      size: 10.5,
    }),
  );
  parts.push(
    txt(514, 296, "8 Sanaa · 9 Kinshasa · 10 Kampala · 11 Asadabad · 12 Taipei · 13 Melbourne", {
      size: 10.5,
    }),
  );
  return parts.join("\n");
}

function panels() {
  const parts = [];
  parts.push(txt(16, 442, "THE DAY IN PICTURES", { size: 12.5, weight: 700 }));
  parts.push(
    txt(1008, 442, "SIXTEEN SCENES, DRAWN", {
      size: 9.5,
      weight: 700,
      fill: FAINT,
      anchor: "end",
    }),
  );
  PANELS.forEach(([name, caption], i) => {
    const col = i % 8;
    const row = Math.floor(i / 8);
    const x = 16 + col * 124.57;
    const y = row === 0 ? 450 : 511;
    parts.push(box(x, y, 118, 44, "#fdfaf1"));
    parts.push(icon(name, x + 59, y + 22));
    parts.push(
      txt(x + 59, y + 55, caption, { size: 9, anchor: "middle", fill: "#2c3247" }),
    );
  });
  return parts.join("\n");
}

function numbersBand() {
  const parts = [box(16, 574, 992, 52, INK, INK)];
  NUMBERS.forEach(([big, l1, l2], i) => {
    const x = 16 + i * 165.33;
    if (i > 0) {
      parts.push(
        `<line x1="${x}" y1="582" x2="${x}" y2="618" stroke="#3a4560" stroke-width="1"/>`,
      );
    }
    parts.push(txt(x + 12, 597, big, { size: 18, weight: 700, fill: "#ffffff" }));
    parts.push(txt(x + 12, 610, l1, { size: 8.8, fill: "#d8d4c4" }));
    parts.push(txt(x + 12, 622, l2, { size: 8.8, fill: "#d8d4c4" }));
  });
  return parts.join("\n");
}

function timeline() {
  const parts = [];
  parts.push(txt(16, 642, "THE DAY IN UTC — ALL TIMES GMT", { size: 11.5, weight: 700 }));
  parts.push(hline(40, 984, 654, 1.5, FAINT));
  TIMELINE.forEach(([time, name], i) => {
    const cx = 16 + i * 141.7 + 70;
    parts.push(
      `<line x1="${cx}" y1="650" x2="${cx}" y2="658" stroke="${FAINT}" stroke-width="1.5"/>`,
    );
    parts.push(txt(cx, 668, time, { size: 10.5, weight: 700, anchor: "middle" }));
    parts.push(txt(cx, 679, name, { size: 8.8, anchor: "middle", fill: "#2c3247" }));
  });
  return parts.join("\n");
}

function indexSection() {
  const parts = [];
  parts.push(
    txt(16, 693, "THE FULL DAY — ALL 57 STORIES, BY REGION", { size: 12.5, weight: 700 }),
  );
  parts.push(txt(16, 705, TAG_LEGEND, { size: 8.3, fill: FAINT }));
  const colX = [16, 352, 688];
  INDEX_COLS.forEach((col, ci) => {
    let y = 719;
    for (const group of col.groups) {
      const color = REGION_COLORS[group.region];
      parts.push(`<rect x="${colX[ci]}" y="${y - 8}" width="7" height="7" fill="${color}"/>`);
      parts.push(
        txt(colX[ci] + 11, y, `${group.region} — ${group.stories.length}`, {
          size: 10,
          weight: 700,
          fill: color,
        }),
      );
      y += 10.8;
      for (const [headline, tag] of group.stories) {
        parts.push(
          `<text x="${colX[ci]}" y="${y}" font-family="'DejaVu Sans', Arial, Helvetica, sans-serif" font-size="9.6" fill="${INK}">${esc(headline)} <tspan font-weight="700" fill="${FAINT}">${esc(tag)}</tspan></text>`,
        );
        y += 10.8;
      }
    }
  });
  return parts.join("\n");
}

function globalBand() {
  const parts = [box(16, 921, 992, 52, "#fdfaf1")];
  parts.push(
    txt(28, 937, "GLOBAL — EVERYWHERE ELSE", {
      size: 10.5,
      weight: 700,
      fill: REGION_COLORS.GLOBAL,
    }),
  );
  parts.push(
    txt(996, 937, "Poster drawn as SVG in code, rendered to PNG · sources in SOURCES.md", {
      size: 8.5,
      fill: FAINT,
      anchor: "end",
    }),
  );
  GLOBAL_STORIES.forEach(([headline, tag], i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 28 + col * 245;
    const y = row === 0 ? 953 : 966;
    parts.push(
      `<text x="${x}" y="${y}" font-family="'DejaVu Sans', Arial, Helvetica, sans-serif" font-size="9.4" fill="${INK}">${esc(headline)} <tspan font-weight="700" fill="${FAINT}">${esc(tag)}</tspan></text>`,
    );
  });
  return parts.join("\n");
}

function weatherStrip() {
  // One text element with a bold label tspan and a regular items tspan,
  // so the items start exactly where the label ends (an earlier version
  // positioned the items by a guessed offset and ran off the right edge).
  const items = WEATHER.map(
    ([city, temp, cond]) => `${city} ${temp}° ${cond}`,
  ).join(" · ");
  return `<text x="16" y="989" font-family="'DejaVu Sans', Arial, Helvetica, sans-serif" font-size="9.5" fill="${INK}"><tspan font-weight="700">WEATHER (OPEN-METEO, MAX °C): </tspan>${esc(items)}</text>`;
}

function leftOut() {
  const parts = [box(16, 995, 992, 24, CARD)];
  parts.push(
    txt(24, 1006, "LEFT OUT & WHY — Spain's election result and Chess Game 5 were still to come as this edition closed. Held at the date line: Kenya cult verdict,", {
      size: 8.8,
    }),
  );
  parts.push(
    txt(24, 1016, "Cloud One breach, Venezuela repeal (all 27 Nov); Depardieu trial order and Trump 'fake GDP' (26 Nov — already in the 27 Nov edition).", {
      size: 8.8,
    }),
  );
  return parts.join("\n");
}

// ------------------------------------------------------------- assembly
function buildSvg() {
  const parts = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">`,
  );
  parts.push(`<rect x="0" y="0" width="1024" height="1024" fill="${PAPER}"/>`);
  parts.push(masthead());
  parts.push(
    leadCard(16, 108, 470, 95, LEAD_MAIN[0], 18, 10.5, [39, 59], [74, 87]),
  );
  parts.push(
    leadCard(16, 208, 470, 95, LEAD_MAIN[1], 18, 10.5, [39, 59], [74, 87]),
  );
  parts.push(worldMap());
  LEAD_ROW.forEach((lead, i) => {
    parts.push(
      leadCard(16 + i * 251, 314, 239, 112, lead, 15, 10, [37, 55], [70, 82, 94], "bottom"),
    );
  });
  parts.push(panels());
  parts.push(numbersBand());
  parts.push(timeline());
  parts.push(indexSection());
  parts.push(globalBand());
  parts.push(weatherStrip());
  parts.push(leftOut());
  parts.push("</svg>");
  return parts.join("\n");
}

function main() {
  const svg = buildSvg();
  const svgPath = join(HERE, "poster.svg");
  const pngPath = join(HERE, "entry.png");
  writeFileSync(svgPath, svg, "utf8");
  execFileSync(
    CHROMIUM,
    [
      "--no-sandbox",
      "--headless",
      "--disable-gpu",
      "--hide-scrollbars",
      `--screenshot=${pngPath}`,
      "--window-size=1024,1024",
      `file://${svgPath}`,
    ],
    { stdio: "inherit" },
  );
  const bytes = readFileSync(pngPath);
  const sha = createHash("sha256").update(bytes).digest("hex");
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  console.log(
    `entry.png: ${statSync(pngPath).size} bytes, ${width}x${height}, sha256 ${sha}`,
  );
}

main();
