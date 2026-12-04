# NexusAI Frontend — Design System & Architecture Standards

This document defines the mandatory UI/UX design system, Zustand state architecture, API/Socket client conventions, and code standards for the NexusAI Next.js frontend (`frontend/`). All future UI features and agent tasks must strictly adhere to these rules.

---

## 1. Tech Stack

- **Framework:** Next.js 15 (App Router, `src/` directory, `@/*` path alias) + React 19 + TypeScript (`strict: true`)
- **Styling:** Tailwind CSS (`darkMode: "class"`, defaulting to Dark Mode) + `clsx` + `tailwind-merge` (`cn()`)
- **Icons & Motion:** `lucide-react`, `framer-motion`
- **Kanban & Charts:** `@hello-pangea/dnd`, `recharts`
- **State & Networking:** `zustand` (with `persist` middleware for auth), `axios`, `socket.io-client`
- **Notifications:** `sonner`

---

## 2. Linear.app-Inspired Design System

### Color Palette
- **Dark Mode (Default, `<html class="dark">`):**
  - Canvas Background: `#09090B` (Obsidian)
  - Elevated Surface / Cards / Modals: `#18181B` (Zinc 900)
  - Secondary Surface / Hover / Inputs: `#111114` / `#27272A`
  - Crisp Hairline Borders: `1px solid #27272A`
  - Primary Accent: `#6366F1` (Electric Indigo) with subtle indigo glow (`shadow-glow`)
  - Primary Text: `#FAFAFA`, Muted Text: `#A1A1AA`, Subtle Text: `#71717A`
- **Light Mode:**
  - Canvas Background: `#FAFAFA`
  - Elevated Surface / Cards: `#FFFFFF`
  - Crisp Hairline Borders: `1px solid #E4E4E7`
  - Primary Accent: `#4F46E5` / `#6366F1`
  - Primary Text: `#09090B`, Muted Text: `#52525B`

### Priority Pills (Subtle Glow Standard)
- `LOW`: Slate/Emerald subtle tint (`border-zinc-500/30 bg-zinc-500/10 text-zinc-400`)
- `MEDIUM`: Electric Indigo / Sky subtle tint (`border-indigo-500/35 bg-indigo-500/10 text-indigo-400`)
- `HIGH`: Amber subtle glow (`border-amber-500/35 bg-amber-500/10 text-amber-400`)
- `URGENT`: Rose/Red subtle glow (`border-rose-500/40 bg-rose-500/15 text-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.25)]`)

### Typography
- **UI Sans:** `Inter` (`var(--font-inter)`)
- **Technical / Data Mono:** `JetBrains Mono` (`var(--font-jetbrains-mono)`) — always use `font-mono` for short task IDs (e.g., `NX-4A2F`), estimated hours (`4.5h`), counts, and timestamps.

### Interaction & Motion Principles
- Crisp 1px borders, minimal visual clutter, generous breathing room, and subtle glassmorphism on modals/auth surfaces.
- Use `framer-motion` sparingly for intentional transitions (modal open/close, auth card entrance, tab switches, sidebar collapse) with short durations (`150ms–260ms`).

---

## 3. Folder Structure (`frontend/src/`)

```text
frontend/src/
├── app/
│   ├── layout.tsx              # Fonts (Inter, JetBrains Mono), ThemeProvider, Toaster
│   ├── globals.css             # Tailwind layers, theme variables, scrollbars
│   ├── page.tsx                # Root redirect -> /dashboard or /login
│   ├── login/page.tsx          # Glassmorphic sign-in view
│   ├── register/page.tsx       # Glassmorphic sign-up view
│   └── dashboard/
│       ├── layout.tsx          # Auth guard + App Shell + Socket.io sync
│       └── page.tsx            # Active workspace tabs (Kanban, AI Co-Pilot, Analytics)
├── components/
│   ├── providers/              # ThemeProvider & AppProviders
│   ├── layout/                 # Collapsible Sidebar, Topbar, WorkspaceSwitcher, ThemeToggle
│   ├── modals/                 # CreateWorkspaceModal, InviteMemberModal
│   └── ui/                     # Reusable primitives (RoleBadge, PriorityBadge, Avatar)
├── lib/
│   ├── api.ts                  # Axios instance, JWT interceptor, 401 redirect handler
│   ├── socket.ts               # Authenticated Socket.io singleton & room helpers
│   └── utils.ts                # cn(), formatters, error extraction
├── store/
│   ├── useAuthStore.ts         # Auth session, JWT persistence, login/register/logout/fetchMe
│   ├── useWorkspaceStore.ts    # Workspaces, active workspace/board, members, logs, RT updaters
│   └── useThemeStore.ts        # Dark/Light mode preference (defaults to "dark")
└── types/
    └── index.ts                # Shared DTOs aligned 1:1 with backend Prisma & API responses
```

---

## 4. Zustand State Rules

1. **Single Source of Truth:**
   - `useAuthStore` owns `user`, `token`, `isHydrated`, `isLoading`, and auth actions (`login`, `register`, `logout`, `fetchMe`). Persist ONLY `token` and `user` in `localStorage` under `nexusai-auth`.
   - `useWorkspaceStore` owns `workspaces`, `activeWorkspace`, `activeBoard`, `members`, `activityLogs`, `activeTab`, and real-time mutation reducers (`handleTaskCreated`, `handleTaskUpdated`, `handleTaskDeleted`, `handleColumnUpdated`, `handleActivityCreated`, `handleBoardRefreshed`).
2. **No Stale Cross-Tenant State:** Always call `useWorkspaceStore.getState().reset()` on `logout()` and disconnect Socket.io immediately.
3. **Hydration Safety:** In Next.js App Router, always wait for `isHydrated` before redirecting inside protected route guards so SSR/CSR hydration never flashes `/login` for authenticated users.
4. **Immutable Updates:** Never mutate arrays or nested board/column objects in place inside Zustand actions; return clean copies so React re-renders predictably.

---

## 5. API & Socket.io Conventions

- **API Client (`src/lib/api.ts`):**
  - Never call raw `fetch()` or instantiate separate `axios.create()` clients in components. Always import `api` from `@/lib/api`.
  - All backend endpoints follow `{ success: true, data: ... }` and `{ success: false, error: { code, message, details? } }`. Use `getApiErrorMessage(err)` from `@/lib/api` for uniform toast notifications.
  - On HTTP `401` (outside `/auth/login` and `/auth/register`), automatically clear auth state, disconnect Socket.io, and redirect to `/login`.
- **Socket.io (`src/lib/socket.ts`):**
  - Authenticate via `auth: { token }` on handshake.
  - Join only the currently active `workspace:<workspaceId>` room (`workspace:join`) and leave the previous room (`workspace:leave`) when switching workspaces.
  - Wire Socket.io listeners directly to `useWorkspaceStore` real-time reducers so all connected tabs stay instantaneously synchronized.

---

## 6. RBAC UI Rules

- Mirror backend RBAC gracefully in the UI (never rely on UI hiding as security — backend enforces all rules):
  - `ADMIN`: Can invite `ADMIN`, `MANAGER`, or `MEMBER`; create columns; delete any task.
  - `MANAGER`: Can invite `MEMBER` only; create columns; delete any task.
  - `MEMBER`: Can create/update/move tasks, use AI Co-Pilot, view Analytics, and delete own assigned tasks.

