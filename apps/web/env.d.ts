/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Set to "false" to hide demo-only features such as the machine simulation. */
  readonly VITE_DEMO_MODE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}