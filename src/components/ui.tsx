import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

type ButtonVariant = 'primary' | 'ghost' | 'quiet';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  block?: boolean;
  children: ReactNode;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-amber text-[#18110C] hover:bg-[#E58A66] active:translate-y-px active:scale-[0.99] border border-transparent font-medium',
  ghost:
    'bg-transparent text-fg hover:bg-well hover:border-line-strong active:translate-y-px border border-line-strong/80',
  quiet: 'bg-transparent text-muted hover:text-fg active:translate-y-px border border-transparent',
};

export function Button({ variant = 'primary', block, className, children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        'inline-flex min-h-[44px] items-center justify-center rounded-md px-4 py-2.5 text-sm tracking-wide transition-[background-color,border-color,color,transform] duration-150 disabled:cursor-not-allowed disabled:opacity-40',
        VARIANTS[variant],
        block && 'w-full',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Chip({
  children,
  tone = 'muted',
  className,
  title,
}: {
  children: ReactNode;
  tone?: 'muted' | 'amber' | 'gold' | 'danger';
  className?: string;
  /** 悬停查看完整语义（紧凑标签时保留全称） */
  title?: string;
}) {
  const tones = {
    muted: 'border-line bg-well/60 text-muted',
    amber: 'border-amber/40 bg-amber/[0.08] text-amber',
    gold: 'border-gold/40 bg-gold/[0.08] text-gold',
    danger: 'border-danger/45 bg-danger/[0.09] text-danger',
  } as const;
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[11px] leading-4 tracking-wide',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('font-mono text-[11px] tracking-[0.16em] text-foot', className)}>{children}</p>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('card-surface p-4 sm:p-5', className)}>{children}</div>;
}
