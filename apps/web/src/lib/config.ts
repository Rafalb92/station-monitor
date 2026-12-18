/**
 * Demo features are on by default (recruitment demo deployment).
 * A real factory deployment sets VITE_DEMO_MODE=false at build time.
 */
export const isDemoMode = import.meta.env.VITE_DEMO_MODE !== "false";
