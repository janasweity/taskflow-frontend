# FE-002 – Frontend Application Logic Foundation

Owner: Frontend Developer 2 · Branch: `feature/frontend-integration`
Scope: `src/api`, `src/hooks`, `src/context`, `src/types` (no UI components, no backend changes).

## Setup

```bash
cp .env.example .env        # VITE_API_BASE_URL = public backend URL only
npm install
npm run test                # unit tests (vitest)
npm run build               # tsc -b && vite build
```

Set `VITE_USE_MOCK_API=true` to work against the in-memory mock while the backend is unfinished.
**Never** put API keys or secrets in `VITE_*` variables. They are bundled into the browser.

## Architecture

```
UI (FE-1 components)
   │ typed props (src/types/ui-contracts.ts)
hooks: useTasks · useTask · usePlanner · useAsync      context: AuthProvider · useAuth · ProtectedRoute
   │
api (single entry `api` from src/api/index.ts)
   ├── httpAdapter  → apiRequest (fetch, JWT, timeout, ApiError)  → Express backend
   └── mockAdapter  → same ApiAdapter interface, in-memory (VITE_USE_MOCK_API=true)
```

## API functions

| Function | Endpoint | Status |
|---|---|---|
| `api.auth.register(input)` | POST /api/auth/register | Implemented · UNVERIFIED against backend |
| `api.auth.login(input)` | POST /api/auth/login | Implemented · UNVERIFIED |
| `api.auth.me()` | GET /api/auth/me | Implemented · UNVERIFIED |
| `api.tasks.list()` | GET /api/tasks | Implemented · UNVERIFIED |
| `api.tasks.get(id)` | GET /api/tasks/:id | Implemented · UNVERIFIED |
| `api.tasks.create(input)` | POST /api/tasks | Implemented · UNVERIFIED |
| `api.tasks.update(id, patch)` | PATCH /api/tasks/:id | Implemented · UNVERIFIED |
| `api.tasks.remove(id)` | DELETE /api/tasks/:id | Implemented · UNVERIFIED |
| `api.planner.preview(req)` | POST /api/planner/preview | Interface only · endpoint not built yet |
| `api.planner.apply(req)` | POST /api/planner/apply | Interface only · endpoint not built yet |
| `api.planner.current()` | GET /api/planner/current | Interface only · endpoint not built yet |

No real API connectivity has been verified. All HTTP calls are covered only by unit tests with a stubbed `fetch` and by the mock adapter.

## Assumptions to confirm with Backend (UNVERIFIED)

1. Auth success body is `{ token, user }`. (`{ accessToken }` and a `{ data: … }` wrapper are also accepted, in `normalizeAuthResponse` only.)
2. Auth header is `Authorization: Bearer <jwt>`. No cookies or refresh tokens.
3. IDs are strings. If numeric, change `ID` in `src/types/api.ts`.
4. Task endpoints return the raw object or array. `{ task }`, `{ tasks }` or `{ data }` wrappers are tolerated by `unwrap()`.
5. Error body is `{ message }`, `{ error }` or `{ errors: [{ msg }] }`.
6. DELETE returns 204 or a JSON body. Deleting a main task cascades to subtasks (the client removes them locally too).
7. `/api/auth/register` accepts an optional `name`.
8. Planner request and response shapes (`PlannerPreviewRequest`, `PlanPreview`, `CurrentPlan`) are a **proposal**. Agree on them with the Backend and AI owners before they build. `GET /planner/current` returning 404 is treated as "no plan".

Once confirmed, tighten `unwrap` and `normalizeAuthResponse` to the exact shape.

## Usage for FE-1

```tsx
// main.tsx
<AuthProvider><App /></AuthProvider>

// routes
<ProtectedRoute loading={<Spinner />} fallback={<Navigate to="/login" replace />}>
  <Dashboard />
</ProtectedRoute>

// login page
const { login, submitting, error, clearError } = useAuth();
<LoginForm submitting={submitting} error={error} onSubmit={login} onClearError={clearError} />

// tasks
const t = useTasks();
<TaskList tasks={t.tree} status={t.status} error={t.error} isEmpty={t.isEmpty} onRetry={t.reload}
  pendingIds={t.pendingIds} onToggleStatus={t.setStatus} onDelete={t.deleteTask} onEdit={...} onAddSubtask={...} />
<DashboardStats stats={t.stats} status={t.status} error={t.error} />

// planner (later)
const p = usePlanner({ loadCurrent: true });
p.requestPreview({ availableMinutes: 120, note: 'Sick today' }); // then p.applyPreview()
```

States: `status` is `'loading' | 'success' | 'error' | 'idle'`. `error` is already a user-friendly string. `isEmpty` is set only after a successful load. Mutations return `{ ok, data?, error? }` and never throw.

## Security notes

- The JWT lives in memory and in localStorage (needed for the Bearer contract and for page reloads). It is never logged. Do not render AI or user text with `dangerouslySetInnerHTML`.
- Any 401 on an authenticated call triggers a global logout.
- 5xx server messages are never shown to users.

## Dependencies for final UI integration

- Backend: confirm assumptions 1–7 and give a running URL so real connectivity can be verified.
- FE-1: build components against `src/types/ui-contracts.ts`, and wrap the app in `AuthProvider`. A router is needed for `<Navigate>` (react-router is not in the stack yet, so agree on it as a team).
- Backend + AI: agree on the planner contract (assumption 8).
