'use client';

import type { CSSProperties } from "react";

const balls = Array.from({ length: 26 }, (_, i) => ({
  x: (i * 37 + 7) % 94,
  y: (i * 61 + 11) % 90,
  size: 13 + ((i * 7) % 17),
  dx: ((i * 19) % 75) - 37,
  dy: ((i * 23) % 65) - 32,
  duration: 14 + ((i * 11) % 12),
  delay: -((i * 3) % 18),
  rotate: 120 + ((i * 47) % 180),
}));

export default function FloatingBalls() {
  return (
    <div className="fcb-orbit-layer" aria-hidden="true">
      {balls.map((ball, i) => {
        const style = {
          "--x": `${ball.x}%`,
          "--y": `${ball.y}%`,
          "--s": `${ball.size}px`,
          "--dx": `${ball.dx}px`,
          "--dy": `${ball.dy}px`,
          "--d": `${ball.duration}s`,
          "--delay": `${ball.delay}s`,
          "--rot": `${ball.rotate}deg`,
        } as CSSProperties;

        return (
          <span key={i} className="fcb-orbit-ball" style={style}>
            ⚽
          </span>
        );
      })}
    </div>
  );
}
