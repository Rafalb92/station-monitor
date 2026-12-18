import { describe, expect, it } from "vitest";
import { decimalsOf, roundToStepPrecision } from "../src/numbers.js";

describe("decimalsOf", () => {
  it.each([
    [1, 0],
    [5, 0],
    [0.5, 1],
    [0.1, 1],
    [0.25, 2],
  ])("step %d has %d decimal places", (step, expected) => {
    expect(decimalsOf(step)).toBe(expected);
  });
});

describe("roundToStepPrecision", () => {
  it("removes floating point noise", () => {
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(roundToStepPrecision(0.1 + 0.2, 0.1)).toBe(0.3);
  });

  it("rounds to whole numbers for whole steps", () => {
    expect(roundToStepPrecision(242.6, 5)).toBe(243);
  });
});
