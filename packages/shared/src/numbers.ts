/** Number of decimal places used by the step, e.g. 0.1 -> 1, 5 -> 0. */
export function decimalsOf(step: number): number {
  const [, fraction = ""] = String(step).split(".");
  return fraction.length;
}

/** Removes floating point noise such as 4.300000000000001. */
export function roundToStepPrecision(value: number, step: number): number {
  return Number(value.toFixed(decimalsOf(step)));
}
