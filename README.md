# Nullspan

[![Node.js](https://img.shields.io/badge/Node.js-20+-blue?style=flat&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15-blue?style=flat&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?style=flat&logo=react&logoColor=white)](https://react.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**AI Ops Command Center** — a frontend MVP for monitoring LLM/API production stacks: latency, token cost, error spikes, model health, and incident feed.

All telemetry is **mock + client-side live simulation** — no provider keys or backend.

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

Released under the [MIT License](LICENSE).
