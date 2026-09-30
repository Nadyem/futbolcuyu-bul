import fs from "fs";

const FILE = "data/players.ts";
const BASE_URL = "https://www.thesportsdb.com/api/v1/json/123";

const DELAY = 2500;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function normalize(text = "") {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

// --------------------------------------------------
// TAKIMIN KALIP KALMAYACAĞINI BELİRLE
// --------------------------------------------------

function shouldRemoveTeam(name = "") {
  const n = name.toLowerCase().trim();

  // Sahte / gereksiz kayıtlar
  if (n.includes("_retired soccer")) return true;
  if (n.includes("_free agent soccer")) return true;

  // Kadın takımları
  if (
    n.includes(" women") ||
    n.includes(" womens") ||
    n.includes("women's") ||
    n.includes(" femenino") ||
    n.includes(" fem ") ||
    n.endsWith(" women")
  ) {
    return true;
  }

  // Milli takımlar
  const nationalTeams = [
    "argentina",
    "brazil",
    "france",
    "germany",
    "italy",
    "spain",
    "england",
    "portugal",
    "netherlands",
    "belgium",
    "croatia",
    "turkey",
    "türkiye",
    "uruguay",
    "colombia",
    "chile",
    "mexico",
    "usa",
    "united states",
    "morocco",
    "senegal",
    "cameroon",
    "nigeria",
    "ivory coast",
    "cote d'ivoire",
    "ghana",
    "egypt",
    "algeria",
    "japan",
    "south korea",
    "korea republic",
    "australia",
    "switzerland",
    "austria",
    "denmark",
    "sweden",
    "norway",
    "poland",
    "serbia",
    "bosnia",
    "slovenia",
    "slovakia",
    "romania",
    "bulgaria",
    "greece",
    "ukraine",
    "russia",
    "scotland",
    "wales",
    "ireland",
    "northern ireland",
  ];

  const normalized = normalize(name);

  if (nationalTeams.some(team => normalized === normalize(team))) {
    return true;
  }

  // Milli takım yaş kategorileri de silinsin
  if (
    /\b(u17|u18|u19|u20|u21|u23)\b/i.test(name) &&
    nationalTeams.some(team => normalized.startsWith(normalize(team)))
  ) {
    return true;
  }

  // "Brazil U20", "France U21" gibi normalize edilmiş halleri
  for (const team of nationalTeams) {
    const t = normalize(team);

    if (
      normalized === `${t}u17` ||
      normalized === `${t}u18` ||
      normalized === `${t}u19` ||
      normalized === `${t}u20` ||
      normalized === `${t}u21` ||
      normalized === `${t}u23`
    ) {
      return true;
    }
  }

  // DİKKAT:
  // U19 / U21 / U23 kulüpleri burada silinmiyor.
  // Örneğin "Dinamo Zagreb U19" KALIR.
  // "Galatasaray U21" KALIR.

  return false;
}

// --------------------------------------------------
// API İSTEĞİ
// --------------------------------------------------

async function apiRequest(url) {
  while (true) {
    const response = await fetch(url);

    if (response.status === 429) {
      console.log("⏳ Rate limit! 60 saniye bekleniyor...");
      await sleep(60000);
      continue;
    }

    if (!response.ok) {
      console.log(`❌ HTTP ${response.status}`);
      return null;
    }

    return await response.json();
  }
}

// --------------------------------------------------
// TAKIMI ID İLE BUL
// --------------------------------------------------

async function findTeamById(id) {
  if (!id) return null;

  const url = `${BASE_URL}/lookupteam.php?id=${id}`;
  const data = await apiRequest(url);

  if (!data?.teams?.length) {
    return null;
  }

  return data.teams[0];
}

// --------------------------------------------------
// TAKIMI İSİMLE BUL
// --------------------------------------------------

async function findTeamByName(name) {
  if (!name) return null;

  const url =
    `${BASE_URL}/searchteams.php?t=${encodeURIComponent(name)}`;

  const data = await apiRequest(url);

  if (!data?.teams?.length) {
    return null;
  }

  // Önce birebir isim eşleşmesi
  const exact = data.teams.find(
    team => normalize(team.strTeam) === normalize(name)
  );

  return exact || data.teams[0];
}

// --------------------------------------------------
// ANA İŞLEM
// --------------------------------------------------

async function main() {
  console.log("================================");
  console.log("🛠️ TAKIM LOGOSU TEMİZLİĞİ");
  console.log("================================");

  const source = fs.readFileSync(FILE, "utf8");

const start = source.indexOf("export const players = ");

if (start === -1) {
  console.log("❌ players.ts içinde players bulunamadı!");
  process.exit(1);
}

const jsonStart = source.indexOf("[", start);
const jsonEnd = source.lastIndexOf("]");

if (jsonStart === -1 || jsonEnd === -1) {
  console.log("❌ Oyuncu listesi bulunamadı!");
  process.exit(1);
}

const jsonText = source.slice(jsonStart, jsonEnd + 1);

let players;

try {
  players = JSON.parse(jsonText);
} catch (error) {
  console.log("❌ players.ts JSON olarak okunamadı!");
  console.log(error.message);
  process.exit(1);
}


  console.log(`👥 Oyuncu sayısı: ${players.length}`);

  let removedTeams = 0;
  let logoSearches = 0;
  let logosFound = 0;
  let logosMissing = 0;

  const missingTeams = new Set();

  for (const player of players) {
    if (!Array.isArray(player.clubs)) {
      continue;
    }

    const cleanedClubs = [];

    for (const club of player.clubs) {
      const clubName = club.name || "";

      // ------------------------------------------
      // İSTENMEYEN TAKIM
      // ------------------------------------------

      if (shouldRemoveTeam(clubName)) {
        console.log(`🗑️ Silindi: ${player.name} → ${clubName}`);
        removedTeams++;
        continue;
      }

      // ------------------------------------------
      // LOGO ZATEN VARSA DOKUNMA
      // ------------------------------------------

      if (club.logo && club.logo.trim() !== "") {
        cleanedClubs.push(club);
        continue;
      }

      // ------------------------------------------
      // LOGO YOKSA API'DEN BUL
      // ------------------------------------------

      console.log(`🔎 Logo aranıyor: ${clubName}`);

      logoSearches++;

      let team = null;

      // Önce ID ile
      if (club.id) {
        team = await findTeamById(club.id);
      }

      // ID ile bulunamazsa isimle
      if (!team) {
        team = await findTeamByName(clubName);
      }

      if (team?.strBadge) {
        console.log(`   ✅ Bulundu: ${team.strBadge}`);

        club.logo = team.strBadge;
        logosFound++;
      } else {
        console.log(`   ❌ Logo bulunamadı: ${clubName}`);

        missingTeams.add(clubName);
        logosMissing++;
      }

      cleanedClubs.push(club);

      await sleep(DELAY);
    }

    player.clubs = cleanedClubs;
  }

  // ------------------------------------------
  // DOSYAYI YAZ
  // ------------------------------------------

  const output =
    `export const players = ${JSON.stringify(players, null, 2)};\n`;

  fs.writeFileSync(FILE, output, "utf8");

  // ------------------------------------------
  // SONUÇ
  // ------------------------------------------

  console.log("");
  console.log("================================");
  console.log("✅ TEMİZLİK TAMAMLANDI");
  console.log("================================");
  console.log(`👥 Oyuncular: ${players.length}`);
  console.log(`🗑️ Silinen takım: ${removedTeams}`);
  console.log(`🔎 Logo aranan takım: ${logoSearches}`);
  console.log(`🟢 Logo bulunan: ${logosFound}`);
  console.log(`🔴 Logo bulunamayan: ${logosMissing}`);

  if (missingTeams.size > 0) {
    console.log("");
    console.log("🔴 LOGOSU BULUNAMAYAN TAKIMLAR:");
    for (const team of missingTeams) {
      console.log(`   - ${team}`);
    }
  }

  console.log("");
  console.log("💾 data/players.ts güncellendi.");
}

main().catch(error => {
  console.error("❌ HATA:", error);
  process.exit(1);
});
