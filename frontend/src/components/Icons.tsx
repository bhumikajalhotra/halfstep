type IconProps = { className?: string };

const base = 'none';

export const CheckIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill={base}
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

export const ChevronLeft = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill={base}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m15 18-6-6 6-6" />
  </svg>
);

export const ChevronRight = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill={base}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m9 18 6-6-6-6" />
  </svg>
);

export const XIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill={base}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

export const ArrowRight = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill={base}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>
);

export const RefreshIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill={base}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M21 12a9 9 0 1 1-2.6-6.4" />
    <path d="M21 3v6h-6" />
  </svg>
);

export const FlagIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill={base}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1Z" />
    <path d="M4 22v-7" />
  </svg>
);
