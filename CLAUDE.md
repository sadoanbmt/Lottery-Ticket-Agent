# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start development server (http://localhost:5173)
npm run build    # Production build
```

There are no test commands configured in this project.

## Architecture

This is a **React 18 + Vite + TypeScript** SPA for Vietnamese lottery (vé số) management, converted from a Figma design.

### App shell

`src/main.tsx` → `src/app/App.tsx` (RouterProvider) → `src/app/routes.ts` (createBrowserRouter)

All pages are nested under `src/app/components/Layout.tsx`, which renders a fixed sidebar nav and an `<Outlet>` for page content. Pages live at `src/app/pages/`.

### Routing

| Path | Page |
|------|------|
| `/` | Dashboard |
| `/inventory` | TicketInventory (largest page, ~55KB) |
| `/unsold` | UnsoldManagement |
| `/suppliers` | Customers |
| `/company` | CompanyManagement |
| `/agent` | AgentManagement |
| `/company-debt` | CompanyDebt |
| `/customer-debt` | CustomerDebt |

### Data layer

There is **no backend or API**. All data lives in `src/app/data/mockData.ts` as in-memory arrays exported as `mockProvinces`, `mockCustomers`, etc. Pages import directly from this file. TypeScript interfaces are in `src/app/types/index.ts`.

### UI components

`src/app/components/ui/` contains ~45 shadcn/ui components (Radix UI primitives + Tailwind styling). Use these existing components rather than installing new UI libraries. The helper `cn()` is exported from `src/app/components/ui/utils.ts` and merges Tailwind classes with `clsx` + `tailwind-merge`.

### Styling

- **Tailwind CSS v4** via `@tailwindcss/vite` plugin (no `tailwind.config.js` — configuration is in CSS)
- CSS custom properties (design tokens) are defined in `src/styles/theme.css` (light + dark mode variants)
- Entry: `src/styles/index.css` imports `fonts.css`, `tailwind.css`, `theme.css`
- Dark mode uses the `.dark` class variant

### Path alias

`@` maps to `./src`, configured in `vite.config.ts`. Use `@/app/...` for imports.

### Domain language (Vietnamese)

The domain is Vietnamese lottery distribution. Key terms used in code comments and data:
- **Ế** = unsold tickets
- **Tỉnh / tỉnh** = province (lottery draw region)
- **Đại lý** = agent/distributor
- **Công nợ** = debt/receivables
- **Tuần** = week (debt is tracked weekly)
- **Quy đổi** = converted value (unsold tickets converted to cash equivalent)
