import { cn } from './ui';

interface AudioToggleProps {
  muted: boolean;
  onToggle: () => void;
  className?: string;
}

export function AudioToggle({ muted, onToggle, className }: AudioToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={muted ? '开启声音' : '静音'}
      aria-pressed={!muted}
      title={muted ? '开启声音' : '静音'}
      className={cn(
        'inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-fg',
        className,
      )}
    >
      <svg
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M4 9v6h3l5 4V5L7 9H4z" />
        {muted ? <path d="M16 9l5 6M21 9l-5 6" /> : <path d="M16 8.5a4 4 0 010 7M19 6a8 8 0 010 12" />}
      </svg>
      <span>{muted ? '静音' : '声音开'}</span>
    </button>
  );
}
