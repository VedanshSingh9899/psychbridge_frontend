export default function BlossomAccents() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Top-right delicate cherry blossom branch */}
      <svg
        viewBox="0 0 260 220"
        fill="none"
        className="absolute -top-6 -right-8 w-52 sm:w-72 opacity-55"
      >
        <path
          d="M258 26 C210 42, 168 62, 118 96 C92 114, 72 132, 48 156"
          stroke="#A88799"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M174 61 C156 44, 134 38, 108 36"
          stroke="#B596A7"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M136 85 C132 112, 128 134, 116 160"
          stroke="#B596A7"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Blossom cluster 1 */}
        <g transform="translate(114 38)">
          <circle cx="0" cy="-7" r="6" fill="#F8CCD9" />
          <circle cx="6.5" cy="-2" r="6" fill="#F4B6C9" />
          <circle cx="4" cy="5.5" r="6" fill="#F9D5DF" />
          <circle cx="-4" cy="5.5" r="6" fill="#F4B6C9" />
          <circle cx="-6.5" cy="-2" r="6" fill="#F8CCD9" />
          <circle cx="0" cy="0" r="3" fill="#E89CB3" />
        </g>
        {/* Blossom cluster 2 */}
        <g transform="translate(162 66) scale(0.9)">
          <circle cx="0" cy="-7" r="6" fill="#FADCE5" />
          <circle cx="6.5" cy="-2" r="6" fill="#F3BACB" />
          <circle cx="4" cy="5.5" r="6" fill="#EFE0F7" />
          <circle cx="-4" cy="5.5" r="6" fill="#F3BACB" />
          <circle cx="-6.5" cy="-2" r="6" fill="#FADCE5" />
          <circle cx="0" cy="0" r="2.8" fill="#D47F9B" />
        </g>
        {/* Blossom cluster 3 */}
        <g transform="translate(98 110) scale(0.85)">
          <circle cx="0" cy="-7" r="6" fill="#F8CCD9" />
          <circle cx="6.5" cy="-2" r="6" fill="#EBDDF8" />
          <circle cx="4" cy="5.5" r="6" fill="#F4B6C9" />
          <circle cx="-4" cy="5.5" r="6" fill="#F9D5DF" />
          <circle cx="-6.5" cy="-2" r="6" fill="#F4B6C9" />
          <circle cx="0" cy="0" r="2.8" fill="#D47F9B" />
        </g>
        {/* Small drifting buds */}
        <ellipse cx="64" cy="84" rx="5.5" ry="3.2" transform="rotate(-28 64 84)" fill="#F4B6C9" className="blossom-float-slow" />
        <ellipse cx="188" cy="128" rx="4.5" ry="2.6" transform="rotate(34 188 128)" fill="#E6D2F5" className="blossom-float-alt" />
        <ellipse cx="44" cy="148" rx="5" ry="3" transform="rotate(-14 44 148)" fill="#F9D5DF" className="blossom-float-slow" />
      </svg>

      {/* Bottom-left soft drifting petals */}
      <svg
        viewBox="0 0 220 180"
        fill="none"
        className="absolute bottom-0 left-0 w-44 sm:w-64 opacity-50"
      >
        <path
          d="M-12 162 C26 146, 56 128, 86 98"
          stroke="#B596A7"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <g transform="translate(46 132) scale(0.9)">
          <circle cx="0" cy="-7" r="6" fill="#F9D5DF" />
          <circle cx="6.5" cy="-2" r="6" fill="#EFE0F7" />
          <circle cx="4" cy="5.5" r="6" fill="#F4B6C9" />
          <circle cx="-4" cy="5.5" r="6" fill="#F8CCD9" />
          <circle cx="-6.5" cy="-2" r="6" fill="#F4B6C9" />
          <circle cx="0" cy="0" r="2.8" fill="#D47F9B" />
        </g>
        <ellipse cx="98" cy="118" rx="5.5" ry="3" transform="rotate(24 98 118)" fill="#F4B6C9" className="blossom-float-alt" />
        <ellipse cx="128" cy="146" rx="4.5" ry="2.5" transform="rotate(-22 128 146)" fill="#E5D5F5" className="blossom-float-slow" />
      </svg>
    </div>
  )
}
