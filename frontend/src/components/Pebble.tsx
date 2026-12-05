import { useId } from 'react';

export function Pebble({
  className = 'h-8 w-8',
  label = 'Halfstep pebble',
}: {
  className?: string;
  label?: string;
}) {
  const raw = useId();
  const id = `pebble-${raw.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={label}>
      <defs>
        <radialGradient id={`${id}-body`} cx="34%" cy="22%" r="85%">
          <stop offset="0%" stopColor="#B7CAB0" />
          <stop offset="45%" stopColor="#7F9B7C" />
          <stop offset="100%" stopColor="#48664F" />
        </radialGradient>
        <linearGradient id={`${id}-cut`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#31503A" />
          <stop offset="100%" stopColor="#223C2B" />
        </linearGradient>
      </defs>

      <ellipse cx="33" cy="60" rx="16" ry="3" fill="#123E36" opacity="0.14" />
      <path
        d="M33 5c15 0 25 12 25 27S47 59 33 59 8 47 8 32 18 5 33 5Z"
        fill={`url(#${id}-body)`}
      />
      <path
        d="M14 43c10 9 28 10 39 1"
        stroke={`url(#${id}-cut)`}
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="26" cy="25" r="2.1" fill="#1E3526" />
      <circle cx="33.5" cy="23.5" r="2.1" fill="#1E3526" />
      <ellipse
        cx="24"
        cy="16"
        rx="7"
        ry="3"
        fill="#FFFFFF"
        opacity="0.18"
        transform="rotate(-22 24 16)"
      />
    </svg>
  );
}
