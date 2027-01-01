import { TestBed } from '@angular/core/testing';
import { effect, signal } from '@angular/core';

/** Throwaway check: proves that writing a signal an effect just read re-runs it. */
describe('effect read/write loop', () => {
  it('re-runs an effect that writes a signal it read, bounded to 5 runs', () => {
    const token = signal(0);
    let runs = 0;

    TestBed.runInInjectionContext(() => {
      effect(() => {
        runs++;
        const current = token();
        if (runs < 5) token.set(current + 1);
      });
    });

    TestBed.tick();

    expect(runs).toBe(5);
  });
});
