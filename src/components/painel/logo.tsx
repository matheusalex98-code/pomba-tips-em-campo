/** Logo PombaTips: POMBA em branco, TIPS em verde, bola, arco e quatro estrelas. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 120" role="img" aria-label="PombaTips" className={className}>
      <text
        x="2"
        y="44"
        fill="var(--color-foreground)"
        fontFamily="Archivo, Arial Black, sans-serif"
        fontWeight="900"
        fontSize="50"
        letterSpacing="-1"
        style={{ fontStretch: "112%" }}
      >
        POMBA
      </text>
      <text
        x="2"
        y="92"
        fill="var(--color-primary)"
        fontFamily="Archivo, Arial Black, sans-serif"
        fontWeight="900"
        fontSize="54"
        letterSpacing="-1"
        style={{ fontStretch: "112%" }}
      >
        TIPS
      </text>
      {/* bola */}
      <g transform="translate(176 66)">
        <circle r="20" fill="var(--color-foreground)" />
        <path d="M0 -8 l7.6 5.5 -2.9 9 h-9.4 l-2.9 -9z" fill="var(--color-background)" />
        <path
          d="M0 -8 V-20 M7.6 -2.5 L19 -6 M4.7 6.5 L11.8 16 M-4.7 6.5 L-11.8 16 M-7.6 -2.5 L-19 -6"
          stroke="var(--color-background)"
          strokeWidth="2.4"
        />
      </g>
      {/* arco */}
      <path d="M140 100 Q182 114 200 76" stroke="var(--color-primary)" strokeWidth="7" fill="none" strokeLinecap="round" />
      {/* estrelas */}
      <g fill="var(--color-primary)">
        {[10, 34, 58, 82].map((x) => (
          <path
            key={x}
            transform={`translate(${x} 108) scale(0.85)`}
            d="M0 -10 L2.9 -3.1 L10 -3.1 L4.3 1.4 L6.4 8.6 L0 4.2 L-6.4 8.6 L-4.3 1.4 L-10 -3.1 L-2.9 -3.1Z"
          />
        ))}
      </g>
    </svg>
  );
}
