// The same vector artwork is used on the shelf and the first page.
const palettes = {
  solar: ["#123576", "#8ed9ee", "#ffcb47"],
  med: ["#9a263e", "#f29c88", "#ffdfb1"],
  code: ["#0b4844", "#75cfb5", "#e1fc87"],
  stage: ["#412069", "#bf9cfc", "#ff9268"],
  leaf: ["#074734", "#c5e86d", "#ffa87a"],
  arch: ["#9c401d", "#f5b67b", "#fff0bc"],
  care: ["#23387a", "#a8c8ef", "#ff9899"],
  globe: ["#352762", "#bdb5ff", "#fdc55b"],
  route: ["#093c65", "#81d4e9", "#ffd569"],
  hotel: ["#7e2944", "#ffa991", "#fee19c"],
  sport: ["#163f35", "#6dc38f", "#f8da66"],
  book: ["#304279", "#95bbfc", "#ffbc60"],
  map: ["#684325", "#c6d879", "#fcb976"],
  cube: ["#24306b", "#9ba7f7", "#fd996e"],
  heart: ["#6f275f", "#e699cd", "#ffd2a0"],
  sun: ["#00596d", "#8ae2e4", "#ffbe67"],
};
export function palette(art) {
  return palettes[art] || palettes.solar;
}
const ticks = Array.from({ length: 12 }, (_, i) => i);
function Art({ art, ink, light, pop }) {
  const paper = "#fffbec";
  switch (art) {
    case "solar":
      return (
        <>
          <circle cx="206" cy="102" r="77" fill={pop} />
          <path fill={light} d="M0 146 Q70 60 170 141 L300 94V260H0Z" />
          <path fill={paper} d="M0 186Q95 130 181 169T300 150V260H0Z" />
          <g
            transform="translate(67 119) skewX(-24)"
            stroke={light}
            strokeWidth="2"
            fill={ink}
          >
            {ticks.map((i) => (
              <rect
                key={i}
                x={(i % 4) * 50}
                y={Math.floor(i / 4) * 30}
                width="50"
                height="30"
              />
            ))}
          </g>
          <path d="M119 207V244M197 207V244" stroke={ink} strokeWidth="9" />
        </>
      );
    case "med":
    case "care":
    case "heart":
      return (
        <>
          <circle cx="150" cy="133" r="108" fill={light} />
          {art === "med" ? (
            <path
              fill={paper}
              d="M119 46h62v54h55v62h-55v54h-62v-54H64v-62h55Z"
            />
          ) : (
            <path
              fill={pop}
              d="M150 217C-59 88 89 4 150 88C211 4 359 88 150 217Z"
            />
          )}
          {art === "care" ? (
            <g stroke={ink} strokeWidth="9" fill="none">
              <path d="M70 52v58a40 40 0 0 0 80 0V52M110 150v23a47 47 0 0 0 94 0v-22" />
              <circle cx="204" cy="135" r="15" fill={paper} />
            </g>
          ) : (
            <path
              d="M5 137H94L115 106L142 170L166 77L186 137H305"
              fill="none"
              stroke={ink}
              strokeWidth="8"
              strokeLinejoin="round"
            />
          )}
        </>
      );
    case "code":
      return (
        <>
          {ticks.map((i) => (
            <circle
              key={i}
              cx="150"
              cy="134"
              r={28 + i * 11}
              stroke={light}
              opacity=".45"
              fill="none"
            />
          ))}
          <g transform="rotate(-8 150 125)">
            <rect x="55" y="69" width="206" height="148" rx="14" fill={pop} />
            <rect
              x="40"
              y="53"
              width="206"
              height="148"
              rx="14"
              fill={ink}
              stroke={paper}
              strokeWidth="3"
            />
            <path d="M40 83h205" stroke={paper} strokeWidth="3" />
            {[57, 70, 83].map((x) => (
              <circle key={x} cx={x} cy="68" r="4" fill={light} />
            ))}
            <path
              d="M108 114l-30 26 30 26m68-52 30 26-30 26M153 105l-23 70"
              stroke={pop}
              strokeWidth="10"
              fill="none"
            />
          </g>
        </>
      );
    case "stage":
      return (
        <>
          <path fill={light} d="M150 0L14 215H286Z" />
          <ellipse cx="150" cy="215" rx="136" ry="32" fill={paper} />
          <g transform="rotate(-13 120 130)">
            <path
              fill={pop}
              d="M41 62q68 21 135 0v53q0 70-68 87Q41 185 41 115Z"
            />
            <path
              stroke={ink}
              strokeWidth="7"
              d="M62 111q14-18 29 0m32 0q14-18 29 0M80 145q28 32 54 0"
              fill="none"
            />
          </g>
          <g transform="rotate(17 203 140)">
            <path
              fill={ink}
              d="M144 63q59-20 118 0v53q0 64-59 80-59-16-59-80Z"
            />
            <path
              stroke={paper}
              strokeWidth="7"
              d="M159 99q15 14 29 0m29 0q13 14 29 0M179 156q22-27 48 0"
              fill="none"
            />
          </g>
        </>
      );
    case "leaf":
      return (
        <>
          <circle cx="204" cy="74" r="57" fill={pop} />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={"translate(150 " + (98 + 60 * i) + ")"}>
              <path fill={light} d="M0 0Q-93 12-110-77Q-20-80 0 0" />
              <path fill={paper} d="M0 27Q18-49 117-49Q94 37 0 27" />
            </g>
          ))}
          <path stroke={paper} strokeWidth="5" d="M150 255V81" />
        </>
      );
    case "arch":
    case "hotel":
      return (
        <>
          <circle cx="208" cy="79" r="58" fill={pop} />
          <path
            fill={light}
            d="M0 255V106l114-78v227ZM114 255V110l140-29v174Z"
          />
          <path
            fill={paper}
            d="M114 255V28l57 32v195ZM171 146l129-45v154H171Z"
          />
          {[38, 105, 172, 239].map((x) => (
            <path
              key={x}
              fill={ink}
              d={"M" + x + " 250v-66a24 28 0 0 1 48 0v66Z"}
            />
          ))}
          {art === "hotel" && (
            <path d="M0 135H300" stroke={pop} strokeWidth="17" />
          )}
        </>
      );
    case "globe":
    case "sport":
      return (
        <>
          <circle
            cx="150"
            cy="132"
            r="106"
            fill={art === "sport" ? pop : light}
          />
          <g
            transform="rotate(-21 150 132)"
            fill="none"
            stroke={ink}
            strokeWidth="4"
          >
            <ellipse cx="150" cy="132" rx="49" ry="106" />
            <path d="M44 132H256M150 26V238" />
            {art === "globe" ? (
              <>
                <path d="M63 71Q150 104 237 71M63 193Q150 160 237 193" />
                <ellipse
                  cx="150"
                  cy="132"
                  rx="148"
                  ry="36"
                  stroke={pop}
                  transform="rotate(-10 150 132)"
                />
                <circle cx="275" cy="90" r="10" fill={paper} stroke="none" />
              </>
            ) : (
              <path d="M80 52Q146 130 80 212M220 52Q154 130 220 212" />
            )}
          </g>
        </>
      );
    case "route":
    case "map":
      return (
        <>
          <path
            d="M0 76L94 40l100 36 106-36v174l-106 36-100-36-94 36Z"
            fill={light}
          />
          <path d="M94 40l100 36v174L94 214Z" fill={paper} />
          <path
            d="M0 184Q71 107 125 166T300 96"
            fill="none"
            stroke={ink}
            strokeWidth="6"
            strokeDasharray="8 6"
          />
          {[
            ["60", "110"],
            ["214", "54"],
          ].map(([x, y]) => (
            <g key={x} transform={"translate(" + x + " " + y + ")"}>
              <path
                d="M0 75Q-34 39-34 18a34 34 0 0 1 68 0Q34 40 0 75"
                fill={art === "map" ? ink : pop}
              />
              <circle cy="18" r="13" fill={paper} />
            </g>
          ))}
        </>
      );
    case "book":
      return (
        <>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={"translate(150 " + (132 + i * 33) + ")"}>
              <path
                d="M0 0L-128-50V-6L0 44 128-6v-44Z"
                fill={i === 1 ? pop : light}
                stroke={ink}
                strokeWidth="4"
              />
            </g>
          ))}
          <path
            d="M150 136Q112 80 22 83V31Q103 22 150 81Q197 22 278 31V83Q188 80 150 136"
            fill={paper}
          />
        </>
      );
    case "cube":
      return (
        <>
          {[
            [150, 7],
            [82, 117],
            [218, 117],
          ].map(([x, y]) => (
            <g key={x} transform={"translate(" + x + " " + y + ")"}>
              <path fill={light} d="M0 0l64 34-64 34-64-34Z" />
              <path fill={paper} d="M-64 34v68l64 34V68Z" />
              <path fill={pop} d="M64 34v68L0 136V68Z" />
            </g>
          ))}
        </>
      );
    default:
      return (
        <>
          {ticks.map((i) => (
            <ellipse
              key={i}
              cx="150"
              cy="64"
              rx="19"
              ry="53"
              transform={"rotate(" + i * 30 + " 150 130)"}
              fill={i % 2 ? paper : light}
            />
          ))}
          <circle cx="150" cy="130" r="57" fill={pop} />
        </>
      );
  }
}
export default function Cover({ book }) {
  const [ink, light, pop] = palette(book.art);
  return (
    <div
      className="pf-cover"
      role="img"
      aria-label={"ปกพอร์ต " + book.name}
      style={{ background: ink }}
    >
      <div className="pf-imprint">
        <span>SCNTUN</span>
        <span>№ {book.no}</span>
      </div>
      <div className="pf-word">Portfolio</div>
      <div className="pf-subject" style={{ color: pop }}>
        {book.subject}
      </div>
      <svg viewBox="0 0 300 252" aria-hidden="true">
        <Art {...{ art: book.art, ink, light, pop }} />
      </svg>
      <div className="pf-caption">{book.name}</div>
    </div>
  );
}
