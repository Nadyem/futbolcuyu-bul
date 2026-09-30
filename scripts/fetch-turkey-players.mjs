import fs from "fs";

const BASE_URL = "https://www.thesportsdb.com/api/v1/json/123";
const DELAY = 2500;

// Türkiye'deki kulüpler.
// TheSportsDB bazen strCountry alanını düzgün vermediği için
// Türkiye geçmişini kulüp adına göre kontrol ediyoruz.
const TURKEY_CLUBS = [
  "Galatasaray",
  "Fenerbahce",
  "Fenerbahçe",
  "Besiktas",
  "Beşiktaş",
  "Trabzonspor",
  "Istanbul Basaksehir",
  "İstanbul Başakşehir",
  "Basaksehir",
  "Başakşehir",
  "Bursaspor",
  "Sivasspor",
  "Kayserispor",
  "Konyaspor",
  "Antalyaspor",
  "Alanyaspor",
  "Kasimpasa",
  "Kasımpaşa",
  "Gaziantep",
  "Gaziantep FK",
  "Goztepe",
  "Göztepe",
  "Adana Demirspor",
  "Adanaspor",
  "Rizespor",
  "Caykur Rizespor",
  "Çaykur Rizespor",
  "Genclerbirligi",
  "Gençlerbirliği",
  "Ankaragucu",
  "Ankaragücü",
  "Istanbulspor",
  "İstanbulspor",
  "Fatih Karagumruk",
  "Fatih Karagümrük",
  "Kardemir Karabukspor",
  "Karabukspor",
  "Karabükspor",
  "Eskisehirspor",
  "Eskişehirspor",
  "Samsunspor",
  "Altay",
  "Altinordu",
  "Altınordu",
  "Denizlispor",
  "Malatyaspor",
  "Yeni Malatyaspor",
  "MKE Ankaragucu",
  "MKE Ankaragücü",
  "Kocaelispor",
  "Sakaryaspor",
  "Boluspor",
  "Manisaspor",
  "Manisa",
  "Orduspor",
  "Elazigspor",
  "Elazığspor",
  "Erzurumspor",
  "BB Erzurumspor",
  "Hatayspor",
  "Kasimpasa SK",
  "Kasımpaşa SK",
  "Kayserispor",
  "Genclerbirligi SK",
  "Gençlerbirliği SK",
  "Istanbul Basaksehir FK",
  "Başakşehir FK"
];

// Türkiye'de oynamış Türk ve yabancı futbolcular
const TURKEY_PLAYERS = [
  // 🇹🇷 TÜRK FUTBOLCULAR
  "Arda Turan",
  "Hakan Calhanoglu",
  "Nuri Sahin",
  "Emre Belozoglu",
  "Burak Yilmaz",
  "Tuncay Sanli",
  "Hamit Altintop",
  "Halil Altintop",
  "Gokhan Gonul",
  "Caner Erkin",
  "Semih Senturk",
  "Nihat Kahveci",
  "Tugay Kerimoglu",
  "Okan Buruk",
  "Rustu Recber",
  "Ilhan Mansiz",
  "Alpay Ozalan",
  "Yildiray Basturk",
  "Tayfur Havutcu",
  "Volkan Demirel",
  "Merih Demiral",
  "Caglar Soyuncu",
  "Ferdi Kadioglu",
  "Orkun Kokcu",
  "Kenan Yildiz",
  "Cengiz Under",
  "Kerem Akturkoglu",
  "Yunus Akgun",
  "Irfan Can Kahveci",
  "Baris Alper Yilmaz",
  "Kaan Ayhan",
  "Ismail Yuksek",
  "Salih Ozcan",
  "Okay Yokuslu",
  "Yusuf Yazici",
  "Abdulkadir Omur",
  "Enes Unal",
  "Cenk Tosun",
  "Ozan Kabak",
  "Mert Muldur",
  "Altay Bayindir",
  "Ugurcan Cakir",
  "Sinan Bolat",
  "Emre Mor",
  "Yusuf Sari",
  "Ozan Tufan",
  "Serdar Aziz",
  "Mehmet Topal",
  "Gokhan Tore",
  "Oguzhan Ozyakup",
  "Selcuk Inan",
  "Arda Guler",
  "Burak Kaplan",
  "Volkan Sen",
  "Emre Colak",
  "Semih Kaya",
  "Hakan Balta",
  "Sabri Sarioglu",
  "Umit Davala",
  "Hasan Sas",
  "Bulent Korkmaz",
  "Hakan Sukur",
  "Metin Oktay",
  "Tanju Colak",

  // 🌍 TÜRKİYE'DE OYNAMIŞ YABANCILAR
  "Gheorghe Hagi",
  "Didier Drogba",
  "Wesley Sneijder",
  "Felipe Melo",
  "Fernando Muslera",
  "Lucas Torreira",
  "Dries Mertens",
  "Mauro Icardi",
  "Radamel Falcao",
  "Mario Jardel",
  "Nicolas Anelka",
  "Harry Kewell",
  "Milan Baros",
  "Johan Elmander",
  "Bafetimbi Gomis",
  "Garry Rodrigues",
  "Younes Belhanda",
  "Sofiane Feghouli",
  "Maicon",
  "Mariano",
  "Alex Telles",
  "Davinson Sanchez",
  "Victor Osimhen",
  "Alex de Souza",
  "Roberto Carlos",
  "Robin van Persie",
  "Dirk Kuyt",
  "Pierre van Hooijdonk",
  "Miroslav Stoch",
  "Luis Nani",
  "Simon Kjaer",
  "Kim Min-jae",
  "Enner Valencia",
  "Dusan Tadic",
  "Edin Dzeko",
  "Fred",
  "Jay-Jay Okocha",
  "Stephen Appiah",
  "Moussa Sow",
  "Andre Santos",
  "Diego Ribas",
  "Mehmet Aurelio",
  "Ricardo Quaresma",
  "Pepe",
  "Mario Gomez",
  "Anderson Talisca",
  "Vincent Aboubakar",
  "Demba Ba",
  "Ryan Babel",
  "Atiba Hutchinson",
  "Josef de Souza",
  "Domagoj Vida",
  "Guti",
  "John Carew",
  "Samuel Eto'o",
  "Lukas Podolski",
  "Franck Ribery",
  "Didier Zokora",
  "Mbaye Diagne",
  "Mario Balotelli",
  "Mame Thiam",
  "Max Kruse",
  "Diego Lugano",
  "Pierre Webo",
  "Emmanuel Emenike",
  "Bruma",
  "Tete",
  "Gedson Fernandes",
  "Rafa Silva",
  "Joao Mario",
  "Michy Batshuayi",
  "Hakim Ziyech",
  "Wilfried Zaha",
  "Ndombele",
  "Ciprian Marica",
  "Bogdan Stancu",
  "Adem Ljajic",
  "Dusko Tosic",
  "Vedat Muriqi",
  "Eljif Elmas",
  "Ramon Motta",
  "Obafemi Martins"
];

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function normalizeName(name) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ç/g, "c")
    .replace(/ö/g, "o")
    .replace(/ü/g, "u")
    .replace(/[^a-z0-9]/g, "");
}

function normalizeClub(name) {
  return normalizeName(name)
    .replace(/sk$/g, "")
    .replace(/fk$/g, "")
    .replace(/kulubu$/g, "")
    .replace(/kulübü$/g, "");
}

function isNationalTeam(team) {
  const name = (team.strTeam || "").toLowerCase();

  return (
    name.includes("national") ||
    /\bu17\b|\bu18\b|\bu19\b|\bu20\b|\bu21\b|\bu23\b/.test(name) ||
    name.includes("olympic") ||
    name.includes("women")
  );
}

function isTurkeyClub(team) {
  if (!team || isNationalTeam(team)) return false;

const teamName = normalizeClub(
  team.strFormerTeam || team.strTeam || ""
);
  return TURKEY_CLUBS.some(
    club => normalizeClub(club) === teamName
  );
}

async function apiRequest(endpoint) {
  while (true) {
    const response = await fetch(`${BASE_URL}/${endpoint}`);

    if (response.status === 429) {
      console.log("   ⏳ Rate limit. 60 saniye bekliyorum...");
      await sleep(60000);
      continue;
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return response.json();
  }
}

async function findPlayer(name) {
  const data = await apiRequest(
    `searchplayers.php?p=${encodeURIComponent(name)}`
  );

  if (!data.player || data.player.length === 0) {
    return null;
  }

  const wanted = normalizeName(name);

  const exact = data.player.find(
    player => normalizeName(player.strPlayer) === wanted
  );

  return exact || data.player[0];
}

async function getFormerTeams(playerId) {
  const data = await apiRequest(
    `lookupformerteams.php?id=${playerId}`
  );

  return data.formerteams || [];
}

function loadExistingPlayers() {
  const file = fs.readFileSync("data/players.ts", "utf8");

  const start = file.indexOf("[");
  const end = file.lastIndexOf("]");

  return JSON.parse(file.slice(start, end + 1));
}

function convertTeam(team) {
  return {
    id: Number(team.idFormerTeam || team.idTeam),
    name: team.strFormerTeam || team.strTeam,
    logo: team.strBadge || team.strLogo || ""
  };
}

async function main() {
  console.log("🇹🇷 Türkiye oyuncu taraması başlıyor...\n");

  const existingPlayers = loadExistingPlayers();

  console.log(`📦 Mevcut oyuncu: ${existingPlayers.length}`);

  const existingIds = new Set(
    existingPlayers.map(player => Number(player.id))
  );

  const existingNames = new Set(
    existingPlayers.map(player => normalizeName(player.name))
  );

  const uniqueNames = [...new Set(TURKEY_PLAYERS)];

  const playersToSearch = uniqueNames.filter(
    name => !existingNames.has(normalizeName(name))
  );

  console.log(`🔎 Aranacak yeni oyuncu: ${playersToSearch.length}\n`);

  const newPlayers = [];

  for (let i = 0; i < playersToSearch.length; i++) {
    const searchName = playersToSearch[i];

    console.log(
      `[${i + 1}/${playersToSearch.length}] 🔍 ${searchName}`
    );

    try {
      const player = await findPlayer(searchName);

      if (!player) {
        console.log("   ❌ Oyuncu bulunamadı");
        await sleep(DELAY);
        continue;
      }

      const playerId = Number(player.idPlayer);

      if (existingIds.has(playerId)) {
        console.log("   ⏭️ Zaten mevcut");
        await sleep(DELAY);
        continue;
      }

      console.log(`   👤 ${player.strPlayer}`);

      const teams = await getFormerTeams(playerId);

      const turkeyTeams = teams.filter(isTurkeyClub);

      if (turkeyTeams.length === 0) {
        console.log("   ⚪ Türkiye kulübü bulunamadı");
        await sleep(DELAY);
        continue;
      }

      const clubs = teams
        .filter(team => !isNationalTeam(team))
        .map(convertTeam)
        .filter(
          (team, index, array) =>
            array.findIndex(t => t.id === team.id) === index
        );

      if (clubs.length === 0) {
        console.log("   ⚪ Kulüp kariyeri bulunamadı");
        await sleep(DELAY);
        continue;
      }

      const newPlayer = {
        id: playerId,
        name: player.strPlayer,
        photo: player.strCutout || player.strThumb || "",
        clubs
      };

      newPlayers.push(newPlayer);
      existingIds.add(playerId);

      console.log(
        `   🇹🇷 Türkiye kulübü: ${turkeyTeams
          .map(team => team.strFormerTeam || team.strTeam)
          .join(", ")}`
      );

      console.log("   ✅ Eklenecek");

      await sleep(DELAY);
    } catch (error) {
      console.log(`   ❌ Hata: ${error.message}`);
      await sleep(DELAY);
    }
  }

  const allPlayers = [
    ...existingPlayers,
    ...newPlayers
  ];

  const output =
    `export const players = ` +
    JSON.stringify(allPlayers, null, 2) +
    ` as const;\n`;

  fs.writeFileSync("data/players.ts", output);

  console.log("\n==============================");
  console.log("🇹🇷 TARAMA TAMAMLANDI");
  console.log("==============================");
  console.log(`➕ Yeni eklenen: ${newPlayers.length}`);
  console.log(`👥 Toplam oyuncu: ${allPlayers.length}`);
  console.log("==============================");
}

main();