import { writeFile, mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

const downloads = join(homedir(), 'Downloads')
await mkdir(downloads, { recursive: true })

const md = `# Adhikar Setu — Platform Overview

> A secure, citizen-first digital platform for welfare policy implementation:
> dynamic registries, decentralized verification, direct-benefit oversight, and
> community accountability.

Live URL: https://sabka-adhikar.vercel.app

---

## 1. What it is

**Adhikar Setu** ("Rights Bridge") is a governance/welfare web app that lets
citizens report local problems, propose suggestions, verify their identity, and
organize into community groups — while giving officials a transparent oversight
layer. It is built as a production Next.js app deployed on Vercel with a hosted
PostgreSQL (Neon) database.

## 2. Core features

| Area | What it does |
|------|--------------|
| **Citizen Dashboard** | Personal home for reports, suggestions, achievements and verification status. |
| **Report a Problem** | Citizens file grievances against a welfare scheme/official. Stored in the DB and viewable by oversight. |
| **Suggestions** | Citizens propose policy improvements. |
| **Peer Connect (Communities)** | Public, persistent community groups where任何人 can post messages. Groups and messages are stored in the real database. |
| **Achievements** | Gamified civic-engagement badges. |
| **Aadhaar Verification** | Two methods: upload an Aadhaar PDF (Verhoeff checksum + in-document number match) or paste Offline e-KYC XML. Confirms the resident is real. |
| **Oversight / Transparency** | Public features page + oversight section describing how records stay auditable. |

## 3. Accounts & authentication

- **NextAuth (Auth.js)** with a Credentials provider (email + password) and
  optional Google sign-in.
- Passwords are hashed with **scrypt** and stored on the \`User\` table
  (\`passwordHash\`). First sign-in for legacy accounts sets the hash.
- Session is JWT-based (\`session\` strategy).

### Demo mode
- Controlled by the \`DEMO_MODE\` / \`NEXT_PUBLIC_DEMO_MODE\` env vars.
- When on: the login page shows a **"Try demo (no password)"** button, and
  Aadhaar verification is **mocked** (returns verified without a real document
  check). Groups, grievances, and moderation remain fully real.
- Turn it off by setting both vars to \`false\` and redeploying.

## 4. Safety & moderation (Peer Connect)

Messages posted to community groups are screened before they are accepted:

- **Multilingual static blocklist** covering English plus Indian languages
  (Hindi/Urdu, Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati, Punjabi,
  Marathi) in romanised and native scripts, as well as Spanish, Portuguese,
  French, Italian, German, Russian (translit), Filipino and Arabic (translit).
- **Normalization** so obfuscation is caught: leet-speak (\`sh1t\` → \`shit\`),
  punctuation stripping (\`f*u*c*k\` → \`fuck\`), and collapse of elongated
  letters (\`fuuuck\` → \`fuck\`).
- **LLM moderation** via Groq (\`openai/gpt-oss-20b\`) for typos and variants
  that the static list can't catch (e.g. \`fucj you\`). Strict, multilingual prompt.
- **Escalating bans:** a slur triggers a ban of \`offenseCount × 5 minutes\`
  (5 → 10 → 15 …). Posting while banned is rejected with the remaining time.

## 5. Tech stack

- **Framework:** Next.js (App Router) + React.
- **Auth:** NextAuth / Auth.js (Credentials + Google).
- **Database:** Prisma ORM on **Neon** (serverless Postgres). Tables are
  auto-created at runtime via a raw-SQL bootstrap (\`ensureDb\`) since the local
  machine can't reach the Neon pooler.
- **Email:** Resend (\`RESEND_FROM\` = onboarding@resend.dev test sender; invites
  fall back to \`mailto:\` when server send fails).
- **AI moderation:** Groq chat completions.
- **Styling:** Tailwind CSS, mobile-responsive (Peer Connect is flex-col on
  phones, flex-row on desktop).

## 6. Environment variables (Vercel)

| Var | Purpose |
|-----|---------|
| \`DATABASE_URL\` | Neon Postgres connection string. |
| \`NEXTAUTH_SECRET\` | Session signing secret. |
| \`GOOGLE_CLIENT_ID\` / \`GOOGLE_CLIENT_SECRET\` | Optional Google sign-in. |
| \`RESEND_API_KEY\` / \`RESEND_FROM\` | Transactional email. |
| \`LLM_API_KEY\` | Groq key for AI moderation. |
| \`LLM_MODEL\` | Moderation model (default \`openai/gpt-oss-20b\`). |
| \`DEMO_MODE\` / \`NEXT_PUBLIC_DEMO_MODE\` | Toggle the demo experience. |

## 7. How to run locally

\`\`\`bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
\`\`\`

Database tables are created automatically on first request via \`ensureDb\`.

## 8. Deployment

\`\`\`bash
vercel deploy --prod --yes
\`\`\`

The app is already deployed at https://sabka-adhikar.vercel.app.

---

*Generated explainer — Adhikar Setu civic-governance platform.*
`

const file = join(downloads, 'Adhikar-Setu-Overview.md')
await writeFile(file, md, 'utf8')
console.log('Wrote', file)
