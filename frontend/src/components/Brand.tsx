/** Three sheets of paper: the layers of the map. */
export default function Brand({ size = 36 }: { size?: number }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#006e62" />
      <path d="m6 27 14 8 14-8" stroke="white" strokeWidth="2.3" fill="none" />
      <path d="m6 21 14 8 14-8" stroke="white" strokeWidth="2.3" fill="none" />
      <g><path d="M6 15 20 7l14 8-14 8z" fill="#b0f6cf" /><circle cx="20" cy="15" r="3.1" fill="#006e62" /></g>
    </svg>
  )
}
