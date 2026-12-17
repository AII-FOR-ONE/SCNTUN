// A small, decorative view of the courtyard from the main gate.
export function SchoolSkyline() {
  return (
    <svg className="school-skyline" viewBox="0 0 480 150" aria-hidden="true">
      <defs>
        <g id="pf-tree">
          <ellipse cy="-16" rx="10" ry="17" fill="currentColor" />
          <path
            d="M0 -16V5M0 -6l-5 -5M0 -11l4 -4"
            fill="none"
            stroke="var(--branch)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
        <pattern
          id="pf-floor"
          width="18"
          height="14"
          patternUnits="userSpaceOnUse"
        >
          <path fill="var(--wall)" d="M0 0h18v14H0z" />
          <path fill="var(--window)" d="M2 2h14v7H2z" />
          <path fill="var(--ledge)" d="M0 11h18v3H0z" />
        </pattern>
      </defs>
      <g fill="var(--cloud)">
        <path d="M97 84q0-9 14-9a20 20 0 0139-2q20-5 22 11z" />
        <path d="M340 51q1-9 15-9a15 15 0 0129 1q12-2 12 8z" />
      </g>
      <path
        fill="var(--hill)"
        d="M0 138q84-6 133-30T237 95q34 8 82-5t87 4q28 23 74 44Z"
      />
      <path
        fill="var(--wood)"
        d="M40 138q64-4 106-22t71 3q55 14 112-5t79 2l57 22Z"
      />
      <g className="skyline-school">
        <path d="M265 57V13" stroke="var(--branch)" strokeWidth="2" />
        <path fill="#db4a5b" d="M266 14q7-4 14-1t16 0v17q-9 3-16 0t-14 1Z" />
        <path
          fill="none"
          stroke="white"
          strokeWidth="11"
          d="M266 22q7-4 14-1t16 0"
        />
        <path
          fill="none"
          stroke="#304982"
          strokeWidth="6"
          d="M266 22q7-4 14-1t16 0"
        />
        <path fill="url(#pf-floor)" d="M162 56h206v80H162z" />
        <path fill="var(--roof)" d="M149 56l12-12h207l12 12Z" />
        <path fill="var(--ledge)" d="M151 56h228v4H151z" />
        {[139, 335].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path fill="var(--ledge)" d="M0 65h56v71H0z" />
            <path fill="url(#pf-floor)" d="M6 65h44v71H6z" />
            <path fill="var(--roof)" d="M-6 68 28 46 62 68Z" />
            <path fill="var(--wall)" d="M2 68 28 52 54 68Z" />
            <circle cx="28" cy="61" r="3" fill="var(--window)" />
          </g>
        ))}
        <path fill="var(--wall)" d="M249 134V49l16-12 16 12v85Z" />
        <path fill="var(--window)" d="M261 68h8v58h-8z" />
        <path fill="#e6ac46" d="m265 45 6 10-6 7-6-7z" />
        <path fill="var(--ledge)" d="M239 137v-13h6v-6h40v6h6v13z" />
        <path fill="var(--window)" d="M253 126h24v11h-24z" />
      </g>
      {[80, 103, 123, 150, 181, 199, 222, 308, 330, 363, 389, 411, 432].map(
        (x, i) => (
          <use
            key={x}
            href="#pf-tree"
            transform={`translate(${x} 132) scale(${[0.8, 1.14, 1.6, 1, 0.6][i % 5]})`}
            color={i % 2 ? "var(--pine)" : "var(--leaf)"}
          />
        ),
      )}
      <path d="M33 137q150-5 207-2t225 2q-193 10-432 0" fill="var(--wood)" />
      <g className="skyline-flight">
        <path
          d="M4 111C95 66 31 34 34 65S77 61 107 36"
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 5"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <g className="skyline-plane">
          <path fill="currentColor" d="m94 20 48-13-27 39-3-18Z" />
          <path fill="var(--hill)" d="m109 27 33-20-27 27v12Z" />
          <path fill="currentColor" d="m115 34 27-27-20 30Z" />
        </g>
      </g>
    </svg>
  );
}
