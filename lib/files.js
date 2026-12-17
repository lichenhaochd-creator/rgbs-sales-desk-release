/**
 * 单据文件落地(Host 侧, 纯 Node)。PDF 由 CRM 生成, 这里只负责存到本机「下载/RGBs 单据」并按需打开。
 * 只能打开本进程自己存过的文件(登记在 saved 里), 页面传来的任意路径一律不认。
 */
import { mkdir, writeFile, access } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

export function createFiles(dir = path.join(os.homedir(), 'Downloads', 'RGBs 单据')) {
  const saved = new Set();
  const exists = (p) => access(p).then(() => true, () => false);
  return {
    dir,
    /** 同名文件已存在就覆盖(同一份同一版本, 内容以 CRM 最新为准)。 */
    async save(name, buffer) {
      // 只存两种: PDF(单据)与 xlsx(价格表)。类型看文件头, 不看 CRM 给的名字; 扩展名按类型定死(用户会点「打开」)
      const head = buffer && buffer.length > 5 ? Buffer.from(buffer.subarray(0, 5)).toString('latin1') : '';
      const ext = head === '%PDF-' ? '.pdf' : head.startsWith('PK\u0003\u0004') ? '.xlsx' : '';
      if (!ext) throw new Error('CRM 返回的不是 PDF 或 Excel 文件，没有保存。');
      let safe = String(name || 'document').replace(/[^\w.\- ]/g, '_').replace(/^\.+/, '').replace(/\.(pdf|xlsx)$/i, '').slice(0, 112) || 'document';
      safe += ext;
      await mkdir(dir, { recursive: true });
      const full = path.join(dir, safe);
      await writeFile(full, buffer);
      saved.add(full);
      return full;
    },
    /** reveal = 在文件夹里选中它, 否则用默认程序打开。 */
    async open(full, reveal) {
      if (!saved.has(full) || !(await exists(full))) throw new Error('这个文件不在了，请重新取一次。');
      const [cmd, args] = process.platform === 'darwin' ? ['open', reveal ? ['-R', full] : [full]]
        : process.platform === 'win32' ? ['explorer.exe', reveal ? [`/select,${full}`] : [full]]
          : ['xdg-open', [reveal ? path.dirname(full) : full]];
      await new Promise((resolve, reject) => execFile(cmd, args, { windowsHide: true }, (e) => {
        // explorer.exe 成功也常返回 1
        if (e && process.platform !== 'win32') reject(new Error('打不开这个文件，可以到「下载/RGBs 单据」里找。')); else resolve();
      }));
      return { ok: true };
    },
  };
}
