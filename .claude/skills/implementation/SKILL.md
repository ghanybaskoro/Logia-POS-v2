# Implementation Orchestration — POS Restoran UMKM Logia

## 1. Project Context

Project: pos-restoran-umkm-logia
App Type: standard-fullstack (offline-first PWA)
Complexity: complex
Generated: 2026-02-19T00:07:00.000Z

### Tech Stack
- Frontend: React 18 + Tailwind CSS 3
- State: Zustand 4.x
- Routing: React Router v6
- Client DB: Dexie 4.x (IndexedDB wrapper)
- Backend: Express.js 4 (sync server only)
- Server DB: PostgreSQL 16.x + Prisma 5.x
- Auth: JWT + bcrypt (local-first, offline-capable)
- Bundler: Vite 5.x
- Testing: Vitest + React Testing Library + Supertest + Playwright
- Icons: lucide-react
- Charts: recharts
- Dates: date-fns
- Excel: xlsx
- PWA: vite-plugin-pwa + Workbox

### Scope
- Entities: 18 (User, UserPermission, Category, MenuItem, Recipe, RecipeIngredient, RecipeStep, InventoryItem, StockMovement, Table, Order, OrderItem, Shift, Transaction, VoidRecord, Discount, Settings, PaymentMethodConfig)
- Screens: 17 (S-001 through S-017)
- Features: 12 must + 5 should + 1 could
- Endpoints: 58
- Estimated files: 85

### Approval Modifications
None — proposal approved without modifications. All 16 technical decisions accepted as-is.

### Source References
- proposal: .claude/proposal/
- ba_specs: .ba/
- agent_templates: .claude/agents/
- approved_context: .claude/implementation/approved-context.json
- master_plan: .claude/implementation/master-plan.json

---

## 2. Foundation Setup

Execute these steps before spawning any teammates.

### 2.1 Create Folder Structure

Create all directories from architecture.json folder_structure:

```
mkdir -p src/pages/auth src/pages/dashboard src/pages/pos src/pages/kitchen src/pages/admin
mkdir -p src/components/ui src/components/layout src/components/order src/components/kitchen
mkdir -p src/components/payment src/components/shift src/components/admin src/components/common
mkdir -p src/stores src/db src/services src/types src/utils src/hooks src/routes src/config
mkdir -p src/assets/sounds
mkdir -p server/src/routes server/src/middleware server/src/services
mkdir -p prisma/migrations
mkdir -p tests/unit/services tests/unit/utils tests/component tests/api tests/e2e
mkdir -p public/icons
```

### 2.2 Initialize Project Config

Generate root package.json with all dependencies from tech-stack.json:

```json
{
  "name": "pos-restoran-umkm-logia",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:api": "vitest run tests/api/",
    "test:e2e": "playwright test",
    "lint": "eslint src/",
    "format": "prettier --write src/"
  },
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "react-router-dom": "^6.28.0",
    "zustand": "^4.5.0",
    "dexie": "^4.0.0",
    "dexie-react-hooks": "^1.1.0",
    "axios": "^1.7.0",
    "zod": "^3.23.0",
    "date-fns": "^3.6.0",
    "lucide-react": "^0.460.0",
    "recharts": "^2.13.0",
    "xlsx": "^0.18.0",
    "react-hot-toast": "^2.4.0",
    "jsonwebtoken": "^9.0.0",
    "bcryptjs": "^2.4.0",
    "uuid": "^9.0.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@types/jsonwebtoken": "^9.0.0",
    "@types/bcryptjs": "^2.4.0",
    "@types/uuid": "^9.0.0",
    "@vitejs/plugin-react": "^4.3.0",
    "typescript": "^5.6.0",
    "vite": "^5.4.0",
    "vite-plugin-pwa": "^0.20.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0",
    "vitest": "^1.6.0",
    "@testing-library/react": "^14.3.0",
    "@testing-library/jest-dom": "^6.5.0",
    "jsdom": "^24.1.0",
    "eslint": "^9.14.0",
    "prettier": "^3.4.0",
    "@playwright/test": "^1.49.0"
  }
}
```

Generate tsconfig.json:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

Generate vite.config.ts, tailwind.config.js, postcss.config.js with style.json theme values.

### 2.3 Install Dependencies

Run: `npm install`

Verify: 0 exit code, node_modules created.

### 2.4 Verify Foundation

After npm install completes successfully, the foundation is ready. Teammates will generate all source files including types, database layer, and components.

---

## 3. Team Composition

| Name | Agent Template | Domain | Exclusive Write |
|------|---------------|--------|----------------|
| builder-infra | .claude/agents/builder.md | Shared foundation: types, DB layer, config, utils, PWA manifest | src/types/, src/db/, src/config/, src/utils/, public/ |
| builder-backend | .claude/agents/builder.md | Sync server: Express API, Prisma schema, sync services | server/, prisma/ |
| builder-frontend | .claude/agents/builder.md | Frontend: React pages, components, layouts, routes, stores, hooks, services | src/pages/, src/components/, src/routes/, src/stores/, src/hooks/, src/services/, src/assets/, src/App.tsx, src/main.tsx, src/vite-env.d.ts |
| validator-frontend | .claude/agents/validator.md | Frontend validation: unit tests, component tests, e2e tests | tests/unit/, tests/component/, tests/e2e/ |
| validator-backend | .claude/agents/validator.md | Backend validation: API integration tests | tests/api/ |

### Spawn Prompt Template

For each teammate, construct a spawn prompt from these 4 parts:

**Part 1 — Agent reference:**
"Read .claude/agents/{builder|validator}.md for your core capabilities and workflow."

**Part 2 — Domain assignment:**
"You are {name}. Your domain: {domain description}.
You have EXCLUSIVE write access to: {directories}.
All other directories are READ-ONLY for you."

**Part 3 — Task reference:**
"Use TaskList() to find your assigned tasks (owner: {name}).
Pick lowest-ID unblocked task first.
Read .claude/proposal/ for entity/API/architecture specs.
Read .ba/ for acceptance criteria, screens, flows, business rules."

**Part 4 — Coordination:**
"Use mailbox to communicate with other teammates.
Follow the error resolution protocol in your agent template.
Send 'blocked' message to Lead if you cannot proceed."

---

## 4. Task Registry

Create ALL tasks using TaskCreate, then set dependencies with TaskUpdate.

### Task: "Build shared foundation layer"
- owner: builder-infra
- activeForm: "Building shared foundation layer"
- description: |
    Domain: src/types/, src/db/, src/config/, src/utils/, public/

    Goal: Generate the shared foundation that all other teammates depend on. This includes TypeScript type definitions for all 18 entities, the Dexie IndexedDB database layer, application constants, utility functions, and PWA manifest.

    Read: .claude/proposal/entities.json (all 18 entities with fields, types, relationships, enums)
    Read: .claude/proposal/api-design.json (storage_strategy, local_stores)
    Read: .claude/proposal/tech-stack.json (dependencies, versions)
    Read: .claude/proposal/architecture.json (folder_structure, data_flow, state_shape)
    Read: .ba/design/style.json (design tokens for theme constants)
    Read: .ba/requirements/features.json (field options, business rule constants)

    Generate:
      src/types/entities.ts — interfaces for all 18 entities
      src/types/enums.ts — all enums (OrderStatus, PaymentMethod, VoidReason, DifficultyLevel, etc.)
      src/types/api.ts — API request/response types for sync server
      src/types/index.ts — barrel export
      src/db/database.ts — Dexie database class with all 18 table schemas, versioning, indexes
      src/db/hooks.ts — custom React hooks wrapping Dexie live queries per entity
      src/db/seed.ts — initial seed data (default owner, default settings, 10 tables, default permissions, default payment methods)
      src/config/constants.ts — app-wide constants
      src/config/permissions.ts — default permission sets per role
      src/utils/currency.ts — Rupiah formatting (Rp X.XXX)
      src/utils/date.ts — date formatting, elapsed time
      src/utils/validation.ts — Zod schemas
      src/utils/uuid.ts — UUID generation wrapper
      public/manifest.json — PWA manifest

    Acceptance:
      - All 18 entity interfaces match entities.json exactly
      - All enums match entity values arrays
      - Dexie database defines all 18 stores with correct indexes
      - Seed data includes admin user, default Settings (ppn 11%), 10 tables, default payment methods
      - No placeholder text, no TODO comments
- depends_on: []

### Task: "Build sync server and data layer"
- owner: builder-backend
- activeForm: "Building sync server and data layer"
- description: |
    Domain: server/, prisma/

    Goal: Build the Express.js sync server with Prisma ORM for cloud backup and multi-device sync.

    Read: .claude/proposal/entities.json (all entities for Prisma schema)
    Read: .claude/proposal/api-design.json (sync endpoints, auth endpoints)
    Read: .claude/proposal/tech-stack.json (Express.js 4, Prisma 5, PostgreSQL 16)
    Read: .claude/proposal/architecture.json (server/ folder structure)
    Read: .ba/requirements/nfr.json (reliability, sync requirements)

    Generate:
      prisma/schema.prisma — full database schema mirroring all 18 entities
      server/src/index.ts — Express server entry point
      server/src/routes/auth.ts — cloud login and token refresh
      server/src/routes/sync.ts — data sync push/pull
      server/src/middleware/auth.ts — JWT verification
      server/src/middleware/validation.ts — Zod validation
      server/src/services/syncResolver.ts — last-write-wins conflict resolution
      server/package.json — server dependencies
      server/tsconfig.json — server TypeScript config

    Acceptance:
      - Prisma schema defines all 18 entities with correct relations and indexes
      - Prisma schema includes sync metadata fields
      - Express server starts without errors
      - Sync routes handle push and pull operations
      - No placeholder text, no TODO comments
- depends_on: ["Build shared foundation layer"]

### Task: "Build frontend core framework"
- owner: builder-frontend
- activeForm: "Building frontend core framework"
- description: |
    Domain: src/App.tsx, src/main.tsx, src/vite-env.d.ts, src/components/layout/, src/routes/, src/stores/, src/hooks/, src/services/authService.ts, src/components/ui/

    Goal: Build the frontend application skeleton — entry points, 4 interface layouts, route configuration with guards, Zustand stores, custom hooks, auth service, and base UI components.

    Read: .claude/proposal/architecture.json (folder_structure, screen_mapping, auth_flow, data_flow)
    Read: .claude/proposal/tech-stack.json (React 18, Zustand, React Router v6, Tailwind CSS 3)
    Read: .ba/design/style.json (colors, typography, spacing, borders, shadows)
    Read: .ba/design/screens.json (S-016 Dashboard Hub)
    Read: .ba/design/components.json (C-016 shift-status-bar, C-020 menu-card-large, C-024 pin-gate-modal)
    Read: .ba/requirements/features.json (F-009 auth, F-015 shift/PIN)

    Generate:
      Entry: src/main.tsx, src/App.tsx, src/vite-env.d.ts
      Layouts: DashboardLayout, PosLayout, KitchenLayout, AdminLayout
      Routes: src/routes/index.tsx, src/routes/guards.tsx
      Stores: authStore, orderStore, shiftStore, uiStore
      Hooks: useAuth, usePermissions, usePinGate, useShift, useOnlineStatus
      Auth: src/services/authService.ts
      UI: Button, Input, Modal, Badge, Card, Toggle, Select, Spinner, Toast

    Acceptance:
      - App renders without errors
      - 4 layout components match interface designs
      - Route guards enforce auth, role, PIN gate, shift checks
      - All 17 screen routes defined
      - Zustand stores typed correctly
      - Auth service handles local login (offline-capable)
      - Tailwind configured with style.json theme
      - No placeholder text, no TODO comments
- depends_on: ["Build shared foundation layer"]

### Task: "Build POS and Kitchen interface pages"
- owner: builder-frontend
- activeForm: "Building POS and Kitchen interface pages"
- description: |
    Domain: src/pages/auth/, src/pages/dashboard/, src/pages/pos/, src/pages/kitchen/, src/components/order/, src/components/kitchen/, src/components/payment/, src/components/shift/, src/components/common/, src/services/

    Goal: Build all POS operational pages, kitchen display pages, and supporting components and business services.

    Read: .claude/proposal/entities.json, .claude/proposal/api-design.json, .claude/proposal/architecture.json
    Read: .ba/requirements/features.json (F-001 through F-004, F-010, F-015 through F-018)
    Read: .ba/design/screens.json (S-001 through S-007, S-014, S-015, S-016)
    Read: .ba/design/flows.json (UF-001 through UF-010)
    Read: .ba/design/components.json (C-001 through C-006, C-010, C-016 through C-036)
    Read: .ba/design/style.json
    Read: prototype/index.html (reference for design patterns — do NOT copy)

    Generate: LoginPage, DashboardHubPage, OrderListPage, CreateOrderPage, PaymentPage, TableMapPage, OpenShiftPage, CloseShiftPage, KitchenQueuePage, RecipeViewerPage, all supporting components and 7 business services.

    Acceptance:
      - All must-have and should-have features functional
      - Complete order-to-payment flow (UF-001)
      - Kitchen display with kanban, timers, sound alerts (S-006)
      - 4 payment methods with specific provider names
      - Shift management with PIN gate and one-way close
      - Void with PIN, mandatory reason, audit trail
      - Kitchen-ready notifications cross-interface
      - Stock auto-deduction on order confirm
      - Responsive (tablet-first), accessible, Bahasa Indonesia UI
      - No placeholder text, no TODO comments
- depends_on: ["Build frontend core framework"]

### Task: "Build Admin interface pages"
- owner: builder-frontend
- activeForm: "Building Admin interface pages"
- description: |
    Domain: src/pages/admin/, src/components/admin/

    Goal: Build all admin panel pages for the owner role.

    Read: .claude/proposal/entities.json, .claude/proposal/api-design.json, .claude/proposal/architecture.json
    Read: .ba/requirements/features.json (F-004 through F-008, F-011 through F-014, F-016, F-018)
    Read: .ba/design/screens.json (S-008 through S-013, S-017)
    Read: .ba/design/flows.json (UF-002, UF-003, UF-004)
    Read: .ba/design/components.json (C-007 through C-009, C-011 through C-013, C-027, C-028)
    Read: .ba/design/style.json

    Generate: AdminDashboardPage, MenuManagementPage, RecipeManagementPage, InventoryPage, TransactionHistoryPage, UserAccessPage, SettingsPage, and admin components (KpiCard, ChartArea, DataTable, StockStatusBadge).

    Acceptance:
      - Dashboard with KPIs, charts (recharts), shift table, low stock widget
      - Menu CRUD with category filter, availability toggle
      - Recipe list + inline viewer with back button + editor modal
      - Inventory with restock/adjust, movement history
      - Transaction history with 6 filters, detail modal, print, Excel export
      - User management with permission checklist
      - Settings: PPN, payment methods (per-provider QR), discounts, restaurant info
      - Responsive, Bahasa Indonesia UI
      - No placeholder text, no TODO comments
- depends_on: ["Build frontend core framework"]

### Task: "Validate frontend against specification"
- owner: validator-frontend
- activeForm: "Validating frontend against specification"
- description: |
    Domain: tests/unit/, tests/component/, tests/e2e/, .claude/implementation/

    Goal: Verify all generated frontend code meets acceptance criteria through Vitest tests.

    Phase A (start immediately — parallel with builders):
      Read: .ba/requirements/features.json, .claude/proposal/entities.json, .claude/proposal/api-design.json, .ba/design/flows.json
      Write test files with describe/it blocks from spec.

    Phase B (after "Build POS and Kitchen interface pages" and "Build Admin interface pages" complete):
      Monitor builder tasks via TaskList()/TaskGet().
      Run: npx vitest run
      Write: .claude/implementation/validation-report.json

    Acceptance:
      - Tests cover all must-have and should-have acceptance criteria
      - All tests pass (0 FUNCTIONAL failures)
      - Validation report generated
- depends_on: []

### Task: "Validate backend against specification"
- owner: validator-backend
- activeForm: "Validating backend against specification"
- description: |
    Domain: tests/api/, .claude/implementation/

    Goal: Verify the sync server API meets specification through Supertest tests.

    Phase A (start immediately):
      Read: .claude/proposal/api-design.json, .claude/proposal/entities.json, .ba/requirements/features.json
      Write test files for auth and sync endpoints.

    Phase B (after "Build sync server and data layer" completes):
      Run: npx vitest run tests/api/
      Write: .claude/implementation/backend-validation-report.json

    Acceptance:
      - Tests cover sync push/pull and auth routes
      - All tests pass (0 FUNCTIONAL failures)
      - Backend validation report generated
- depends_on: []

---

## 5. Orchestration Protocol

### Lead Behavior: REACTIVE
You (Lead) do NOT poll or loop after spawning teammates.
You respond to:
  - TeammateIdle hook — check if all tasks done — if yes, enter QA phase
  - Mailbox messages — handle Tier 3 escalations, arbitrate builder-validator conflicts
  - All tasks completed — enter QA phase (Section 8)

### Teammate Behavior: AUTONOMOUS
  1. TaskList() — find assigned pending tasks
  2. Pick lowest-ID unblocked task
  3. TaskUpdate(status: "in_progress")
  4. Execute task using sub-agents (Task tool) for file generation
  5. Self-verify output (read back all files)
  6. TaskUpdate(status: "completed")
  7. TaskList() — next task
  8. No tasks left — go idle

### Directory Ownership
Each teammate has EXCLUSIVE write access to assigned directories.
Reading ANY directory is allowed.
Cross-directory writes MUST go through Lead.

| Teammate | Exclusive Write Directories |
|----------|---------------------------|
| builder-infra | src/types/, src/db/, src/config/, src/utils/, public/ |
| builder-backend | server/, prisma/ |
| builder-frontend | src/pages/, src/components/, src/routes/, src/stores/, src/hooks/, src/services/, src/assets/, src/App.tsx, src/main.tsx, src/vite-env.d.ts |
| validator-frontend | tests/unit/, tests/component/, tests/e2e/ |
| validator-backend | tests/api/ |

### Mailbox Message Types
  validation_failure:  validator -> builder  (code doesn't meet spec)
  fix_applied:         builder -> validator  (fixed, please re-check)
  blocked:             any -> Lead           (cannot proceed)
  info:                any -> any            (advisory, non-blocking)
  unresolved:          validator -> Lead     (Tier 2 exhausted)

---

## 6. Validation Protocol

### Phase A: Write Validation Artifacts (start immediately)
Validator writes test files from BA specification.
Does NOT wait for builder. Works from spec, not from code.

For this project (test-framework: Vitest):
  - validator-frontend writes tests/unit/ and tests/component/ test files
  - validator-backend writes tests/api/ test files
  - Each acceptance criterion from features.json becomes at least 1 test case
  - Each business rule becomes at least 1 verification
  - Tests use mock imports initially (replaced in Phase B)

### Phase B: Execute Validation (after builder completes)
Validator monitors builder task via TaskList().
When builder task shows "completed":
  1. Update mock imports to actual file paths
  2. Run test suite: `npx vitest run`
  3. Analyze results — classify each failure
  4. Write validation report to .claude/implementation/

### Error Resolution Tiers
Tier 1 — Self-Fix (1 attempt): validator fixes own bug (wrong assertion, wrong import) — re-validate
Tier 2 — Builder Coordination (max 2 rounds): send validation_failure — wait fix_applied — re-validate
Tier 3 — Lead Arbitration: send unresolved_validation to Lead — wait for instruction

### Error Classification
COSMETIC — log warning, don't block (style differences, minor spacing, non-critical a11y)
FUNCTIONAL — must fix via Tier 1->2->3 (criterion not met, business rule violated, runtime error)
BLOCKING — escalate to user (conflicting requirements, missing spec, technical impossibility)

---

## 7. Escalation Protocol

When a requirement is ambiguous, contradictory, or requires a business decision:

1. Teammate sends 'blocked' or 'unresolved' to Lead
2. Lead writes .claude/escalations/{id}.json:
   ```json
   {
     "escalation_id": "esc-001",
     "timestamp": "ISO-8601",
     "phase": "implementation",
     "severity": "needs_clarification | blocking | critical",
     "context": {
       "task": "task subject",
       "component": "affected component",
       "file": "path/to/file",
       "issue": "description"
     },
     "question": "What should CC do?",
     "options": [
       { "id": "A", "description": "Option A" },
       { "id": "B", "description": "Option B" }
     ],
     "default": "A"
   }
   ```
3. Lead updates status with blocker info
4. BA detects escalation during polling, asks user, writes resolution
5. Lead applies resolution and unblocks

Severity rules:
  needs_clarification — continue with default, apply correction later
  blocking — skip this task, continue others
  critical — pause entirely until resolved

---

## 8. Completion Criteria

### QA Checklist (Lead verifies after all tasks complete)
- [ ] All 7 tasks status: completed
- [ ] All build tasks (T-001 through T-005) completed successfully
- [ ] All validation tasks (T-006, T-007) completed with reports
- [ ] Validation reports show all FUNCTIONAL checks passing
- [ ] No unresolved escalations
- [ ] All files from architecture.json folder_structure exist
- [ ] No placeholder tokens (TODO, FIXME, lorem ipsum) in any generated file

### Build Verification
- [ ] npm install succeeds without errors (root package.json)
- [ ] npm install succeeds in server/ directory
- [ ] npx tsc --noEmit succeeds (TypeScript compilation check)
- [ ] npm run build succeeds (Vite production build)
- [ ] npx vitest run succeeds (all tests pass)
- [ ] npx prisma generate succeeds (Prisma client generation)

### Final Status
Write to .claude/status/implementation-status.json:
```json
{
  "operation": "implementation",
  "version": "1.0",
  "status": {
    "current": "completed",
    "started_at": "ISO-8601",
    "completed_at": "ISO-8601"
  },
  "progress": {
    "percentage": 100,
    "step": "Complete",
    "message": "Implementation finished. All tasks completed and validated."
  },
  "output": {
    "files_created": ["list of all generated file paths"],
    "validation_report": ".claude/implementation/validation-report.json",
    "backend_validation_report": ".claude/implementation/backend-validation-report.json",
    "team_summary": {
      "teammates": ["builder-infra", "builder-backend", "builder-frontend", "validator-frontend", "validator-backend"],
      "total_tasks": 7,
      "tasks_completed": 7,
      "validation_pass_rate": "100%"
    }
  },
  "error": null
}
```

### Cleanup
  DELETE .ba/triggers/implementation-request.json
  KEEP all artifacts (.claude/implementation/, .claude/skills/implementation/)