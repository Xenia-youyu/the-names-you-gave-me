import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { downloadSnapshot, importSnapshotFile, type ImportResult } from '../storage/portable';
import { Button, cn } from './ui';

/**
 * 便携存档：导出 / 导入 JSON。
 * 默认收拢在底栏折叠入口内，避免打断首页开篇的文学留白。
 */
export function SaveTransfer({
  onImported,
  collapsible = false,
}: {
  onImported?: (result: ImportResult) => void;
  collapsible?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(!collapsible);
  const [status, setStatus] = useState('');
  const [failed, setFailed] = useState(false);
  const isFile = typeof window !== 'undefined' && window.location.protocol === 'file:';

  const handleExport = () => {
    try {
      const filename = downloadSnapshot();
      setFailed(false);
      setStatus(`已导出 ${filename}`);
    } catch {
      setFailed(true);
      setStatus('导出失败：浏览器拒绝了下载，请检查下载权限');
    }
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const result = await importSnapshotFile(file);
      setFailed(false);
      const runNote = result.restoredRun ? '，并接续了进行中的这一局' : '';
      setStatus(
        `存档已合并：档案 ${result.archives} 段 / 爪印 ${result.echoes} 条 / 徽章 ${result.badges} 枚（重复项自动跳过）${runNote}`,
      );
      onImported?.(result);
    } catch (error) {
      setFailed(true);
      setStatus(error instanceof Error ? error.message : '导入失败');
    }
  };

  return (
    <div className="border-t border-line pt-3">
      {collapsible && (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex min-h-[40px] w-full items-center justify-between text-left text-xs text-foot transition-colors hover:text-muted"
        >
          <span>存档迁移 · 导出或导入本地记录</span>
          <span className="font-mono text-[11px]">{open ? '收起' : '展开'}</span>
        </button>
      )}

      {open && (
        <div className={cn('fade-up', collapsible && 'mt-2 pb-1')}>
          <p className="text-xs leading-6 text-muted">
            档案、前世爪印与徽章保存在本机浏览器。换设备或移动单文件网页前，可导出 JSON 备份。
          </p>
          <div className="mt-3 flex gap-2">
            <Button variant="ghost" className="flex-1 text-xs" onClick={handleExport}>
              导出存档
            </Button>
            <Button variant="ghost" className="flex-1 text-xs" onClick={() => inputRef.current?.click()}>
              导入存档
            </Button>
          </div>
          {status && (
            <p
              role="status"
              aria-live="polite"
              className={cn('mt-2.5 text-xs leading-5', failed ? 'text-danger' : 'text-gold')}
            >
              {status}
            </p>
          )}
          {isFile && (
            <p className="mt-2 font-mono text-[11px] leading-5 text-foot">
              当前为本地文件打开：浏览器按路径隔离存储，移动或重命名网页前请先导出。
            </p>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="选择存档文件"
        onChange={handleImport}
      />
    </div>
  );
}
