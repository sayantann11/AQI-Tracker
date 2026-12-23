import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(__dirname, '../src');

describe('links between pages', () => {
  it('use the site’s own Link, because next/link loads every linked page in advance', () => {
    const files = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));
    const direct = files.filter((f) => /from ['"]next\/link['"]/.test(readFileSync(path.join(SRC, f), 'utf8')));
    expect(direct).toEqual([path.join('components', 'Link.tsx')]);
  });
});
