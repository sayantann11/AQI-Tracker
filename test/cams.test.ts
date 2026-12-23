import { describe, it, expect } from 'vitest';
import { gridCell } from '../src/lib/providers/cams';
import { chunksFor } from '../src/lib/providers/om-files';

describe('CAMS files', () => {
  it('finds the grid cell nearest to a place', () => {
    expect(gridCell(28.61, 77.21)).toEqual({ y: 297, x: 643 }); // 28.8 N, 77.2 E
    expect(gridCell(8.5, 76.95)).toEqual({ y: 246, x: 642 });
  });
  it('lists the 217-hour files that cover a period', () => {
    expect(chunksFor(2301 * 217, 2301 * 217 + 216, 217)).toEqual([2301]);
    expect(chunksFor(2301 * 217 - 1, 2302 * 217, 217)).toEqual([2300, 2301, 2302]);
  });
});
