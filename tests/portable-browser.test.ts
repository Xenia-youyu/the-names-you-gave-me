import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { GameState, LegacyEcho, LifeArchive } from '../src/types';
import type { PortableSnapshot } from '../src/storage/portable';
import { loadArchives, loadChallenges, loadEchoes, loadGame, pushArchive, pushEcho } from '../src/storage/persistence';
import { applySnapshot, buildSnapshot, importSnapshotFile, parseSnapshot } from '../src/storage/portable';
import { CHALLENGES } from '../src/data/challenges';

/**
 * 用内存版 localStorage 模拟浏览器环境，端到端验证「导出 → 改路径/换设备 → 导入」。
 * vitest 每个测试文件独立进程，不会污染其它用例。
 */

class MemoryStorage {
  private map = new Map<string, string>();

  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }

  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  clear(): void {
    this.map.clear();
  }
}

const storage = new MemoryStorage();
const FIRST_BADGE = CHALLENGES[0].id;
const SECOND_BADGE = CHALLENGES[1].id;

function archive(id: string): LifeArchive {
  return {
    id,
    breedId: 'cat-lihua',
    breedName: '中华田园猫',
    species: 'cat',
    provinceName: '北京',
    city: '北京城区',
    urban: 'metro-core',
    bornAt: '2026.1',
    diedAt: '2028.1',
    survivedMonths: 24,
    avgWildLifeMonths: 30,
    endingType: 'stray-natural',
    cause: '冬天',
    names: [],
    months: [],
    siblings: [],
    challenges: [],
    texture: 'frost',
    hex: '#8FA3B5',
    trueName: null,
    epitaph: '它来过。',
    highlights: [],
  };
}

function echo(id: string, name: string): LegacyEcho {
  return {
    id,
    provinceCode: 'BJ',
    city: '北京城区',
    climateZone: 'cold-temperate',
    species: 'cat',
    displayName: name,
    survivedMonths: 24,
    endingType: 'stray-natural',
    boonType: 'warm-shelter',
    epitaph: '它来过。',
  };
}

const runningState = {
  id: 'run-imported',
  breedId: 'dog-tugou',
  phase: 'stray',
  ageMonths: 9,
  stats: { health: 66 },
} as unknown as GameState;

function snapshotWith(overrides: Partial<PortableSnapshot> = {}): PortableSnapshot {
  return {
    format: 'the-names-you-gave-me',
    version: 1,
    exportedAt: new Date().toISOString(),
    archives: [],
    echoes: [],
    challenges: {},
    save: null,
    ...overrides,
  };
}

beforeAll(() => {
  Object.defineProperty(globalThis, 'window', {
    value: { localStorage: storage },
    configurable: true,
    writable: true,
  });
});

afterAll(() => {
  Object.defineProperty(globalThis, 'window', { value: undefined, configurable: true });
});

beforeEach(() => {
  storage.clear();
});

describe('导入功能：浏览器存储端到端', () => {
  it('导出包含本机数据，导入到空环境后完整恢复', async () => {
    pushArchive(archive('life-A'));
    pushEcho(echo('echo-A', '汤圆'));
    // 先在「旧设备」写入数据并导出
    const payload = buildSnapshot();
    expect(payload.archives).toHaveLength(1);
    expect(payload.echoes).toHaveLength(1);

    // 模拟换路径 / 换设备：清空存储
    storage.clear();
    expect(loadArchives()).toEqual([]);

    const file = new File([JSON.stringify(payload)], 'save.json', { type: 'application/json' });
    const result = await importSnapshotFile(file);

    expect(result.archives).toBe(1);
    expect(result.echoes).toBe(1);
    expect(loadArchives().map((item) => item.id)).toEqual(['life-A']);
    expect(loadEchoes().map((item) => item.id)).toEqual(['echo-A']);
  });

  it('重复导入不会产生重复档案或爪印', async () => {
    const file = new File(
      [JSON.stringify(snapshotWith({ archives: [archive('life-A')], echoes: [echo('echo-A', '汤圆')] }))],
      'save.json',
    );
    await importSnapshotFile(file);
    const second = await importSnapshotFile(file);
    expect(second.archives).toBe(1);
    expect(loadArchives()).toHaveLength(1);
    expect(loadEchoes()).toHaveLength(1);
  });

  it('两个存档合并：旧档案保留，新档案追加，徽章只增不减', async () => {
    pushArchive(archive('life-A'));
    pushEcho(echo('echo-A', '汤圆'));

    applySnapshot(
      snapshotWith({
        archives: [archive('life-A'), archive('life-B')],
        echoes: [echo('echo-A', '汤圆'), echo('echo-B', '煤球')],
        challenges: {
          [FIRST_BADGE]: { unlocked: true, unlockedAt: '2026-02-10T00:00:00.000Z' },
          [SECOND_BADGE]: { unlocked: true, unlockedAt: null },
        },
      }),
    );

    const ids = loadArchives().map((item) => item.id);
    expect(ids.sort()).toEqual(['life-A', 'life-B']);
    expect(loadEchoes().map((item) => item.id).sort()).toEqual(['echo-A', 'echo-B']);

    const challenges = loadChallenges();
    expect(challenges[FIRST_BADGE].unlocked).toBe(true);
    expect(challenges[FIRST_BADGE].unlockedAt).toBe('2026-02-10T00:00:00.000Z');
    expect(challenges[SECOND_BADGE].unlocked).toBe(true);
  });

  it('导入的进行中存档只在本地为空时接续，第二次导入不覆盖当前局', async () => {
    const first = await importSnapshotFile(
      new File([JSON.stringify(snapshotWith({ save: runningState }))], 'run.json'),
    );
    expect(first.restoredRun).toBe(true);
    const loaded = loadGame();
    expect(loaded?.id).toBe('run-imported');
    expect(loaded?.ageMonths).toBe(9);

    const second = await importSnapshotFile(
      new File([JSON.stringify(snapshotWith({ save: { ...runningState, id: 'run-other' } }))], 'run2.json'),
    );
    expect(second.restoredRun).toBe(false);
    expect(loadGame()?.id).toBe('run-imported');
  });

  it('类型不符的文件被拒绝，且不写入任何数据', async () => {
    await expect(importSnapshotFile(new File(['{"format":"other","version":1}'], 'bad.json'))).rejects.toThrow(
      '不是《人间曾叫我》的存档文件',
    );
    expect(loadArchives()).toEqual([]);
  });

  it('parseSnapshot 可解析带转录数据的完整文件', () => {
    const parsed = parseSnapshot(
      JSON.stringify(
        snapshotWith({
          archives: [archive('life-X')],
          challenges: { [FIRST_BADGE]: { unlocked: true, unlockedAt: null } },
          save: runningState,
        }),
      ),
    );
    expect(parsed.archives[0].id).toBe('life-X');
    expect(parsed.save?.id).toBe('run-imported');
  });
});
