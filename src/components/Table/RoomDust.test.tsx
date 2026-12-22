import '@testing-library/jest-dom/vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDust, DUST_OPACITY, RoomDust, stepDust, type DustParticle } from './RoomDust';

describe('createDust', () => {
  it('determinisztikus: ugyanaz a seed ugyanazokat a szemeket adja', () => {
    expect(createDust(4, 300, 200, 9)).toEqual(createDust(4, 300, 200, 9));
  });

  it('minden szem a mezőn belül indul', () => {
    for (const p of createDust(30, 300, 200, 3)) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(300);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(200);
    }
  });
});

describe('stepDust', () => {
  it('a szem a sebessége szerint mozdul és a széleken körbejár', () => {
    const p: DustParticle = { x: 299, y: 1, vx: 10, vy: -4, r: 1, alpha: 0.5, twinkle: 0 };
    stepDust(p, 1, 300, 200);
    // 299+10 = 309 > 304 → bal szélre csomagol; 1-4 = -3 még belül marad.
    expect(p.x).toBe(-4);
    expect(p.y).toBe(-3);
    stepDust(p, 1, 300, 200);
    // -4+10 = 6 belül; -3-4 = -7 < -4 → alulról becsomagol.
    expect(p.x).toBe(6);
    expect(p.y).toBe(204);
  });
});

describe('DUST_OPACITY', () => {
  it('felfedéskor a legláthatóbb a por', () => {
    expect(DUST_OPACITY.reveal).toBeGreaterThan(DUST_OPACITY.dealing);
    expect(DUST_OPACITY.dealing).toBeGreaterThan(DUST_OPACITY.idle);
  });
});

describe('RoomDust', () => {
  afterEach(cleanup);

  it('renderel egy dekoratív canvast', () => {
    const { container } = render(<RoomDust mood="idle" />);
    expect(container.querySelector('.room-dust')).toBeInTheDocument();
    expect(container.querySelector('.room-dust')).toHaveAttribute('aria-hidden', 'true');
  });

  it('reduced-motion esetén nem renderel semmit', () => {
    const { container } = render(<RoomDust mood="reveal" reducedMotion />);
    expect(container.firstChild).toBeNull();
  });
});

describe('RoomDust — rajzoló ciklus (mock canvas)', () => {
  type FrameCallback = (now: number) => void;
  let frames: FrameCallback[];
  let ctxStub: { setTransform: ReturnType<typeof vi.fn>; clearRect: ReturnType<typeof vi.fn>; beginPath: ReturnType<typeof vi.fn>; arc: ReturnType<typeof vi.fn>; fill: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    frames = [];
    ctxStub = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctxStub as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 300,
      height: 200,
      top: 0,
      left: 0,
      bottom: 200,
      right: 300,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(((cb: FrameCallback) => {
      frames.push(cb);
      return frames.length;
    }) as typeof window.requestAnimationFrame);
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it('méretet vesz fel, képkockánként rajzol, unmountnál leáll', async () => {
    const { unmount } = render(<RoomDust mood="idle" />);
    await waitFor(() => expect(frames.length).toBeGreaterThan(0));

    frames[0](performance.now());
    frames[1](performance.now() + 16);

    await waitFor(() => expect(ctxStub.setTransform).toHaveBeenCalled());
    expect(ctxStub.clearRect).toHaveBeenCalled();
    expect(ctxStub.arc).toHaveBeenCalled();
    expect(ctxStub.fill).toHaveBeenCalled();

    unmount();
    expect(window.cancelAnimationFrame).toHaveBeenCalled();
  });
});
