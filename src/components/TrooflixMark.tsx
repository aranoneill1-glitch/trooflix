/**
 * Trooflix mark - a hand-sketched white "T" with a red play button tucked
 * under its right arm so the pair reads as an "F".
 */
export default function TrooflixMark({
  size = 26,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Trooflix"
    >
      <g transform="rotate(-2 12 12)">
        {/* crossbar - sketchy double stroke */}
        <path d="M5.2 5.6C9 4.7 15 4.9 18.9 5.4" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M6 6.6C9.6 6 14.4 6 18.2 6.3" stroke="#fff" strokeOpacity="0.4" strokeWidth="1" strokeLinecap="round" />

        {/* stem */}
        <path d="M12.3 5.1C11.9 11.4 12.5 17.4 12.1 21.3" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M11.4 5.8C11.3 11 11.8 17 11.5 20.6" stroke="#fff" strokeOpacity="0.38" strokeWidth="1" strokeLinecap="round" />

        {/* play button = the middle arm of the F */}
        <path d="M13.2 11.6L18.7 15.1L13.2 18.7Z" fill="#E53945" stroke="#E53945" strokeWidth="0.9" strokeLinejoin="round" />
        <path d="M13.9 12.5L17.7 15.1L13.9 17.8" stroke="#ff9aa0" strokeOpacity="0.55" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
