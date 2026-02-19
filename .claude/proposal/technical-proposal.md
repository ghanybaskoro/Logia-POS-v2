# Technical Proposal — POS Restoran UMKM Logia

**Generated:** 2026-02-19 | **App Type:** Offline-First PWA | **Complexity:** Complex

---

## Executive Summary

This proposal defines the complete technical specification for POS Restoran UMKM Logia, an offline-first Point of Sale system for Indonesian UMKM restaurants. The system serves 3 roles (Owner, Waiter/Cashier, Chef) across 4 distinct interfaces with 17 screens.

**Key architectural decision:** All core features work entirely offline using IndexedDB (Dexie.js) on the client device. A server with PostgreSQL provides cloud backup and multi-device sync when internet is available. Authentication, orders, payments, inventory, and shift management all function without network connectivity.

**Coverage:** All 12 must-have features are fully covered. All 5 should-have and 1 could-have features are also mapped. **0 blocking gaps identified.**

**16 decisions require approval** before implementation can proceed.

---

## 1. Data Model

### Entity Summary (18 entities, 156 fields)

| Entity | Type | Fields | Source Features | Key Purpose |
|--------|------|--------|----------------|-------------|
| User | standard | 10 | F-009, F-008, F-015 | Staff accounts with roles and PIN |
| UserPermission | standard | 6 | F-008 | Per-user toggleable permissions |
| Category | standard | 5 | F-014, F-005 | Menu item categories |
| MenuItem | standard | 9 | F-005, F-001 | Dishes/drinks with pricing |
| Recipe | standard | 7 | F-006 | Cooking guide per menu item |
| RecipeIngredient | standard | 7 | F-006, F-004 | Ingredients linked to inventory |
| RecipeStep | standard | 5 | F-006 | Step-by-step cooking instructions |
| InventoryItem | standard | 7 | F-004, F-012 | Stock tracking with thresholds |
| StockMovement | standard | 8 | F-004 | Audit log for stock changes |
| Table | standard | 8 | F-010, F-001 | Physical tables with status |
| Order | standard | 14 | F-001, F-002, F-003, F-017 | Customer orders with state machine |
| OrderItem | standard | 9 | F-001 | Line items with price snapshot |
| Shift | standard | 18 | F-015 | Cash register shift sessions |
| Transaction | standard | 18 | F-003, F-016, F-011 | Payment records with PPN |
| VoidRecord | standard | 10 | F-017 | Immutable void audit trail |
| Discount | standard | 8 | F-018 | Promo/discount rules |
| Settings | singleton | 8 | F-016 | PPN, restaurant info, receipts |
| PaymentMethodConfig | standard | 10 | F-016, F-003 | QR codes, bank info per provider |

### Key Relationships
- **Order** belongs to Table, User (waiter), optionally Discount
- **OrderItem** belongs to Order and MenuItem (denormalized name for history)
- **Transaction** belongs to Order, Shift, User (cashier)
- **RecipeIngredient** links Recipe to InventoryItem (stock deduction)
- **StockMovement** tracks all inventory changes with audit trail

### State Machines
- **Order.status:** pending → cooking → ready → served → paid (also: pending → cancelled, paid → voided)
- **Shift.status:** open → closed (one-way, immutable after close)

### Data Model Decisions

| ID | Decision | Default |
|----|----------|---------|
| D-001 | OrderItem denormalized menuItemName | A: Keep denormalized |
| D-002 | Transaction snapshots PPN rate per transaction | A: Snapshot (F-016 required) |
| D-003 | PaymentMethodConfig as separate entity | A: Separate entity |
| D-004 | Recipe decomposed into child entities | A: Separate entities |
| D-005 | Table status stored vs computed | A: Stored (offline perf) |

---

## 2. API Design

### Endpoint Summary (58 endpoints)

| Method | Count | Description |
|--------|-------|-------------|
| GET | 24 | List, detail, dashboard, export endpoints |
| POST | 19 | Create, action (login, cancel, void, restock, print) |
| PATCH | 11 | Update (partial) |
| PUT | 1 | Bulk replace (permissions) |
| DELETE | 3 | Remove (category, menu item, recipe) |

### Endpoints by Domain

**Authentication (3):** Login, PIN verify, user CRUD
**Users (5):** List, get, create, update, permissions
**Categories (4):** CRUD operations
**Menu Items (5):** CRUD + filtered list
**Recipes (6):** CRUD + lookup by menu item
**Inventory (6):** CRUD + restock + adjust
**Tables (2):** List + update config
**Orders (7):** CRUD + add items + status update + cancel + kitchen queue
**Shifts (6):** Open, close, active, list, detail, print report
**Transactions (6):** Create payment, list, detail, void, export, print receipt
**Discounts (3):** CRUD operations
**Settings (2):** Get + update (singleton)
**Payment Methods (2):** List + update config
**Dashboard (2):** Summary KPIs + low stock alerts

### Storage Strategy
- **Primary:** IndexedDB (Dexie.js) — all operations run locally
- **Sync:** REST API at `/api/v1` — background sync to PostgreSQL when online
- **Auth:** Local JWT for offline, server JWT for sync API

### API Decisions

| ID | Decision | Default |
|----|----------|---------|
| D-010 | paymentMethod as free-form string | A: String (flexible) |
| D-011 | Client-side receipt template (offline) | A: Client-side |

---

## 3. Tech Stack

### Stack Overview

| Layer | Choice | Source | Rationale |
|-------|--------|--------|-----------|
| Frontend | React 18 + TypeScript | default | No override signals. Strong PWA ecosystem. |
| Styling | Tailwind CSS 3 | default | Rapid UI dev, dark theme mapping. |
| State | **Zustand** | override:nfr | 13 entities + real-time cross-interface state |
| Routing | React Router v6 | default | Nested layouts for 4 interfaces. |
| Client DB | **IndexedDB (Dexie.js)** | override:nfr | Offline-first. Browser-native persistence. |
| PWA | **Workbox + vite-plugin-pwa** | override:nfr | Offline capability + installable on tablets. |
| Backend | Express.js 4 + TypeScript | default | 5 concurrent users, sync API only. |
| Server DB | PostgreSQL 16 | override:nfr | Cloud sync/backup for multi-device. |
| ORM | Prisma 5 | default | Type-safe DB access for sync server. |
| Auth | **Local JWT + bcrypt** | override:nfr | No-internet auth requirement. |
| Validation | Zod 3 | default | Shared client/server validation. |
| Testing | Vitest + RTL + Supertest + Playwright | default | Full coverage across layers. |
| Bundler | Vite 5 | default | Fast HMR, PWA plugin integration. |

### Key Packages
- **dexie** — IndexedDB wrapper for offline data
- **recharts** — Dashboard charts (S-008)
- **xlsx** — Excel export (F-013)
- **lucide-react** — Icons matching layout spec
- **date-fns** — Date manipulation for timers, reports
- **uuid** — Offline-safe ID generation

### Tech Stack Decisions

| ID | Decision | Default |
|----|----------|---------|
| D-050 | Frontend: React 18 | React 18 |
| D-051 | State: Zustand (override from Context) | Zustand |
| D-052 | Database: PostgreSQL + IndexedDB | Dual database |
| D-053 | Auth: Local-first JWT + bcrypt | Local JWT |
| D-054 | Deployment: PWA with Workbox | PWA |

---

## 4. Architecture

### Pattern
Offline-first PWA with 4 interface layouts served from a single React SPA.

### Folder Structure
```
src/
  pages/           17 page components (auth, dashboard, pos, kitchen, admin)
  components/      Reusable UI (ui, layout, order, kitchen, payment, shift, admin, common)
  stores/          4 Zustand stores (auth, order, shift, ui)
  db/              Dexie database, hooks, seed data
  services/        8 service modules (auth, order, payment, inventory, shift, sync, print, export)
  types/           TypeScript interfaces and enums
  utils/           Currency, date, validation, UUID
  hooks/           Custom hooks (auth, permissions, PIN gate, shift, online status)
  routes/          Route config and guards
  config/          Constants and default permissions
  assets/          Images, sounds

server/
  src/routes/      Sync API routes
  src/middleware/   JWT verification, validation
  src/services/    Sync conflict resolver

prisma/            Schema and migrations
tests/             Unit, component, API, E2E
public/            PWA manifest and icons
```

### 4 Interface Layouts
1. **DashboardLayout** — Fullscreen grid, post-login hub (S-016)
2. **PosLayout** — Bottom tabs + shift status bar (S-002 to S-005, S-014)
3. **KitchenLayout** — Fullscreen minimal for kitchen display (S-006, S-007)
4. **AdminLayout** — Sidebar navigation for admin (S-008 to S-013, S-017)

### 4 Route Guards
1. **AuthGuard** — Valid JWT required (all routes except /login)
2. **RoleGuard** — Role-based access control
3. **PinGateGuard** — PIN re-verify when entering POS from outside
4. **ShiftGuard** — Active shift required for payment

### Auth Flow (Offline-First)
1. User enters credentials → validate against local IndexedDB
2. bcrypt comparison in Web Worker (non-blocking)
3. JWT generated locally with device-bound secret
4. Token stored in Zustand + sessionStorage
5. PIN re-verification for POS entry from non-POS screens
6. 12-hour token expiry

### Data Flow
- **Local:** Component → Service → IndexedDB (Dexie) → Live query → Re-render
- **Cross-interface:** Service → Zustand store → All subscribed components
- **Sync:** Background process detects online → batch push/pull with server

### Architecture Decisions

| ID | Decision | Default |
|----|----------|---------|
| D-060 | 4 nested interface layouts | Nested layouts |
| D-061 | Device-local JWT signing secret | Device-local |
| D-062 | Last-write-wins sync strategy | LWW |
| D-063 | Close Shift standalone (no nav) | Standalone |

---

## All Decisions Requiring Approval (16 total)

| ID | Domain | Decision | Recommendation |
|----|--------|----------|----------------|
| D-001 | Data Model | Denormalized menuItemName in OrderItem | Keep denormalized |
| D-002 | Data Model | Snapshot PPN rate per transaction | Snapshot (required) |
| D-003 | Data Model | Separate PaymentMethodConfig entity | Separate entity |
| D-004 | Data Model | Recipe child entities (ingredients + steps) | Separate entities |
| D-005 | Data Model | Stored table status | Stored |
| D-010 | API | Payment method as string | Free-form string |
| D-011 | Architecture | Client-side receipt template | Client-side |
| D-050 | Frontend | React 18 framework | React 18 |
| D-051 | Frontend | Zustand state management | Zustand |
| D-052 | Database | PostgreSQL + IndexedDB | Dual database |
| D-053 | Auth | Local-first JWT + bcrypt | Local JWT |
| D-054 | Deployment | PWA with Workbox | PWA |
| D-060 | Architecture | Nested layout routing | Nested layouts |
| D-061 | Security | Device-local JWT secret | Device-local |
| D-062 | Sync | Last-write-wins conflict resolution | LWW |
| D-063 | Navigation | Close Shift standalone page | Standalone |

---

## Coverage Summary

| Priority | Fully Covered | Partially | Gap | Total |
|----------|:------------:|:---------:|:---:|:-----:|
| Must Have | 12 | 0 | 0 | 12 |
| Should Have | 5 | 0 | 0 | 5 |
| Could Have | 1 | 0 | 0 | 1 |
| **Total** | **18** | **0** | **0** | **18** |

**No blocking gaps.** All features have entity mappings, API endpoints, and business rules attached.

---

## Next Steps

1. **Review** this technical proposal and the detailed JSON files
2. **Approve or modify** the 16 pending decisions
3. **Proceed to implementation** via BA Agent → triggers implementation-setup
