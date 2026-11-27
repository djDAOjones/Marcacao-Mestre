/// <reference types="vite/client" />

declare module '*.css' {
  const content: string;
  export default content;
}

declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** Which app this build is: set per build mode in vite.config.ts. */
  readonly VITE_APP_VARIANT: 'marcacao' | 'carnarvon';
  readonly VITE_APP_VERSION: string;
}
