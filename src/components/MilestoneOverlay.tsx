import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Button } from './ui';

export function MilestoneOverlay({ text, onContinue }: { text: string; onContinue: () => void }) {
  const trapTab = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Tab') event.preventDefault();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/90 px-6 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="milestone-title"
        onKeyDown={trapTab}
        className="fade-up w-full max-w-md border-y border-line py-10 text-center"
      >
        <p className="mb-5 font-mono text-[11px] tracking-[0.28em] text-foot">静默自省</p>
        <h2 id="milestone-title" className="font-serif text-xl font-normal leading-9 text-fg">
          {text}
        </h2>
        <Button className="mt-8 px-8" autoFocus onClick={onContinue}>
          继续生存
        </Button>
      </div>
    </div>
  );
}
