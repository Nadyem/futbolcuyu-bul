"use client";

import { players } from "@/data/players";
import { useEffect, useState } from "react";

type GameMode = "easy" | "hard";

type Club = {
  name: string;
  logo: string;
};

type Player = {
  name: string;
  photo: string;
  clubs: readonly Club[];
};

type Profile = {
  nickname: string;
  points: number;
};

function normalizeText(text: string) {
  return text
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ş/g, "s")
    .replace(/ç/g, "c")
    .replace(/ö/g, "o")
    .replace(/ü/g, "u")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function levenshtein(a: string, b: string) {
  const matrix = Array.from({ length: b.length + 1 }, () =>
    Array(a.length + 1).fill(0)
  );

  for (let i = 0; i <= b.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      const cost = b[i - 1] === a[j - 1] ? 0 : 1;

      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  return matrix[b.length][a.length];
}

type GuessResult = "exact" | "close" | "wrong";

function checkGuess(guess: string, answer: string): GuessResult {
  const cleanGuess = normalizeText(guess);
  const cleanAnswer = normalizeText(answer);

  if (!cleanGuess) return "wrong";

  if (cleanGuess === cleanAnswer) {
    return "exact";
  }

  const guessWords = guess
    .toLocaleLowerCase("tr-TR")
    .trim()
    .split(/\s+/);

  const answerWords = answer
    .toLocaleLowerCase("tr-TR")
    .trim()
    .split(/\s+/);

  if (guessWords.length === answerWords.length) {
    let totalDistance = 0;

    for (let i = 0; i < answerWords.length; i++) {
      const g = normalizeText(guessWords[i]);
      const a = normalizeText(answerWords[i]);

      const distance = levenshtein(g, a);
      totalDistance += distance;

      const allowedDistance = a.length >= 8 ? 2 : 1;

      if (distance > allowedDistance) {
        return "wrong";
      }
    }

    if (totalDistance <= 3) {
      return "close";
    }
  }

  const distance = levenshtein(cleanGuess, cleanAnswer);

  if (cleanAnswer.length >= 14 && distance <= 3) {
    return "close";
  }

  if (cleanAnswer.length >= 8 && distance <= 2) {
    return "close";
  }

  if (distance <= 1) {
    return "close";
  }

  return "wrong";
}

export default function Home() {
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    fetch("/api/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.nickname) {
          setProfile(data);
        }
      })
      .catch(() => {});
  }, []);

  const [mode, setMode] = useState<GameMode | null>(null);
  const [player, setPlayer] = useState<Player | null>(null);
  const [revealed, setRevealed] = useState(1);
  const [lives, setLives] = useState(5);
  const [guess, setGuess] = useState("");
  const [message, setMessage] = useState("");
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);

  function startGame(selectedMode: GameMode) {
    const randomPlayer =
      players[Math.floor(Math.random() * players.length)];

    setMode(selectedMode);
    setPlayer(randomPlayer);
    setGuess("");
    setMessage("");
    setGameOver(false);
    setScore(0);

    if (selectedMode === "easy") {
      setLives(5);
      setRevealed(randomPlayer.clubs.length);
    } else {
      setLives(3);
      setRevealed(1);
    }
  }
  async function addPoints(points: number) {
    try {
      const response = await fetch("/api/points", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ points }),
      });

      const data = await response.json();

      if (response.ok && typeof data.points === "number") {
        setProfile((prev) =>
          prev ? { ...prev, points: data.points } : prev
        );
      }
    } catch {
      console.error("Puan kaydedilemedi.");
    }
  }
  function makeGuess() {
    if (!player || gameOver) return;

    const result = checkGuess(guess, player.name);

    if (result === "exact") {
  setScore((prev) => prev + 2);
  addPoints(2);
      setMessage(`🟢 Bildin! ${player.name} — +2 puan`);
      setGameOver(true);
      return;
    }

    if (result === "close") {
  setScore((prev) => prev + 1);
  addPoints(1);
      setMessage(
        `🟡 Çok yaklaştın! Doğru yazılışı: ${player.name} — +1 puan`
      );
      setGameOver(true);
      return;
    }

    const newLives = lives - 1;
    setLives(newLives);

    if (newLives <= 0) {
      setMessage(`🔴 Canların bitti! Cevap: ${player.name}`);
      setGameOver(true);
      return;
    }

    if (mode === "hard" && revealed < player.clubs.length) {
      setRevealed((prev) => prev + 1);
    }

    setMessage(`❌ Yanlış! Kalan can: ${newLives}`);
    setGuess("");
  }

  // ANA MENÜ
  if (!mode || !player) {
    return (
      <main
        style={{
          minHeight: "100vh",
          background: "#0b0f19",
          color: "white",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "30px",
          position: "relative",
        }}
      >
        {profile && (
          <div
            style={{
              position: "fixed",
              top: "20px",
              right: "20px",
              zIndex: 50,
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "12px 16px",
              borderRadius: "16px",
              border: "1px solid rgba(255,255,255,0.1)",
              background: "rgba(0,0,0,0.4)",
              backdropFilter: "blur(16px)",
            }}
          >
            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 700 }}>
                @{profile.nickname}
              </div>

              <div
                style={{
                  fontSize: "14px",
                  color: "#facc15",
                  marginTop: "3px",
                }}
              >
                🏆 {profile.points} PUAN
              </div>
            </div>
          </div>
        )}

        <h1
          style={{
            fontSize: "48px",
            marginBottom: "8px",
            fontWeight: 800,
          }}
        >
          FUTBOLCUYU BUL
        </h1>

        <p style={{ color: "#9ca3af", marginBottom: "40px" }}>
          Transfer geçmişinden futbolcuyu tahmin et.
        </p>

        <div
          style={{
            display: "flex",
            gap: "20px",
            width: "100%",
            maxWidth: "700px",
          }}
        >
          <button
            onClick={() => startGame("easy")}
            style={{
              flex: 1,
              padding: "30px",
              borderRadius: "18px",
              border: "1px solid #263041",
              background: "#121826",
              color: "white",
              cursor: "pointer",
            }}
          >
            <div style={{ fontSize: "28px", fontWeight: 700 }}>
              KOLAY MOD
            </div>

            <div style={{ color: "#9ca3af", marginTop: "10px" }}>
              Tüm transfer geçmişi
              <br />
              5 can
            </div>
          </button>

          <button
            onClick={() => startGame("hard")}
            style={{
              flex: 1,
              padding: "30px",
              borderRadius: "18px",
              border: "1px solid #263041",
              background: "#121826",
              color: "white",
              cursor: "pointer",
            }}
          >
            <div style={{ fontSize: "28px", fontWeight: 700 }}>
              ZOR MOD
            </div>

            <div style={{ color: "#9ca3af", marginTop: "10px" }}>
              Her yanlışta yeni kulüp
              <br />
              3 can
            </div>
          </button>
        </div>
      </main>
    );
  }

  // OYUN EKRANI
  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#0b0f19",
        color: "white",
        padding: "30px",
      }}
    >
      <div
        style={{
          maxWidth: "700px",
          margin: "0 auto",
        }}
      >
        <button
          onClick={() => {
            setMode(null);
            setPlayer(null);
          }}
          style={{
            background: "transparent",
            color: "#9ca3af",
            border: "none",
            cursor: "pointer",
            marginBottom: "25px",
          }}
        >
          ← Ana Menü
        </button>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "30px",
          }}
        >
          <div>
            <h1 style={{ margin: 0 }}>FUTBOLCUYU BUL</h1>

            <p style={{ color: "#9ca3af" }}>
              {mode === "easy" ? "Kolay Mod" : "Zor Mod"}
            </p>
          </div>

          <div
            style={{
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            ❤️ {lives}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            marginBottom: "30px",
          }}
        >
          {player.clubs.slice(0, revealed).map((club, index) => (
            <div
              key={index}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "15px",
                padding: "15px 18px",
                borderRadius: "14px",
                background: "#121826",
                border: "1px solid #263041",
              }}
            >
              <img
                src={club.logo}
                alt=""
                width={42}
                height={42}
                style={{ objectFit: "contain" }}
              />

              <span
                style={{
                  fontSize: "18px",
                  fontWeight: 600,
                }}
              >
                {club.name}
              </span>
            </div>
          ))}
        </div>

        <div
          style={{
            background: "#121826",
            padding: "22px",
            borderRadius: "18px",
            border: "1px solid #263041",
          }}
        >
          <input
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") makeGuess();
            }}
            disabled={gameOver}
            placeholder="Futbolcunun adını yaz..."
            style={{
              width: "100%",
              padding: "15px",
              borderRadius: "10px",
              border: "1px solid #374151",
              background: "#0b0f19",
              color: "white",
              fontSize: "16px",
              boxSizing: "border-box",
              marginBottom: "12px",
            }}
          />

          <button
            onClick={makeGuess}
            disabled={gameOver}
            style={{
              width: "100%",
              padding: "15px",
              borderRadius: "10px",
              border: "none",
              background: gameOver ? "#374151" : "#2563eb",
              color: "white",
              fontWeight: 700,
              fontSize: "16px",
              cursor: gameOver ? "default" : "pointer",
            }}
          >
            TAHMİN ET
          </button>

          {message && (
            <div
              style={{
                marginTop: "18px",
                padding: "15px",
                borderRadius: "10px",
                background: "#0b0f19",
                lineHeight: 1.5,
              }}
            >
              {message}
            </div>
          )}

          {gameOver && (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                marginTop: "20px",
              }}
            >
              <img
                src={player.photo}
                alt={player.name}
                width={180}
                height={180}
                style={{
                  width: "180px",
                  height: "180px",
                  objectFit: "cover",
                  borderRadius: "50%",
                  border: "3px solid #263041",
                }}
              />
            </div>
          )}
        </div>

        {gameOver && (
          <button
            onClick={() => startGame(mode)}
            style={{
              width: "100%",
              marginTop: "15px",
              padding: "15px",
              borderRadius: "10px",
              border: "1px solid #374151",
              background: "#121826",
              color: "white",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            DEVAM ET
          </button>
        )}
      </div>
    </main>
  );
}