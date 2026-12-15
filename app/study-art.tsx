export function StudyArt() {
  return (
    <svg
      className="study-art"
      aria-hidden="true"
      viewBox="0 0 600 400"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern
          id="ruled"
          width="26"
          height="26"
          patternUnits="userSpaceOnUse"
        >
          <path d="M26 0H0V26" fill="none" stroke="#88a9dc" strokeWidth="1.2" />
        </pattern>
      </defs>
      <rect width="600" height="400" fill="#1945b0" />
      <circle cx="393" cy="198" r="191" fill="#2355cf" />
      <circle
        cx="393"
        cy="198"
        r="150"
        fill="none"
        stroke="#7293ef"
        strokeDasharray="3 9"
        strokeWidth="3"
      />
      <g transform="rotate(-12 300 200)">
        <rect x="158" y="55" width="282" height="350" rx="19" fill="#102766" />
        <rect x="148" y="40" width="282" height="350" rx="15" fill="#f8f9ff" />
        <rect
          x="148"
          y="40"
          width="282"
          height="350"
          rx="15"
          fill="url(#ruled)"
        />
        <path d="M190 40V390" stroke="#fd7292" strokeWidth="2" />
        {Array.from({ length: 11 }, (_, i) => (
          <g key={i} transform={"translate(161 " + (66 + i * 29) + ")"}>
            <circle r="6" fill="#192e70" />
            <path
              d="M-25 0H0"
              stroke="#c3d5fa"
              strokeWidth="7"
              strokeLinecap="round"
            />
          </g>
        ))}
        <text
          x="294"
          y="209"
          fill="#123a99"
          fontWeight="bold"
          fontSize="111"
          textAnchor="middle"
        >
          4.0
        </text>
        <path
          d="M214 224Q305 215 376 229"
          strokeWidth="8"
          strokeLinecap="round"
          stroke="#f8b733"
          fill="none"
        />
      </g>
      <g transform="translate(471 51) rotate(24)">
        <rect width="35" height="180" rx="6" fill="#ffca4a" />
        <rect width="10" height="180" x="20" fill="#f29f33" />
        <path d="M0 178H35L17 225Z" fill="#ffe6bc" />
        <path d="M10 206H24L17 225Z" fill="#102766" />
        <rect width="35" height="24" fill="#ff8099" rx="6" />
        <rect y="22" width="35" height="14" fill="white" />
      </g>
      {[
        [82, 148],
        [536, 221],
        [379, 42],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={"translate(" + x + " " + y + ")"}
          d="M0-23Q2-3 19 0Q2 3 0 23Q-2 3-19 0Q-2-3 0-23"
          fill="#ffd568"
        />
      ))}
    </svg>
  );
}
