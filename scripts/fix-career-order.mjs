import fs from "fs";

const API_KEY = process.env.API_FOOTBALL_KEY;

if (!API_KEY) {
  console.error("❌ API_FOOTBALL_KEY bulunamadı.");
  process.exit(1);
}

const FILE = "data/players.ts";

const text = fs.readFileSync(FILE, "utf8");

const start = text.indexOf("[");
const end = text.lastIndexOf("]");

if (start === -1 || end === -1) {
  console.error("❌ players.ts içindeki oyuncu listesi bulunamadı.");
  process.exit(1);
}

const players = JSON.parse(text.slice(start, end + 1));

console.log(`👥 Oyuncu sayısı: ${players.length}`);
console.log("🔎 Kariyer geçmişleri kontrol ediliyor...\n");

const headers = {
  "x-apisports-key": API_KEY,
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function normalizeName(name) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function isNationalTeam(name = "") {
  const n = name.toLowerCase();

  const keywords = [
    "national",
    "u21",
    "u20",
    "u19",
    "u18",
    "u17",
    "world xi",
    "all stars",
  ];

  return keywords.some((x) => n.includes(x));
}

function isWomenTeam(name = "") {
  const n = name.toLowerCase();

  return (
    n.includes("women") ||
    n.includes("ladies") ||
    n.includes("feminino") ||
    n.includes("femenino")
  );
}

function isInvalidTeam(name = "") {
  const n = name.toLowerCase();

  return (
    isNationalTeam(name) ||
    isWomenTeam(name) ||
    n.includes("retired soccer") ||
    n.includes("free agent soccer")
  );
}

function cleanClubList(clubs) {
  const result = [];

  for (const club of clubs || []) {
    if (!club?.name) continue;
    if (isInvalidTeam(club.name)) continue;

    result.push({
      ...club,
      id: Number(club.id),
      joined: club.joined || null,
      departed: club.departed || null,
    });
  }

  return result;
}

function dateValue(value) {
  if (!value) return Number.MAX_SAFE_INTEGER;

  const date = String(value).trim();

  const match = date.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);

  if (match) {
    return Number(
      `${match[1]}${String(match[2]).padStart(2, "0")}${String(match[3]).padStart(2, "0")}`
    );
  }

  const year = date.match(/\b(19|20)\d{2}\b/);

  if (year) {
    return Number(year[0]) * 10000;
  }

  return Number.MAX_SAFE_INTEGER;
}

async function findApiFootballPlayer(name) {
  const url =
    "https://v3.football.api-sports.io/players" +
    `?search=${encodeURIComponent(name)}`;

  const response = await fetch(url, {
    headers,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const json = await response.json();

  const list = json.response || [];

  if (!list.length) return null;

  const wanted = normalizeName(name);

  const exact = list.find(
    (item) => normalizeName(item.player?.name || "") === wanted
  );

  return exact?.player || list[0]?.player || null;
}

async function getTransfers(playerId) {
  const url =
    "https://v3.football.api-sports.io/transfers" +
    `?player=${playerId}`;

  const response = await fetch(url, {
    headers,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const json = await response.json();

  return json.response || [];
}

function extractTransferClubs(transfers) {
  const clubs = [];

  for (const item of transfers) {
    const date = item.date || null;

    const from = item.teams?.out;
    const to = item.teams?.in;

    if (from?.id && from?.name && !isInvalidTeam(from.name)) {
      clubs.push({
        id: Number(from.id),
        name: from.name,
        logo: null,
        joined: null,
        departed: date,
      });
    }

    if (to?.id && to?.name && !isInvalidTeam(to.name)) {
      clubs.push({
        id: Number(to.id),
        name: to.name,
        logo: null,
        joined: date,
        departed: null,
      });
    }
  }

  return clubs;
}

function mergeClubs(existing, transferClubs) {
  const map = new Map();

  for (const club of existing) {
    const key = `${club.id}:${normalizeName(club.name)}`;

    map.set(key, {
      ...club,
    });
  }

  for (const club of transferClubs) {
    const key = `${club.id}:${normalizeName(club.name)}`;

    const old = map.get(key);

    if (!old) {
      map.set(key, {
        ...club,
      });
      continue;
    }

    map.set(key, {
      ...old,
      joined: old.joined || club.joined || null,
      departed: old.departed || club.departed || null,
      logo: old.logo || club.logo || null,
    });
  }

  return Array.from(map.values());
}

function sortCareer(clubs) {
  return [...clubs].sort((a, b) => {
    const aDate = dateValue(a.joined || a.departed);
    const bDate = dateValue(b.joined || b.departed);

    if (aDate !== bDate) {
      return aDate - bDate;
    }

    return normalizeName(a.name).localeCompare(normalizeName(b.name));
  });
}

let fixed = 0;
let apiFound = 0;
let apiFailed = 0;

for (let i = 0; i < players.length; i++) {
  const player = players[i];

  process.stdout.write(
    `[${i + 1}/${players.length}] ${player.name} ... `
  );

  try {
    const apiPlayer = await findApiFootballPlayer(player.name);

    if (!apiPlayer) {
      apiFailed++;
      player.clubs = sortCareer(cleanClubList(player.clubs));
      console.log("⚠️ API oyuncuyu bulamadı, mevcut veri sıralandı.");
      await sleep(250);
      continue;
    }

    apiFound++;

    const transfers = await getTransfers(apiPlayer.id);

    const transferClubs = extractTransferClubs(transfers);

    const existing = cleanClubList(player.clubs);

    const merged = mergeClubs(existing, transferClubs);

    player.clubs = sortCareer(merged);

    fixed++;

    console.log(
      `✅ ${player.clubs.map((club) => club.name).join(" → ")}`
    );

    await sleep(300);
  } catch (error) {
    apiFailed++;

    player.clubs = sortCareer(cleanClubList(player.clubs));

    console.log(`⚠️ Hata: ${error.message}`);
    await sleep(500);
  }
}

const output =
  text.slice(0, start) +
  JSON.stringify(players, null, 2) +
  text.slice(end + 1);

fs.writeFileSync(FILE, output);

console.log("\n================================");
console.log("✅ KARİYER SIRALAMASI TAMAMLANDI");
console.log("================================");
console.log(`Oyuncu: ${players.length}`);
console.log(`API bulunan: ${apiFound}`);
console.log(`İşlenen: ${fixed}`);
console.log(`Fallback: ${apiFailed}`);
console.log("\n📦 Yedek:");
console.log("data/players.before-career-fix.ts");
