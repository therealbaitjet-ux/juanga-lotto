# 🎰 Juanga Lotto

A production-grade 4-digit lottery web application built with Next.js 15, TypeScript, and Prisma.

## Features

- **4-Digit Lottery**: Pick any number from 0000-9999
- **Two Daily Draws**: 4:00 PM and 8:00 PM ET (DST-aware)
- **Player Portal**: Buy tickets, view history, watch animated draws
- **Admin Dashboard**: KPIs, draw history, sales metrics, system health
- **Demo Mode**: Fully functional with demo credits (default)
- **Real Money Mode**: Behind compliance gates (feature-flagged)
- **Provably Fair**: Commit-reveal system with cryptographic RNG

## Tech Stack

- **Framework**: Next.js 15 App Router + TypeScript
- **Styling**: TailwindCSS + shadcn/ui
- **State**: Zustand
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: NextAuth.js with RBAC
- **RNG**: Node.js crypto

## Quick Start

```bash
# 1. Clone and install
cd juanga-lotto
npm install

# 2. Setup database
cp .env.example .env
# Edit DATABASE_URL in .env
npx prisma migrate dev --name init
npx prisma generate

# 3. Run dev server
npm run dev
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection | required |
| `NEXTAUTH_SECRET` | JWT signing secret | required |
| `DEMO_MODE` | Enable demo credits | `true` |
| `REAL_MONEY_ENABLED` | Allow real money | `false` |
| `COMPLIANCE_REQUIRED` | Require compliance gates | `true` |

## Architecture

### Database Models
- **User**: Accounts with role-based access
- **Draw**: Scheduled draws with commit-reveal
- **Ticket**: Purchased lottery tickets
- **Transaction**: Financial ledger (cents, integer math)
- **AuditLog**: Immutable action log

### Draw Schedule
- **4:00 PM ET** - Afternoon draw
- **8:00 PM ET** - Evening draw
- DST-aware scheduling
- Idempotent draw IDs: `YYYY-MM-DD-{16|20}`

### Security
- Rate limiting middleware
- Zod input validation
- Cryptographically secure RNG (`crypto.randomInt`)
- Transactional database writes
- HTTP-only secure cookies
- CSP headers

### Compliance
⚠️ **TODO**: Before enabling REAL_MONEY_MODE:
- [ ] Obtain gambling license
- [ ] Implement KYC/AML verification
- [ ] Add responsible gambling limits
- [ ] Set up geolocation blocking
- [ ] Configure age verification
- [ ] Add self-exclusion support
- [ ] Legal review of terms of service

## API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/auth/[...nextauth]` | ALL | Authentication |
| `/api/tickets/purchase` | POST | Buy ticket |
| `/api/draw/history` | GET | Draw results |
| `/api/draw/run` | POST | Trigger draw (admin) |
| `/cron/draw` | GET | Scheduled draw execution |

## License

MIT - See LICENSE for details.

---

⚠️ **LEGAL NOTICE**: This software is provided for educational/demo purposes. Running a real-money lottery requires proper licensing and compliance with local gambling regulations. Always consult legal counsel before enabling real money features.
