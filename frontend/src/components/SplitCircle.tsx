export function SplitCircle({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path d="M11 2a10 10 0 0 0 0 20Z" fill="rgb(var(--aubergine))" />
      <path d="M13 2a10 10 0 0 1 0 20Z" fill="rgb(var(--pear))" />
    </svg>
  );
}
