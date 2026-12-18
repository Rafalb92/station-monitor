import { describe, expect, it } from "vitest";
import { nextSimulatedValue } from "../src/simulation.js";

const RANGE = { min: 0, max: 10, step: 0.1 };
const RUNS = 1000;
const EPSILON = 1e-9;

describe("nextSimulatedValue", () => {
  it("always stays within the allowed range", () => {
    for (const value of [0, 5, 10]) {
      for (let run = 0; run < RUNS; run++) {
        const next = nextSimulatedValue({ ...RANGE, value });
        expect(next).toBeGreaterThanOrEqual(RANGE.min);
        expect(next).toBeLessThanOrEqual(RANGE.max);
      }
    }
  });

  it("moves by 1 to 3 steps", () => {
    for (let run = 0; run < RUNS; run++) {
      const distance = Math.abs(nextSimulatedValue({ ...RANGE, value: 5 }) - 5);
      expect(distance).toBeGreaterThanOrEqual(RANGE.step - EPSILON);
      expect(distance).toBeLessThanOrEqual(3 * RANGE.step + EPSILON);
    }
  });

  it("drifts back towards the middle of the range", () => {
    let movesDown = 0;

    for (let run = 0; run < RUNS; run++) {
      if (nextSimulatedValue({ ...RANGE, value: 9 }) < 9) {
        movesDown++;
      }
    }

    // Near the top of the range the probability of moving down is about 82%.
    expect(movesDown).toBeGreaterThan(RUNS * 0.7);
  });
});
