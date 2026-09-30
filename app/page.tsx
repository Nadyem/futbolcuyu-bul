"use client";

import FloatingBalls from "@/components/FloatingBalls";

import { players } from "@/data/players-with-years";
import { useEffect, useState } from "react";

type GameMode = "easy" | "hard";

type Club = {
  id?: number;
  name: string;
  logo: string | null;
  years?: string | null;
  startYear?: number | null;
  endYear?: number | null;
  category?: string;
};

type Player = {
  name: string;
  photo: string;
  clubs: readonly Club[];
  career?: readonly Club[];
};

type Profile = {
  nickname: string;
  points: number;
};

function getCareerClubs(player: Player): readonly Club[] {
  if (player.career && player.career.length > 0) {
    return player.career;
  }
return player.clubs;
}

function normalizeText(text: string) {
  text = String(text ?? "");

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

function searchNormalize(text: string) {
  return text
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\\u0300-\\u036f]/g, "")
    .replace(/[^a-z0-9\\s]/g, "")
    .replace(/\\s+/g, " ")
    .trim();
}

function suggestionScore(name: string, query: string) {
  const q = searchNormalize(query);

  if (!q) return Infinity;

  const full = searchNormalize(name);

  if (full === q) return 0;
  if (full.startsWith(q)) return 1;
  if (full.includes(q)) return 2;

  const words = full.split(" ");

  let bestDistance = Infinity;

  for (const word of words) {
    bestDistance = Math.min(
      bestDistance,
      levenshtein(q, word)
    );
  }

  // "westly" -> "wesley" gibi küçük yazım hatalarını yakala
  const allowedDistance =
    q.length <= 4 ? 1 :
    q.length <= 7 ? 2 :
    3;

  if (bestDistance <= allowedDistance) {
    return 10 + bestDistance;
  }

  return Infinity;
}

function getPlayerSuggestions(query: string) {
  if (query.trim().length < 2) {
    return [];
  }

  return players
    .map((player: any, index: number) => ({
      player,
      index,
      score: suggestionScore(player.name, query),
    }))
    .filter((item) => Number.isFinite(item.score))
    .sort((a, b) => {
      if (a.score !== b.score) {
        return a.score - b.score;
      }

      return a.player.name.localeCompare(
        b.player.name,
        "tr"
      );
    })
    .slice(0, 3);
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

  // Kariyer satırındaki kart sayısı.
  // Hook kullanmıyoruz; böylece hydration/hook sırası problemi olmaz.
  const careerColumns = 4;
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
      setRevealed(getCareerClubs(randomPlayer).length);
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
  function skipGame() {
    if (!player || gameOver) return;

    setRevealed(getCareerClubs(player).length);
    setMessage(`🔴 Atladın! Cevap: ${player.name}`);
    setGameOver(true);
  }

function makeGuess(value?: string) {
    if (!player || gameOver) return;

    const result = checkGuess(value ?? guess, player.name);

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

    if (mode === "hard" && revealed < getCareerClubs(player).length) {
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
      <FloatingBalls />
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
          {(() => {
            const career = getCareerClubs(player).slice(0, revealed);
            const rows = [];

            for (let i = 0; i < career.length; i += careerColumns) {
              rows.push(career.slice(i, i + careerColumns));
            }

            return (
              <div
                style={{
                  width: "100%",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                {rows.map((row, rowIndex) => (
                  <div key={rowIndex} style={{ width: "100%" }}>
                    <div
                      style={{
                        width: "100%",
                        display: "flex",
                        flexDirection:
                          rowIndex % 2 === 0 ? "row" : "row-reverse",
                        gap: "8px",
                      }}
                    >
                      {row.map((club, index) => (
                        <div
                          key={`${club.id ?? club.name}-${rowIndex}-${index}`}
                          style={{
                            position: "relative",
                            flex: 1,
                            minWidth: 0,
                          }}
                        >
                          <div
                            style={{
                              width: "100%",
                              minHeight: "72px",
                              padding: "12px 14px",
                              borderRadius: "14px",
                              background:
                                "linear-gradient(135deg, #121826, #172033)",
                              border: "1px solid #263041",
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              boxSizing: "border-box",
                            }}
                          >
                            {club.logo ? (
                              <img
                                src={club.logo}
                                alt=""
                                width={38}
                                height={38}
                                style={{
                                  objectFit: "contain",
                                  flexShrink: 0,
                                }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: "38px",
                                  height: "38px",
                                  borderRadius: "50%",
                                  background: "#0b1020",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontSize: "18px",
                                  flexShrink: 0,
                                }}
                              >
                                ⚽
                              </div>
                            )}

                            <div
                              style={{
                                minWidth: 0,
                                display: "flex",
                                flexDirection: "column",
                              }}
                            >
                              <span
                                style={{
                                  fontSize: "14px",
                                  fontWeight: 700,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {club.name}
                              </span>

                              {club.years && (
                                <span
                                  style={{
                                    marginTop: "3px",
                                    fontSize: "12px",
                                    color: "#8b98ad",
                                    fontWeight: 500,
                                  }}
                                >
                                  {club.years}
                                </span>
                              )}
                            </div>
                          </div>

                          {index < row.length - 1 && (
                            <span
                              style={{
                                position: "absolute",
                                top: "50%",
                                transform: "translateY(-50%)",
                                [rowIndex % 2 === 0 ? "right" : "left"]: "-8px",
                                zIndex: 2,
                                width: "16px",
                                height: "24px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: rowIndex % 2 === 0 ? "flex-end" : "flex-start",
                                color: "#4ade80",
                                fontSize: "20px",
                                fontWeight: 900,
                              }}
                            >
                              {rowIndex % 2 === 0 ? "→" : "←"}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    {rowIndex < rows.length - 1 && (
                      <div
                        style={{
                          position: "relative",
                          width: "100%",
                          height: "24px",
                        }}
                      >
                        <span
                          style={{
                            position: "absolute",
                            top: "0",
                            left:
                              rowIndex % 2 === 0
                                ? `${((careerColumns - 0.5) / careerColumns) * 100}%`
                                : `${(0.5 / careerColumns) * 100}%`,
                            transform: "translateX(-50%)",
                            color: "#4ade80",
                            fontSize: "22px",
                            fontWeight: 900,
                            lineHeight: "24px",
                          }}
                        >
                          ↓
                        </span>
                      </div>
                    )}
                    
                  
                  </div>
                ))}
              </div>
            );
          })()}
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

          {!gameOver &&
            guess.trim().length >= 2 &&
            getPlayerSuggestions(guess).length > 0 && (
              <div
                style={{
                  marginTop: "-4px",
                  marginBottom: "12px",
                  borderRadius: "12px",
                  overflow: "hidden",
                  border: "1px solid #263041",
                  background: "#0b0f19",
                }}
              >
                {getPlayerSuggestions(guess).map(
                  ({ player: suggestion, index }) => (
                    <button
                      key={`${suggestion.name}-${index}`}
                      type="button"
                      onClick={() => {
                        setGuess(suggestion.name);
                        makeGuess(suggestion.name);
                      }}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "13px 15px",
                        border: "none",
                        borderBottom:
                          index < getPlayerSuggestions(guess).length - 1
                            ? "1px solid #1b2433"
                            : "none",
                        background: "transparent",
                        color: "white",
                        fontSize: "15px",
                        fontWeight: 600,
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <span>{suggestion.name}</span>

                      <span
                        style={{
                          color: "#6b7280",
                          fontSize: "13px",
                        }}
                      >
                        Seç
                      </span>
                    </button>
                  )
                )}
              </div>
            )}


          <button
            onClick={() => {
              if (gameOver && mode) {
                startGame(mode);
              } else {
                makeGuess();
              }
            }}
            disabled={false}
            style={{
              width: "100%",
              padding: "15px",
              borderRadius: "10px",
              border: "none",
              background: gameOver ? "#16a34a" : "#2563eb",
              color: "white",
              fontWeight: 700,
              fontSize: "16px",
              cursor: "pointer",
            }}
          >
            {gameOver ? "DEVAM ET" : "TAHMİN ET"}
          </button>

          {!gameOver && (
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: "8px",
              }}
            >
              <button
                type="button"
                onClick={skipGame}
                style={{
                  padding: "6px 12px",
                  borderRadius: "8px",
                  border: "1px solid #7f1d1d",
                  background: "#3f1518",
                  color: "#fca5a5",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ATLA
              </button>
            </div>
          )}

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
      </div>
    </main>
  );
}