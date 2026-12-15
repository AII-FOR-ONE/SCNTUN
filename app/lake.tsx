const petals = ["#ff8fac", "#fff9dc", "#ffb535"];
const leaves = [
  "M0 2Q-14 -11 0 -29Q13 -13 0 2",
  "M0 2L-9 -19L-4 -16L0 -31L5 -16L9 -19Z",
  "M0 2Q-17 -23 -5 -18L0 -27L6 -18Q17 -23 0 2",
];
export function Lotus({
  design: [leaf, flower, light, , ...carving],
}: {
  design: number[];
}) {
  return (
    <svg viewBox="0 0 120 96" aria-hidden="true">
      <ellipse cx="60" cy="82" rx="52" ry="6" fill="#ffc475" opacity=".33" />
      <ellipse
        cx="60"
        cy="82"
        rx="46"
        ry="8"
        stroke="#fff5c0"
        strokeWidth="1"
        fill="none"
        opacity=".6"
      />
      <ellipse cx="60" cy="68" rx="44" ry="12" fill="#095450" />
      {Array.from({ length: 11 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${20 + i * 8} ${68 - Math.sin(i * 0.314) * 6}) rotate(${i * 12 - 60})`}
          d={leaves[leaf]}
          fill="#21966d"
          stroke="#9ad571"
        />
      ))}
      <path d="M22 60Q60 40 98 60L91 73H29Z" fill={petals[flower]} />
      {[-1, 0, 1].map((x) => (
        <g key={x} transform={`translate(${60 + x * 13} ${x ? 10 : 0})`}>
          {(!x || light === 2) && (
            <>
              <path d="M-2 59V26H2V59" fill="#ffe5a0" />
              <circle cy="20" r="16" fill="#ffb72c" opacity=".23" />
              <path
                className="flame"
                d="M0 27Q-9 24 1 9Q8 25 0 27"
                fill={light === 1 ? "#ffeaf4" : "#fff7af"}
              />
            </>
          )}
        </g>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <g
          key={i}
          transform={`translate(${21 + i * 9.8} ${59 + Math.sin(i * 0.393) * 8})`}
        >
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse
              key={a}
              transform={"rotate(" + a + ")"}
              cy="-4"
              rx="4"
              ry="5"
              fill={petals[flower]}
              stroke="#ab53212b"
            />
          ))}
          <circle r="3.5" fill="#e77222" />
        </g>
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${29 + i * 10.4} ${74 + Math.sin(i * 0.524) * 5}) rotate(${i * 19 - 57}) scale(.83)`}
          d={leaves[carving[i] ?? leaf]}
          fill={i % 2 ? "#189864" : "#086951"}
          stroke="#bfe974"
        />
      ))}
    </svg>
  );
}
export function LakeScene() {
  return (
    <svg
      className="shore"
      viewBox="0 0 1000 540"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dusk" x2="0" y2="1">
          <stop stopColor="#080d36" />
          <stop offset=".43" stopColor="#493b87" />
          <stop offset=".8" stopColor="#cd6385" />
          <stop offset="1" stopColor="#ffbf84" />
        </linearGradient>
        <linearGradient id="water-sky" x2="0" y2="1">
          <stop stopColor="#805894" />
          <stop offset=".22" stopColor="#344581" />
          <stop offset=".62" stopColor="#132954" />
          <stop offset="1" stopColor="#071634" />
        </linearGradient>
        <radialGradient id="halo">
          <stop stopColor="#fffde6" />
          <stop offset="1" stopColor="#ffe6e6" stopOpacity="0" />
        </radialGradient>
        <pattern
          id="windows"
          width="24"
          height="23"
          patternUnits="userSpaceOnUse"
        >
          <path fill="#ffe0a1" d="M1 3h18v13H1Z" />
          <path stroke="#735679" strokeWidth="2" d="M10 3v14" />
          <path stroke="#edb2a5" strokeWidth="3" d="M0 20h24" />
        </pattern>
        <g id="bank">
          {Array.from({ length: 33 }, (_, i) => (
            <path
              key={i}
              transform={`translate(${i * 32} 240) scale(1 ${0.3 + ((i * 17) % 11) / 10})`}
              fill="#433057"
              d="M-20 0V-45L0 -57L20 -45V0Z"
            />
          ))}
          {Array.from({ length: 43 }, (_, i) => (
            <g
              key={i}
              transform={`translate(${i * 24} 243) scale(${0.45 + ((i * 11) % 7) / 8})`}
            >
              <path d="M-5 6L0 -60L6 6" fill="#171d40" />
              <path
                fill={i % 2 ? "#162348" : "#222653"}
                d="M0 -9Q-36 -8 -28 -40Q-29 -71 -4 -70Q15 -92 27 -52Q54 -24 16 -20Z"
              />
            </g>
          ))}
          <g transform="translate(305 131)">
            <path d="M0 100V26L25 10H249L275 26V100" fill="#bf7476" />
            <path
              d="M-10 29L25 6H249L286 29Z"
              fill="#8e3348"
              stroke="#efa98a"
              strokeWidth="4"
            />
            <path d="M6 33H268V101H6Z" fill="url(#windows)" />
            <path d="M98 110V24L137 -9L176 24V110Z" fill="#efaf8d" />
            <path
              d="M88 28Q112 16 137 -17Q159 15 187 28L137 5Z"
              fill="#831e46"
              stroke="#ffdc86"
              strokeWidth="4"
            />
            <path d="M108 105V43H166V105Z" fill="#463661" />
            <path d="M114 105V50H160V105" fill="url(#windows)" />
            <circle cx="137" cy="23" r="10" fill="#fff2bb" />
            <path d="M130 28L137 14L144 28Z" fill="#8869aa" />
            <rect x="78" y="73" width="118" height="19" rx="3" fill="#162346" />
            <text
              x="137"
              y="87"
              fontSize="12"
              fill="#ffedb2"
              textAnchor="middle"
            >
              เตรียมอุดมศึกษาน้อมเกล้า
            </text>
          </g>
          <path d="M0 226Q244 238 490 232T1000 219V250H0Z" fill="#101b3b" />
          {Array.from({ length: 32 }, (_, i) => (
            <g
              key={i}
              transform={`translate(${i * 32} ${234 + Math.sin(i * 0.16) * 6})`}
            >
              <circle r="12" fill="url(#halo)" opacity=".44" />
              <circle r="2.5" fill="#ffe6a9" />
            </g>
          ))}
        </g>
      </defs>
      <path d="M0 0H1000V250H0Z" fill="url(#dusk)" />
      {Array.from({ length: 90 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 313) % 997}
          cy={(i * i * 29) % 159}
          r={i % 5 ? 0.75 : 1.5}
          fill="#fff7db"
          opacity={0.3 + (i % 7) * 0.1}
        />
      ))}
      <circle cx="642" cy="94" r="88" fill="url(#halo)" opacity=".5" />
      <circle cx="642" cy="94" r="34" fill="#fff9d9" />
      {[60, 170, 250, 327, 396, 512, 561, 727, 800, 851, 933].map((x, i) => (
        <g
          key={x}
          transform={`translate(${x} ${38 + ((i * 41) % 103)}) scale(${0.4 + (i % 3) * 0.25})`}
        >
          <g className="sky-lamp" style={{ animationDelay: -i + "s" }}>
            <circle r="31" fill="url(#halo)" opacity=".5" />
            <rect x="-8" y="-13" width="16" height="24" rx="5" fill="#ffa653" />
            <ellipse cy="10" rx="7" ry="3" fill="#fff2ad" />
          </g>
        </g>
      ))}
      <use href="#bank" />
      <rect y="250" width="1000" height="290" fill="url(#water-sky)" />
      <use
        href="#bank"
        transform="translate(0 387.5) scale(1 -.55)"
        opacity=".35"
      />
      {Array.from({ length: 195 }, (_, i) => (
        <path
          key={i}
          stroke={i % 4 ? "#c599dd" : "#aecfff"}
          opacity={0.12 + (i % 5) * 0.04}
          strokeLinecap="round"
          strokeWidth={1 + (i % 3) * 0.52}
          d={`M${(i * 481) % 999} ${252 + ((i * 31) % 286)}h${5 + ((i * 11) % 49)}`}
        />
      ))}
      {Array.from({ length: 55 }, (_, i) => (
        <path
          key={i}
          stroke="#fff2b3"
          strokeWidth="3"
          opacity={0.7 - i * 0.012}
          strokeLinecap="round"
          d={`M${621 + Math.cos(i * 17) * (10 + i * 0.55)} ${253 + i * 5.2}h${12 + ((i * 13) % 55)}`}
        />
      ))}
    </svg>
  );
}
