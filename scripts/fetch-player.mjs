import fs from "fs";

const BASE_URL = "https://www.thesportsdb.com/api/v1/json/123";
const DELAY = 2500;

// İstersen buraya daha sonra yeni isimler ekleriz.
const PLAYER_NAMES = [
  "Lionel Messi",
  "Cristiano Ronaldo",
  "Neymar",
  "Kylian Mbappe",
  "Erling Haaland",
  "Robert Lewandowski",
  "Kevin De Bruyne",
  "Mohamed Salah",
  "Harry Kane",
  "Vinicius Junior",

  "Jude Bellingham",
  "Rodri",
  "Lamine Yamal",
  "Bukayo Saka",
  "Phil Foden",
  "Cole Palmer",
  "Martin Odegaard",
  "Bernardo Silva",
  "Bruno Fernandes",
  "Ruben Dias",

  "Luka Modric",
  "Toni Kroos",
  "Sergio Ramos",
  "Karim Benzema",
  "Antoine Griezmann",
  "Olivier Giroud",
  "N'Golo Kante",
  "Paul Pogba",
  "Thierry Henry",
  "Zinedine Zidane",

  "Ronaldinho",
  "Ronaldo Nazario",
  "Kaka",
  "Rivaldo",
  "Cafu",
  "Roberto Carlos",
  "Marcelo",
  "Casemiro",
  "Thiago Silva",
  "Vinicius Junior",

  "Andrea Pirlo",
  "Francesco Totti",
  "Gianluigi Buffon",
  "Alessandro Del Piero",
  "Giorgio Chiellini",
  "Leonardo Bonucci",
  "Marco Verratti",
  "Mario Balotelli",
  "Paulo Dybala",
  "Federico Chiesa",

  "Xavi",
  "Andres Iniesta",
  "David Villa",
  "Fernando Torres",
  "David Silva",
  "Cesc Fabregas",
  "Sergio Busquets",
  "Gerard Pique",
  "Carles Puyol",
  "Xabi Alonso",

  "Thomas Muller",
  "Manuel Neuer",
  "Mesut Ozil",
  "Miroslav Klose",
  "Bastian Schweinsteiger",
  "Mario Gotze",
  "Mats Hummels",
  "Philipp Lahm",
  "Michael Ballack",
  "Timo Werner",

  "Arjen Robben",
  "Robin van Persie",
  "Wesley Sneijder",
  "Ruud van Nistelrooy",
  "Virgil van Dijk",
  "Memphis Depay",
  "Clarence Seedorf",
  "Ruud Gullit",
  "Edgar Davids",
  "Patrick Kluivert",

  "Zlatan Ibrahimovic",
  "Sadio Mane",
  "Didier Drogba",
  "Samuel Eto'o",
  "Luis Suarez",
  "Edinson Cavani",
  "Angel Di Maria",
  "Sergio Aguero",
  "Javier Mascherano",
  "Angel Correa",

  "Arda Turan",
  "Hakan Calhanoglu",
  "Burak Yilmaz",
  "Nuri Sahin",
  "Emre Belozoglu",
  "Cengiz Under",
];

// -------------------------------------
// Yardımcılar
// -------------------------------------

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function normalizeName(name) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function isNationalTeam(name) {
  const n = normalizeName(name);

  const nationalWords = [
    "argentina",
    "brazil",
    "france",
    "germany",
    "spain",
    "italy",
    "england",
    "portugal",
    "netherlands",
    "croatia",
    "belgium",
    "uruguay",
    "colombia",
    "turkey",
    "turkiye",
    "poland",
    "sweden",
    "norway",
    "cameroon",
    "ivorycoast",
    "senegal",
    "mexico",
    "national",
    "u20",
    "u21",
    "u23",
    "u19",
    "olympic",
  ];

  return nationalWords.some((word) => n.includes(word));
}

// -------------------------------------
// API
// -------------------------------------

async function apiRequest(endpoint, retry = 0) {
  const response = await fetch(`${BASE_URL}/${endpoint}`);

  if (response.status === 429) {
    console.log("   🛑 Rate limit! 60 saniye bekleniyor...");

    await sleep(60000);

    if (retry >= 3) {
      throw new Error("Rate limit 3 kez tekrarlandı.");
    }

    return apiRequest(endpoint, retry + 1);
  }

  const data = await response.json();

  return data;
}

async function findPlayer(name) {
  const data = await apiRequest(
    `searchplayers.php?p=${encodeURIComponent(name.replaceAll(" ", "_"))}`
  );

  if (!data.player || data.player.length === 0) {
    return null;
  }

  // Aranan isme en yakın sonucu seç
  const wanted = normalizeName(name);

  const exact = data.player.find(
    (p) => normalizeName(p.strPlayer) === wanted
  );

  return exact || data.player[0];
}

async function getFormerTeams(playerId) {
  const data = await apiRequest(
    `lookupformerteams.php?id=${playerId}`
  );

  return data.formerteams || [];
}

// -------------------------------------
// Mevcut players.ts'yi oku
// -------------------------------------

function loadExistingPlayers() {
  const path = "data/players.ts";

  if (!fs.existsSync(path)) {
    return [];
  }

  const content = fs.readFileSync(path, "utf8");

  const match = content.match(
    /export const players = ([\s\S]*?) as const;/
  );

  if (!match) {
    return [];
  }

  try {
    return JSON.parse(match[1]);
  } catch {
    console.log("⚠️ Mevcut players.ts okunamadı.");
    return [];
  }
}

// -------------------------------------
// Oyuncu oluştur
// -------------------------------------

function createPlayer(player, formerTeams) {
  const clubs = [];

  // Oyuncunun şu anki kulübü
  if (
    player.idTeam &&
    player.strTeam &&
    !isNationalTeam(player.strTeam)
  ) {
    clubs.push({
      id: Number(player.idTeam),
      name: player.strTeam,
      logo: null,
      joined: null,
      departed: null,
    });
  }

  // Eski kulüpler
  for (const team of formerTeams) {
    if (!team.idFormerTeam || !team.strFormerTeam) {
      continue;
    }

    if (isNationalTeam(team.strFormerTeam)) {
      continue;
    }

    clubs.push({
      id: Number(team.idFormerTeam),
      name: team.strFormerTeam,
      logo: team.strBadge || null,
      joined: team.strJoined || null,
      departed: team.strDeparted || null,
    });
  }

  // Aynı kulübü bir kere tut
  const uniqueClubs = Array.from(
    new Map(clubs.map((club) => [club.id, club])).values()
  );

  // Tarihe göre sırala
  uniqueClubs.sort((a, b) => {
    if (!a.joined) return 1;
    if (!b.joined) return -1;

    return Number(a.joined) - Number(b.joined);
  });

  return {
    id: Number(player.idPlayer),
    name: player.strPlayer,
    photo: player.strCutout || player.strThumb || "",
    clubs: uniqueClubs,
  };
}

// -------------------------------------
// Ana işlem
// -------------------------------------

async function main() {
  console.log("🚀 TheSportsDB oyuncu taraması başlıyor...");
  console.log(`👥 Hedef oyuncu: ${PLAYER_NAMES.length}`);
  console.log("⏱️ İstekler arasında 2.5 saniye bekleniyor.");
  console.log("🛡️ Rate limit güvenli mod aktif.\n");

  // Önceden bulunan oyuncuları koru
  const players = loadExistingPlayers();

  const existingIds = new Set(
    players.map((player) => Number(player.id))
  );

  console.log(`📦 Mevcut oyuncular: ${players.length}\n`);

  let added = 0;

  for (let i = 0; i < PLAYER_NAMES.length; i++) {
    const searchName = PLAYER_NAMES[i];

    console.log(
      `[${i + 1}/${PLAYER_NAMES.length}] 🔎 ${searchName}`
    );

    try {
      // 1. Oyuncuyu bul
      const player = await findPlayer(searchName);

      if (!player) {
        console.log("   ❌ Bulunamadı\n");
        await sleep(DELAY);
        continue;
      }

      console.log(
        `   ✅ ${player.strPlayer} | ID: ${player.idPlayer}`
      );

      // Zaten varsa tekrar API harcama
      if (existingIds.has(Number(player.idPlayer))) {
        console.log("   ⏭️ Zaten mevcut, atlandı.\n");
        await sleep(DELAY);
        continue;
      }

      await sleep(DELAY);

      // 2. Kariyer
      const formerTeams = await getFormerTeams(
        player.idPlayer
      );

      console.log(
        `   🏟️ ${formerTeams.length} eski takım kaydı`
      );

      const formatted = createPlayer(
        player,
        formerTeams
      );

      // En az 2 kulüp yoksa oyuna koyma
      if (formatted.clubs.length < 2) {
        console.log(
          "   ⚠️ Yeterli kulüp geçmişi yok, atlandı.\n"
        );

        await sleep(DELAY);
        continue;
      }

      players.push(formatted);
      existingIds.add(Number(formatted.id));
      added++;

      console.log(
        `   💾 EKLENDİ → ${formatted.name} (${formatted.clubs.length} kulüp)\n`
      );

      await sleep(DELAY);
    } catch (error) {
      console.log(
        `   ❌ Hata: ${error.message}\n`
      );

      await sleep(DELAY);
    }
  }

  // -------------------------------------
  // Dosyaya kaydet
  // -------------------------------------

  const output =
    `export const players = ` +
    JSON.stringify(players, null, 2) +
    ` as const;\n`;

  fs.writeFileSync(
    "data/players.ts",
    output,
    "utf8"
  );

  console.log("================================");
  console.log("✅ TARAMA TAMAMLANDI");
  console.log(`➕ Yeni eklenen: ${added}`);
  console.log(`👥 Toplam oyuncu: ${players.length}`);
  console.log("📁 data/players.ts güncellendi");
  console.log("================================");
}

main();