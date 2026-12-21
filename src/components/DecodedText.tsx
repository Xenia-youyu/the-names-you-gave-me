import { decodeText, type DecodeLevel } from '../sensory/codec';
import { cn } from './ui';

interface DecodedTextProps {
  text: string;
  level: DecodeLevel;
  className?: string;
}

/** 动物感官解码：失真词随亲人度逐级还原为人类原词 */
export function DecodedText({ text, level, className }: DecodedTextProps) {
  const decoded = decodeText(text, level);
  return (
    <p className={cn('text-[15px] leading-[1.85] text-fg/95', className)}>
      {decoded.segments.map((segment, index) => {
        if (segment.kind === 'distorted') {
          return (
            <span key={index} className="italic text-muted">
              {segment.text}
            </span>
          );
        }
        if (segment.kind === 'gloss') {
          return (
            <span key={index} className="text-foot">
              {segment.text}
            </span>
          );
        }
        return <span key={index}>{segment.text}</span>;
      })}
    </p>
  );
}

/** 底部铅字等宽「人类真相注脚」 */
export function Footnote({ text }: { text: string }) {
  return (
    <p className="mt-4 border-l-2 border-line-strong pl-3.5 font-mono text-xs leading-6 text-foot">
      {text}
    </p>
  );
}
