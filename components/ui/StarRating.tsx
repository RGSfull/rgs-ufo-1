"use client";
import { useState } from "react";

export default function StarRating({
  value = 0,
  onChange,
  size = 20,
  readOnly = false,
}: {
  value?: number | string;
  onChange?: (v: number) => void;
  size?: number;
  readOnly?: boolean;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const val = Number(value) || 0;

  const handleClick = (e: React.MouseEvent<HTMLDivElement>, i: number) => {
    if (!onChange || readOnly) return;
    const { left, width } = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - left;
    const half = x < width / 2 ? 0.5 : 1;
    onChange(i - 1 + half);
  };

  const active = (hover ?? val);

  return (
    <div className={`flex items-center gap-[2px] ${readOnly ? "select-none" : "select-none"}`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill =
          active >= i
            ? "#E7006F"
            : active >= i - 0.5
            ? "url(#half)"
            : "none";
        return (
          <div
            key={i}
            onMouseEnter={() => !readOnly && setHover(i)}
            onMouseLeave={() => !readOnly && setHover(null)}
            onClick={(e) => handleClick(e, i)}
            className={readOnly ? "pointer-events-none" : "cursor-pointer"}
            style={{ width: size, height: size }}
          >
            <svg viewBox="0 0 24 24" fill={fill === "url(#half)" ? "url(#half)" : fill} stroke="#E7006F" strokeWidth="1.3">
              <defs>
                <linearGradient id={`half-${i}`}>
                  <stop offset="50%" stopColor="#E7006F" />
                  <stop offset="50%" stopColor="transparent" />
                </linearGradient>
              </defs>
              <path
                d="M12 17.3l6.18 3.7-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        );
      })}
    </div>
  );
}
