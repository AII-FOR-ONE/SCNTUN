"use client";
import { flushSync } from "react-dom";

export function toggleSky(
  dark: boolean,
  theme: string,
  apply: (v: boolean) => void,
) {
  const commit = () => {
    localStorage.mode = dark ? "dark" : "light";
    flushSync(() => apply(dark));
  };
  if (
    theme === "mourning" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    commit();
    return;
  }
  const html = document.documentElement;
  if (html.classList.contains("changing-sky")) return;
  html.classList.add("changing-sky");
  const fog = document.createElement("div");
  fog.setAttribute("aria-hidden", "true");
  fog.className = "mist";
  document.body.appendChild(fog);
  const finish = () => {
    html.classList.remove("changing-sky");
    fog.remove();
  };
  if (document.startViewTransition) {
    const transition = document.startViewTransition(commit);
    transition.finished.finally(finish);
  } else {
    fog.classList.add("fallback");
    setTimeout(commit, 460);
    setTimeout(finish, 1100);
  }
}
function Bowl({ other = false }) {
  return (
    <svg className={"bowl " + (other ? "other" : "")} viewBox="0 0 260 180">
      <g className="water">
        <path
          d="M18 127C21 104 6 85 4 77Q3 63 15 76L36 103Q12 48 34 52Q43 52 45 77C52 104 59 107 67 83Q94 -3 170 30C98 20 105 99 71 125"
          fill="#42d6ff"
          stroke="#bcffff"
          strokeWidth="3"
        />
        <path
          d="M53 123Q119 24 222 94Q130 49 86 130"
          fill="#6ce8ff"
          stroke="#e0feff"
          strokeWidth="4"
        />
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse
            key={i}
            className="drop-water"
            cx={25 + i * 18}
            cy={20 + ((i * 31) % 76)}
            rx={3 + (i % 3)}
            ry={5 + (i % 3)}
            fill="#a0f4ff"
            stroke="white"
            style={{ animationDelay: -i * 0.27 + "s" }}
          />
        ))}
      </g>
      <path
        d="M4 117 Q52 132 106 117 Q102 164 55 164 Q8 164 4 117"
        fill="url(#silver)"
        stroke="#dafaff"
        strokeWidth="2"
      />
      <path
        d="M10 132 Q53 147 100 132 M27 155 Q55 164 83 155"
        stroke="#3a87bc"
        strokeWidth="2"
        fill="none"
      />
      <ellipse
        cx="55"
        cy="117"
        rx="52"
        ry="10"
        fill="#40c8fa"
        stroke="#d4faff"
        strokeWidth="5"
      />
      {Array.from({ length: 5 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${24 + 15 * i} ${142 + 4 - Math.abs(i - 2) * 2})`}
          d="M-6 0L0 -6L6 0L0 6Z"
          fill="#296097"
          stroke="white"
        />
      ))}
      <g transform="translate(92 122)">
        {[0, 72, 144, 216, 288].map((n) => (
          <ellipse
            key={n}
            cy="-11"
            rx="8"
            ry="13"
            fill="#fff5ef"
            transform={"rotate(" + n + ")"}
          />
        ))}
        <circle r="7" fill="#ffb52a" />
      </g>
    </svg>
  );
}
export function Sky({
  theme,
  dark,
  compact = false,
}: {
  theme: string;
  dark: boolean;
  compact?: boolean;
}) {
  if (theme === "mourning") return null;
  const night = dark || theme === "loykrathong";
  return (
    <div
      aria-hidden="true"
      className={
        "atmosphere " + (night ? "night" : "day") + (compact ? " compact" : "")
      }
    >
      {night && (
        <div className="stars">
          {Array.from({ length: 68 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 43.17) % 99) + "%",
                top: ((i * 23.514 + i * i * 0.613) % 94) + "%",
                width: i % 6 === 0 ? 7 : 2,
                height: i % 6 === 0 ? 7 : 2,
                animationDelay: -i * 0.61 + "s",
              }}
            />
          ))}
          {[20, 50, 80].map((left, i) => (
            <b
              key={left}
              style={{ left: left + "%", animationDelay: -3.25 * i + "s" }}
            />
          ))}
        </div>
      )}
      <svg className="orb" viewBox="0 0 340 186">
        <defs>
          <radialGradient id="lunar" cx=".3" cy=".25" r=".84">
            <stop stopColor="#fffef5" />
            <stop offset=".7" stopColor="#e4ecff" />
            <stop offset="1" stopColor="#9db9fa" />
          </radialGradient>
          <radialGradient id="solar" cx=".4" cy=".28" r=".75">
            <stop stopColor="#fffad0" />
            <stop offset=".58" stopColor="#ffdd78" />
            <stop offset="1" stopColor="#ff9f35" />
          </radialGradient>
          <linearGradient id="cloud" x2="0" y2="1">
            <stop stopColor={night ? "#bacaf2" : "#fff"} />
            <stop
              offset="1"
              stopColor={night ? "#6987ca" : "#b1dcff"}
              stopOpacity=".45"
            />
          </linearGradient>
          <linearGradient id="silver">
            <stop stopColor="#4988c0" />
            <stop offset=".4" stopColor="#efffff" />
            <stop offset="1" stopColor="#74b9ee" />
          </linearGradient>
          <path
            id="fluff"
            d="M0 41Q-3 25 22 24C30 0 66 -6 80 22C96 13 109 25 113 32Q134 33 137 43Q71 51 0 41"
            fill="url(#cloud)"
          />
        </defs>
        <g transform="translate(189 86)">
          <circle r="72" fill={night ? "#adbfff" : "#fff4b4"} opacity=".12" />
          <circle r="59" fill={night ? "#caddff" : "#ffd775"} opacity=".17" />
          {!night && (
            <g className="rays">
              {Array.from({ length: 16 }, (_, i) => (
                <path
                  key={i}
                  transform={"rotate(" + i * 22.5 + ")"}
                  d="M0 -59V-71"
                  stroke="#fff0ac"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
              ))}
            </g>
          )}
          <circle
            className="celestial"
            r="49"
            fill={night ? "url(#lunar)" : "url(#solar)"}
          />
          {night && (
            <g fill="#91a6d5" opacity=".38">
              <circle cx="19" cy="22" r="12" />
              <circle cx="-28" cy="13" r="7" />
              <circle cx="25" cy="-18" r="8" />
              <circle cx="-14" cy="29" r="4" />
              <circle cx="7" cy="-29" r="4" />
            </g>
          )}
        </g>
        <g className="cloud-bank">
          <use
            href="#fluff"
            transform="translate(23 78) scale(.77)"
            opacity=".75"
          />
          <use href="#fluff" transform="translate(189 86) scale(1.02)" />
        </g>
        <g className="cloud-bank near">
          <use href="#fluff" transform="translate(74 108) scale(1.05)" />
          <use
            href="#fluff"
            transform="translate(247 44) scale(.58)"
            opacity=".6"
          />
        </g>
      </svg>
      {theme === "songkran" && (
        <>
          <Bowl />
          <Bowl other />
        </>
      )}
      {theme === "loykrathong" &&
        [9, 28, 64, 83, 95].map((x, i) => (
          <span
            key={x}
            className="lantern"
            style={{ left: x + "%", animationDelay: -i * 3 + "s" }}
          />
        ))}
    </div>
  );
}
