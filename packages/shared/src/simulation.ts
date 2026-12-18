import { roundToStepPrecision } from "./numbers.js";
import type { VariableDto } from "./types.js";

/** Station numbers used by simulated machines, so they are easy to tell apart from manual stations. */
export const SIMULATED_STATION_FIRST_ID = 101;

/**
 * Next value reported by a simulated machine.
 * Random walk of 1-3 steps that drifts back towards the middle of the allowed range.
 */
export function nextSimulatedValue({
  min,
  max,
  step,
  value,
}: Pick<VariableDto, "min" | "max" | "step" | "value">): number {
  const middle = (min + max) / 2;
  const upProbability = 0.5 + ((middle - value) / (max - min)) * 0.8;
  const direction = Math.random() < upProbability ? 1 : -1;
  const steps = 1 + Math.floor(Math.random() * 3);
  const candidate = value + direction * steps * step;

  return roundToStepPrecision(Math.min(max, Math.max(min, candidate)), step);
}
