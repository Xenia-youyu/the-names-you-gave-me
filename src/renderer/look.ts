import type { EndingType } from '../types';
import type { PetLook } from './pixel';

/** 终局立绘的默认装饰层 */
export function defaultLook(endingType?: EndingType): PetLook {
  if (endingType === 'indoor-natural') return { newCollar: true, whiteBeard: true };
  if (endingType === 'reunited-home') return { newCollar: true };
  if (endingType === 'sanctuary-natural') return { earNotch: true, whiteBeard: true };
  if (endingType === 're-abandoned') return { fadedCollar: true };
  return {};
}
