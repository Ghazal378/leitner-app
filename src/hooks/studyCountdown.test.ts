import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STUDY_TIME_MS, watchStudyCountdown } from "./studyCountdown";

class TestDocument extends EventTarget {
  hidden = false;

  setHidden(hidden: boolean) {
    this.hidden = hidden;
    this.dispatchEvent(new Event("visibilitychange"));
  }
}

describe("study countdown", () => {
  let visibility: TestDocument;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1000);
    visibility = new TestDocument();
    vi.stubGlobal("document", visibility);
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("starts with a full deadline when a card first becomes visible", () => {
    visibility.setHidden(true);
    const start = vi.fn();
    const stop = watchStudyCountdown(null, start, vi.fn(), vi.fn());
    vi.advanceTimersByTime(120_000);
    expect(start).not.toHaveBeenCalled();
    visibility.setHidden(false);
    expect(start).toHaveBeenCalledExactlyOnceWith(Date.now() + STUDY_TIME_MS);
    visibility.setHidden(true);
    visibility.setHidden(false);
    expect(start).toHaveBeenCalledTimes(1);
    stop();
  });

  it("calculates remaining time from the deadline and expires only after the inclusive boundary", () => {
    const tick = vi.fn();
    const timeout = vi.fn();
    const deadline = Date.now() + STUDY_TIME_MS;
    const stop = watchStudyCountdown(deadline, vi.fn(), tick, timeout);
    expect(tick).toHaveBeenLastCalledWith(15_000);
    vi.advanceTimersByTime(10_000);
    expect(tick).toHaveBeenLastCalledWith(5_000);
    vi.advanceTimersByTime(5_000);
    expect(tick).toHaveBeenLastCalledWith(0);
    expect(timeout).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(timeout).toHaveBeenCalledExactlyOnceWith(deadline + 1);
    vi.advanceTimersByTime(60_000);
    expect(timeout).toHaveBeenCalledTimes(1);
    stop();
  });

  it("defers an expired hidden card until return, then gives the next card a full new deadline", () => {
    const timeout = vi.fn();
    const tick = vi.fn();
    const stop = watchStudyCountdown(Date.now() + STUDY_TIME_MS, vi.fn(), tick, timeout);
    vi.advanceTimersByTime(1000);
    visibility.setHidden(true);
    vi.advanceTimersByTime(180_000);
    expect(timeout).not.toHaveBeenCalled();

    visibility.setHidden(false);
    expect(tick).toHaveBeenLastCalledWith(0);
    expect(timeout).toHaveBeenCalledExactlyOnceWith(Date.now());
    stop();

    const startNext = vi.fn();
    const stopNext = watchStudyCountdown(null, startNext, vi.fn(), vi.fn());
    expect(startNext).toHaveBeenCalledExactlyOnceWith(Date.now() + STUDY_TIME_MS);
    stopNext();
  });

  it("cancels the timer and visibility listener on cleanup", () => {
    const tick = vi.fn();
    const timeout = vi.fn();
    const stop = watchStudyCountdown(Date.now() + STUDY_TIME_MS, vi.fn(), tick, timeout);
    stop();
    expect(vi.getTimerCount()).toBe(0);
    visibility.setHidden(true);
    vi.advanceTimersByTime(30_000);
    visibility.setHidden(false);
    expect(tick).toHaveBeenCalledTimes(1);
    expect(timeout).not.toHaveBeenCalled();
  });
});
