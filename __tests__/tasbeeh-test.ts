import { roundProgress, tapCount } from '@/content/dhikr';
import { sanitizeTasbeeh, useTasbeeh } from '@/store/tasbeeh-store';

describe('tapCount', () => {
  it('reports a completed round exactly at each multiple of the target', () => {
    expect(tapCount(31, 33)).toEqual({ count: 32, roundDone: false });
    expect(tapCount(32, 33)).toEqual({ count: 33, roundDone: true });
    expect(tapCount(65, 33)).toEqual({ count: 66, roundDone: true });
  });

  it('never completes a round without a target', () => {
    expect(tapCount(99, 0)).toEqual({ count: 100, roundDone: false });
  });
});

describe('roundProgress', () => {
  it('fills up within a round and shows full at the target', () => {
    expect(roundProgress(0, 33)).toBe(0);
    expect(roundProgress(11, 33)).toBeCloseTo(1 / 3);
    expect(roundProgress(33, 33)).toBe(1);
    expect(roundProgress(34, 33)).toBeCloseTo(1 / 33);
    expect(roundProgress(50, 0)).toBe(0);
  });
});

describe('useTasbeeh', () => {
  beforeEach(() => {
    useTasbeeh.setState({
      custom: [],
      selectedId: 'subhanallah',
      count: 0,
      target: 33,
      totals: {},
    });
  });

  it('counts taps, keeps a lifetime total and resets the counter only', () => {
    const { tap } = useTasbeeh.getState();
    for (let i = 0; i < 32; i++) expect(tap()).toBe(false);
    expect(tap()).toBe(true);
    expect(useTasbeeh.getState().count).toBe(33);
    useTasbeeh.getState().reset();
    expect(useTasbeeh.getState().count).toBe(0);
    expect(useTasbeeh.getState().totals.subhanallah).toBe(33);
  });

  it('adds, selects and removes a custom dhikr', () => {
    useTasbeeh.getState().addCustom('  my dhikr  ');
    const { custom, selectedId } = useTasbeeh.getState();
    expect(custom).toHaveLength(1);
    expect(custom[0]?.text).toBe('my dhikr');
    expect(selectedId).toBe(custom[0]?.id);
    useTasbeeh.getState().removeCustom(selectedId);
    expect(useTasbeeh.getState().custom).toHaveLength(0);
    expect(useTasbeeh.getState().selectedId).toBe('subhanallah');
  });

  it('ignores empty custom dhikr', () => {
    useTasbeeh.getState().addCustom('   ');
    expect(useTasbeeh.getState().custom).toHaveLength(0);
  });
});

describe('sanitizeTasbeeh', () => {
  it('keeps valid values and drops invalid ones', () => {
    expect(
      sanitizeTasbeeh({
        count: 5,
        target: 99,
        totals: { a: 3, b: -1 },
        custom: [{ id: 'x', text: 'y' }, 7],
      }),
    ).toEqual({ count: 5, target: 99, totals: { a: 3 }, custom: [{ id: 'x', text: 'y' }] });
    expect(sanitizeTasbeeh({ count: -2, target: 7 })).toEqual({});
  });
});
