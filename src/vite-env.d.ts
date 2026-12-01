/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public backend origin, e.g. http://localhost:4000. Never put secrets in VITE_* vars. */
  readonly VITE_API_BASE_URL?: string;
  /** "true" = use the in-memory mock adapter instead of the real backend. */
  readonly VITE_USE_MOCK_API?: string;
  /** "memory" = MemoryRouter (embedded previews). Default: BrowserRouter. */
  readonly VITE_ROUTER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
