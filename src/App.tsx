import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Zap } from "lucide-react";
import { motion } from "framer-motion";

type Screen = "menu" | "game" | "gameover";

type Obstacle = {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
};

type Particle = {
  x: number;
  y: number;
  r: number;
  life: number;
};

type GameState = {
  running: boolean;
  player: {
    x: number;
    y: number;
    w: number;
    h: number;
    speed: number;
  };
  obstacles: Obstacle[];
  particles: Particle[];
  lanes: number[];
  frame: number;
  score: number;
  speed: number;
  spawnRate: number;
};

function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const keysRef = useRef({ left: false, right: false });
  const touchRef = useRef<number | null>(null);

  const [screen, setScreen] = useState<Screen>("menu");
  const [score, setScore] = useState(0);
  const [lastScore, setLastScore] = useState(0);
  const [bestScore, setBestScore] = useState(() => {
    const saved = localStorage.getItem("neonRunnerBestScore");
    return saved ? Number(saved) : 0;
  });

  const gameRef = useRef<GameState>({
    running: false,
    player: { x: 159, y: 520, w: 42, h: 58, speed: 7 },
    obstacles: [],
    particles: [],
    lanes: [75, 180, 285],
    frame: 0,
    score: 0,
    speed: 4,
    spawnRate: 58,
  });

  const resetGame = () => {
    gameRef.current = {
      running: true,
      player: { x: 159, y: 520, w: 42, h: 58, speed: 7 },
      obstacles: [],
      particles: [],
      lanes: [75, 180, 285],
      frame: 0,
      score: 0,
      speed: 4,
      spawnRate: 58,
    };

    setScore(0);
  };

  const startGame = () => {
    resetGame();
    setScreen("game");
  };

  const endGame = () => {
    const finalScore = Math.floor(gameRef.current.score);

    gameRef.current.running = false;
    setLastScore(finalScore);
    setScore(finalScore);

    if (finalScore > bestScore) {
      setBestScore(finalScore);
      localStorage.setItem("neonRunnerBestScore", String(finalScore));
    }

    setScreen("gameover");
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        keysRef.current.left = true;
      }

      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        keysRef.current.right = true;
      }

      if (event.key === " " && screen !== "game") {
        startGame();
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        keysRef.current.left = false;
      }

      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        keysRef.current.right = false;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [screen, bestScore]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = 360;
    const height = 640;

    canvas.width = width;
    canvas.height = height;

    const roundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    const drawGlowRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      color: string,
      glow = 18
    ) => {
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = glow;
      ctx.fillStyle = color;
      roundedRect(x, y, w, h, 12);
      ctx.fill();
      ctx.restore();
    };

    const hit = (
      a: { x: number; y: number; w: number; h: number },
      b: { x: number; y: number; w: number; h: number }
    ) => {
      return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
      );
    };

    const drawBackground = (frame: number) => {
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, "#090016");
      gradient.addColorStop(0.5, "#101336");
      gradient.addColorStop(1, "#050008");

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 1;

      for (let y = (frame * 3) % 42; y < height; y += 42) {
        ctx.beginPath();
        ctx.moveTo(24, y);
        ctx.lineTo(width - 24, y);
        ctx.stroke();
      }

      ctx.strokeStyle = "#a855f7";

      for (let x = 30; x < width; x += 60) {
        ctx.beginPath();
        ctx.moveTo(width / 2, 130);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      ctx.restore();

      ctx.save();
      ctx.shadowColor = "#22d3ee";
      ctx.shadowBlur = 14;
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(30, height);
      ctx.moveTo(width - 30, 0);
      ctx.lineTo(width - 30, height);
      ctx.stroke();

      ctx.restore();
    };

    const drawPlayer = () => {
      const player = gameRef.current.player;

      ctx.save();
      ctx.shadowColor = "#22d3ee";
      ctx.shadowBlur = 20;

      ctx.fillStyle = "#67e8f9";
      roundedRect(player.x, player.y, player.w, player.h, 16);
      ctx.fill();

      ctx.fillStyle = "#0f172a";
      roundedRect(player.x + 10, player.y + 10, player.w - 20, player.h - 22, 8);
      ctx.fill();

      ctx.restore();
    };

    const loop = () => {
      const game = gameRef.current;

      drawBackground(game.frame);

      if (screen === "game" && game.running) {
        game.frame += 1;
        game.score += 0.12 + game.speed * 0.02;
        game.speed += 0.0018;
        game.spawnRate = Math.max(30, 58 - game.speed * 2.5);

        if (keysRef.current.left) {
          game.player.x -= game.player.speed;
        }

        if (keysRef.current.right) {
          game.player.x += game.player.speed;
        }

        if (touchRef.current !== null) {
          const target = touchRef.current - game.player.w / 2;
          game.player.x += (target - game.player.x) * 0.15;
        }

        game.player.x = Math.max(
          42,
          Math.min(width - 42 - game.player.w, game.player.x)
        );

        if (game.frame % Math.floor(game.spawnRate) === 0) {
          const lane = game.lanes[Math.floor(Math.random() * game.lanes.length)];
          const obstacleWidth = 46 + Math.random() * 26;

          game.obstacles.push({
            x: lane - obstacleWidth / 2,
            y: -80,
            w: obstacleWidth,
            h: 34 + Math.random() * 38,
            color: Math.random() > 0.5 ? "#f97316" : "#ec4899",
          });
        }

        if (game.frame % 8 === 0) {
          game.particles.push({
            x: game.player.x + game.player.w / 2 + (Math.random() * 24 - 12),
            y: game.player.y + game.player.h + 4,
            r: 2 + Math.random() * 3,
            life: 24,
          });
        }

        game.obstacles.forEach((obstacle) => {
          obstacle.y += game.speed;
          drawGlowRect(
            obstacle.x,
            obstacle.y,
            obstacle.w,
            obstacle.h,
            obstacle.color,
            16
          );
        });

        game.obstacles = game.obstacles.filter(
          (obstacle) => obstacle.y < height + 90
        );

        game.particles.forEach((particle) => {
          particle.y += 3;
          particle.life -= 1;

          ctx.save();
          ctx.globalAlpha = particle.life / 24;
          ctx.shadowColor = "#22d3ee";
          ctx.shadowBlur = 12;
          ctx.fillStyle = "#67e8f9";
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        game.particles = game.particles.filter((particle) => particle.life > 0);

        drawPlayer();

        for (const obstacle of game.obstacles) {
          if (hit(game.player, obstacle)) {
            endGame();
            break;
          }
        }

        setScore(Math.floor(game.score));
      } else {
        drawPlayer();
      }

      animationRef.current = requestAnimationFrame(loop);
    };

    animationRef.current = requestAnimationFrame(loop);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [screen, bestScore]);

  return (
    <div style={styles.page}>
      <div style={styles.backgroundOne} />
      <div style={styles.backgroundTwo} />

      <main style={styles.container}>
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          style={styles.header}
        >
          <div style={styles.badge}>
            <Zap size={16} />
            Arcade Mini Game
          </div>

          <h1 style={styles.title}>Neon Runner</h1>

          <p style={styles.subtitle}>
            Weiche den Neon-Blöcken aus. Je länger du überlebst, desto schneller
            wird die Strecke.
          </p>
        </motion.div>

        <section style={styles.phoneFrame}>
          <div style={styles.canvasWrapper}>
            <canvas
              ref={canvasRef}
              style={styles.canvas}
              onPointerDown={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                touchRef.current =
                  ((event.clientX - rect.left) / rect.width) * 360;

                if (screen !== "game") {
                  startGame();
                }
              }}
              onPointerMove={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                touchRef.current =
                  ((event.clientX - rect.left) / rect.width) * 360;
              }}
              onPointerUp={() => {
                touchRef.current = null;
              }}
              onPointerLeave={() => {
                touchRef.current = null;
              }}
            />

            <div style={styles.scoreBoxLeft}>
              <div style={styles.scoreLabel}>Score</div>
              <div style={styles.scoreValue}>{score}</div>
            </div>

            <div style={styles.scoreBoxRight}>
              <div style={styles.scoreLabel}>Best</div>
              <div style={styles.bestValue}>{bestScore}</div>
            </div>

            {screen === "menu" && (
              <div style={styles.overlay}>
                <motion.div
                  initial={{ scale: 0.92, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  style={styles.menuCard}
                >
                  <div style={styles.emoji}>🏎️</div>
                  <h2 style={styles.cardTitle}>Bereit?</h2>
                  <p style={styles.cardText}>
                    Steuere mit A/D, Pfeiltasten oder Finger.
                  </p>

                  <button style={styles.button} onClick={startGame}>
                    <Play size={20} />
                    Start
                  </button>
                </motion.div>
              </div>
            )}

            {screen === "gameover" && (
              <div style={styles.overlay}>
                <motion.div
                  initial={{ scale: 0.92, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  style={styles.menuCard}
                >
                  <div style={styles.emoji}>💥</div>
                  <h2 style={styles.cardTitle}>Game Over</h2>
                  <p style={styles.cardText}>
                    Dein Score:{" "}
                    <strong style={{ color: "#a5f3fc" }}>{lastScore}</strong>
                  </p>
                  <p style={styles.smallText}>Bestscore: {bestScore}</p>

                  <button style={styles.button} onClick={startGame}>
                    <RotateCcw size={20} />
                    Nochmal
                  </button>
                </motion.div>
              </div>
            )}
          </div>
        </section>

        <section style={styles.controls}>
          <div style={styles.controlBox}>
            A / ←
            <br />
            links
          </div>
          <div style={styles.controlBox}>
            Touch
            <br />
            ziehen
          </div>
          <div style={styles.controlBox}>
            D / →
            <br />
            rechts
          </div>
        </section>
      </main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    width: "100%",
    background: "#020617",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    overflow: "hidden",
    position: "relative",
    fontFamily:
      "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
  },
  backgroundOne: {
    position: "absolute",
    inset: 0,
    background:
      "radial-gradient(circle at top, rgba(49,46,129,0.85), transparent 34%)",
  },
  backgroundTwo: {
    position: "absolute",
    inset: 0,
    background:
      "radial-gradient(circle at bottom, rgba(124,45,18,0.65), transparent 30%)",
  },
  container: {
    position: "relative",
    width: "100%",
    maxWidth: 430,
  },
  header: {
    textAlign: "center",
    marginBottom: 16,
  },
  badge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    border: "1px solid rgba(103,232,249,0.35)",
    background: "rgba(103,232,249,0.10)",
    color: "#cffafe",
    padding: "8px 14px",
    borderRadius: 999,
    fontSize: 14,
    boxShadow: "0 0 35px rgba(34,211,238,0.15)",
  },
  title: {
    margin: "14px 0 0",
    fontSize: 50,
    lineHeight: 1,
    fontWeight: 950,
    letterSpacing: -2,
    background:
      "linear-gradient(90deg, #a5f3fc, #f5d0fe, #fed7aa)",
    WebkitBackgroundClip: "text",
    color: "transparent",
  },
  subtitle: {
    margin: "10px auto 0",
    maxWidth: 360,
    color: "#cbd5e1",
    fontSize: 14,
    lineHeight: 1.5,
  },
  phoneFrame: {
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(0,0,0,0.38)",
    borderRadius: 32,
    padding: 12,
    boxShadow: "0 25px 80px rgba(34,211,238,0.13)",
    backdropFilter: "blur(10px)",
  },
  canvasWrapper: {
    position: "relative",
    borderRadius: 24,
    overflow: "hidden",
    border: "1px solid rgba(255,255,255,0.10)",
    background: "#000",
  },
  canvas: {
    width: "100%",
    aspectRatio: "9 / 16",
    display: "block",
    touchAction: "none",
    userSelect: "none",
  },
  scoreBoxLeft: {
    position: "absolute",
    left: 16,
    top: 16,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(0,0,0,0.52)",
    borderRadius: 18,
    padding: "8px 12px",
    backdropFilter: "blur(8px)",
  },
  scoreBoxRight: {
    position: "absolute",
    right: 16,
    top: 16,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(0,0,0,0.52)",
    borderRadius: 18,
    padding: "8px 12px",
    textAlign: "right",
    backdropFilter: "blur(8px)",
  },
  scoreLabel: {
    fontSize: 11,
    color: "#94a3b8",
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  scoreValue: {
    fontSize: 26,
    fontWeight: 900,
    color: "#a5f3fc",
    lineHeight: 1.1,
  },
  bestValue: {
    fontSize: 26,
    fontWeight: 900,
    color: "#f5d0fe",
    lineHeight: 1.1,
  },
  overlay: {
    position: "absolute",
    inset: 0,
    background: "rgba(0,0,0,0.42)",
    backdropFilter: "blur(6px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  menuCard: {
    width: "100%",
    maxWidth: 290,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(15,23,42,0.86)",
    borderRadius: 30,
    padding: 24,
    textAlign: "center",
    boxShadow: "0 25px 70px rgba(0,0,0,0.35)",
  },
  emoji: {
    fontSize: 52,
  },
  cardTitle: {
    fontSize: 32,
    margin: "10px 0 0",
    fontWeight: 900,
  },
  cardText: {
    color: "#cbd5e1",
    fontSize: 14,
    lineHeight: 1.5,
  },
  smallText: {
    color: "#94a3b8",
    fontSize: 13,
  },
  button: {
    marginTop: 16,
    border: 0,
    borderRadius: 18,
    padding: "14px 24px",
    fontSize: 16,
    fontWeight: 800,
    color: "#020617",
    background: "linear-gradient(90deg, #67e8f9, #f0abfc)",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    cursor: "pointer",
    boxShadow: "0 15px 40px rgba(34,211,238,0.25)",
  },
  controls: {
    marginTop: 14,
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: 10,
    textAlign: "center",
  },
  controlBox: {
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(255,255,255,0.05)",
    borderRadius: 18,
    padding: 12,
    color: "#cbd5e1",
    fontSize: 12,
    lineHeight: 1.4,
  },
};

export default App;