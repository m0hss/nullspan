# Nullspan

[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![pnpm](https://img.shields.io/badge/pnpm-required-F69220?style=flat-square&logo=pnpm&logoColor=white)](https://pnpm.io/)
[![License](https://img.shields.io/badge/license-private-lightgrey?style=flat-square)](#license)

Cyberpunk-styled **AI Ops Command Center** — a frontend MVP for monitoring LLM/API production stacks: latency, token cost, error spikes, model health, and incident feed.

All telemetry is **mock + client-side live simulation** — no provider keys or backend.

> **Brand accent:** Neon Blade — electric cyan `#00f0ff` + hot pink `#ff2a6d` on near-black.

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Docs](#docs)
- [License](#license)

## Features

### Command deck (`/`)

- KPI strip (RPM, p95, spend, error rate, active models)
- Switchable main chart (latency / cost / rpm / error) with live ticks
- Timeline scrubber — pause, scrub history, return to live
- Model mesh — status, sparklines, SLO burn, mute
- Cost-by-provider breakdown + alert feed (severity filters, ack)
- Model detail drawer → full model page

### Other surfaces

| Route | Description |
| --- | --- |
| `/models/[id]` | Model detail, history charts, SLO budgets |
| `/incidents` | Incident log + simulate incident |
| `/costs` | Spend overview |
| `/slos` | Per-model SLO burn overview |

### Ops chrome

- Shell: nav rail, UTC clock, `PROD` ⇄ `STAGING`, critical ping toggle, simulate incident
- ⌘K / Ctrl+K command palette (mobile: `CMD`)
- Critical flash + optional audio ping on new criticals
- `localStorage` persistence for acks, mutes, env, ping preference
- Responsive shell (mobile slide-in drawer; desktop icon rail)

## Tech stack

- [Next.js](https://nextjs.org/) 15 (App Router)
- [React](https://react.dev/) 19 + TypeScript
- [Tailwind CSS](https://tailwindcss.com/) + shadcn/ui primitives
- [Recharts](https://recharts.org/) for timeseries charts
- [pnpm](https://pnpm.io/) as the package manager

## Getting started

### Prerequisites

- Node.js 20+ (recommended)
- [pnpm](https://pnpm.io/installation)

### Install

```bash
pnpm install
```

### Development

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build

```bash
pnpm build
pnpm start
```

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start Next.js dev server |
| `pnpm build` | Production build |
| `pnpm start` | Serve production build |
| `pnpm lint` | Run ESLint |

## Docs

- [docs/product.md](docs/product.md) — product brief + shipped scope
- [docs/architecture.md](docs/architecture.md) — folder map + data flow
- [AGENTS.md](AGENTS.md) — agent workflow + non-negotiables

## License

Private / proprietary — not currently published under an open-source license.
Add a root `LICENSE` file if you want to open the repo (e.g. MIT) and swap the license badge accordingly.
