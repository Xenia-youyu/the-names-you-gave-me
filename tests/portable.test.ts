import { describe, expect, it } from 'vitest';
import type { LegacyEcho, LifeArchive } from '../src/types';
import {
  applySnapshot,
  buildSnapshot,
  importSnapshotFile,
  parseSnapshot,
  snapshotToJSON,
  type PortableSnapshot,
} from '../src/storage/portable';

const archive: LifeArchive = {
  id: 'life-1',
  breedId: 'cat-lihua',
  breedName: '中华田园猫',
  species: 'cat',
  provinceName: '北京',
  city: '北京城区',
  urban: 'metro-core',
  bornAt: '2026.5',
  diedAt: '2028.6',
  survivedMonths: 25,
  avgWildLifeMonths: 30,
  endingType: 'stray-natural',
  cause: '一个寒冷的夜里，你没有再醒来',
  names: [],
  months: [],
  siblings: [],
  challenges: [],
  texture: 'frost',
  hex: '#8FA3B5',
  trueName: null,
  epitaph: '它来过。',
  highlights: ['第一场雪'],
};

const echo: LegacyEcho = {
  id: 'echo-1',
  provinceCode: 'BJ',
  city: '北京城区',
  climateZone: 'cold-temperate',
  species: 'cat',
  displayName: '汤圆',
  survivedMonths: 25,
  endingType: 'stray-natural',
  boonType: 'warm-shelter',
  epitaph: '它来过。',
};

function makeSnapshot(overrides: Partial<PortableSnapshot> = {}): PortableSnapshot {
  return {
    format: 'the-names-you-gave-me',
    version: 1,
    exportedAt: '2026-12-13T00:00:00.000Z',
    archives: [archive],
    echoes: [echo],
    challenges: {
      'spring-festival': { unlocked: true, unlockedAt: '2026-02-10T00:00:00.000Z' },
    },
    save: null,
    ...overrides,
  };
}

describe('便携存档：解析与校验', () => {
  it('导出 → 序列化 → 解析后数据保持一致', () => {
    const raw = snapshotToJSON(makeSnapshot());
    const parsed = parseSnapshot(raw);
    expect(parsed.archives).toHaveLength(1);
    expect(parsed.archives[0].id).toBe('life-1');
    expect(parsed.echoes[0].displayName).toBe('汤圆');
    expect(parsed.challenges['spring-festival'].unlocked).toBe(true);
  });

  it('拒绝非 JSON 与其它来源的 JSON', () => {
    expect(() => parseSnapshot('这不是 JSON')).toThrow('不是有效的 JSON 文件');
    expect(() => parseSnapshot('{"format":"other","version":1}')).toThrow('不是《人间曾叫我》的存档文件');
    expect(() => parseSnapshot(JSON.stringify({ ...makeSnapshot(), version: 2 }))).toThrow(
      '不是《人间曾叫我》的存档文件',
    );
  });

  it('过滤结构不完整的档案与未知徽章，避免脏数据进入界面', () => {
    const parsed = parseSnapshot(
      JSON.stringify(
        makeSnapshot({
          archives: [archive, { id: 1, breedId: null } as unknown as LifeArchive],
          echoes: [echo, { id: 'broken' } as unknown as LegacyEcho],
          challenges: {
            'spring-festival': { unlocked: true, unlockedAt: null },
            'not-a-challenge': { unlocked: true, unlockedAt: null },
          },
        }),
      ),
    );
    expect(parsed.archives).toHaveLength(1);
    expect(parsed.echoes).toHaveLength(1);
    expect(Object.keys(parsed.challenges)).toEqual(['spring-festival']);
  });

  it('字段缺失时给出安全默认值', () => {
    const parsed = parseSnapshot(JSON.stringify({ format: 'the-names-you-gave-me', version: 1 }));
    expect(parsed.archives).toEqual([]);
    expect(parsed.echoes).toEqual([]);
    expect(parsed.challenges).toEqual({});
    expect(typeof parsed.exportedAt).toBe('string');
  });
});

describe('便携存档：合并导入', () => {
  it('返回导入数量，可在无 localStorage 的 Node 环境下安全执行', () => {
    const result = applySnapshot(makeSnapshot());
    expect(result).toEqual({ archives: 1, echoes: 1, badges: 1, restoredRun: false });
  });

  it('带进行中存档的备份会接续这一局（本地无存档时）', () => {
    const save = {
      id: 'run-1',
      breedId: 'cat-lihua',
      phase: 'stray',
      ageMonths: 3,
      stats: { health: 80 },
    } as unknown as PortableSnapshot['save'];
    const parsed = parseSnapshot(JSON.stringify(makeSnapshot({ save })));
    expect(parsed.save?.id).toBe('run-1');
    expect(applySnapshot(parsed).restoredRun).toBe(true);
  });

  it('损坏的进行中存档会被忽略', () => {
    const parsed = parseSnapshot(JSON.stringify(makeSnapshot({ save: { id: 1 } as never })));
    expect(parsed.save).toBeNull();
  });

  it('Node 环境 buildSnapshot 返回空集合而非抛错', () => {
    const snapshot = buildSnapshot();
    expect(snapshot.format).toBe('the-names-you-gave-me');
    expect(snapshot.archives).toEqual([]);
    expect(snapshot.echoes).toEqual([]);
    expect(Object.keys(snapshot.challenges).length).toBeGreaterThan(0);
    expect(snapshot.challenges['spring-festival'].unlocked).toBe(false);
  });

  it('importSnapshotFile 可直接读取 File 对象', async () => {
    if (typeof File === 'undefined') return;
    const file = new File([snapshotToJSON(makeSnapshot())], 'save.json', { type: 'application/json' });
    const result = await importSnapshotFile(file);
    expect(result).toEqual({ archives: 1, echoes: 1, badges: 1, restoredRun: false });
  });
});
