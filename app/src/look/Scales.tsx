/** The app's own picture, drawn from its icon: a box and a ball on a beam. Only to look at. */
export const Scales = () => (
  <svg class="scales" viewBox="0 0 170 130" aria-hidden="true">
    <path d="M85 66 121 128H49Z" />
    <g transform="rotate(-12 85 60)">
      <rect x="4" y="52" width="162" height="14" rx="7" />
      <rect class="box" x="12" y="8" width="42" height="42" rx="7" />
      <circle cx="140" cy="31" r="19" />
    </g>
  </svg>
);
