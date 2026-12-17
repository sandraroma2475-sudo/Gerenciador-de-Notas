/** Logo: uma folha de caderno com margem e um visto. */
export function Logo({ tamanho = 36 }: { readonly tamanho?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={tamanho} height={tamanho} aria-hidden="true" focusable="false">
      <rect x="5" y="5" width="38" height="38" rx="6" fill="var(--superficie)" stroke="var(--tinta)" strokeWidth="3" />
      <line x1="14" y1="5" x2="14" y2="43" stroke="var(--caneta)" strokeWidth="2" />
      <path
        d="M20 25 l6 6 l12 -13"
        fill="none"
        stroke="var(--tinta)"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
