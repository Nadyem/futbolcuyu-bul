import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.API_FOOTBALL_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "API key bulunamadı." },
      { status: 500 }
    );
  }

  // Luka Modric'in API-Football ID'sini arıyoruz.
  // Search için lig + sezon gerektiğinden Real Madrid / La Liga üzerinden arıyoruz.
  const playerResponse = await fetch(
    "https://v3.football.api-sports.io/players?league=140&season=2024&search=Modric",
    {
      headers: {
        "x-apisports-key": apiKey,
      },
    }
  );

  const playerData = await playerResponse.json();

  if (!playerData.response?.length) {
    return NextResponse.json({
      error: "Oyuncu bulunamadı",
      apiResponse: playerData,
    });
  }

  const player = playerData.response[0].player;

  // Oyuncunun transfer geçmişi
  const transferResponse = await fetch(
    `https://v3.football.api-sports.io/transfers?player=${player.id}`,
    {
      headers: {
        "x-apisports-key": apiKey,
      },
    }
  );

  const transferData = await transferResponse.json();

  // Şimdilik bize lazım olan temiz bilgileri döndürelim.
  return NextResponse.json({
    player: {
      id: player.id,
      name: player.name,
      photo: player.photo,
    },
    transfers: transferData.response,
  });
}