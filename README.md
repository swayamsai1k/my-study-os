# My Study OS — Phase 1

A responsive Next.js dashboard foundation for a personal study-management application.

## What is included in Phase 1

- Responsive desktop sidebar and mobile bottom navigation
- Dashboard overview, weekly study charts and subject progress cards
- Daily target editor (default: 4 hours)
- Today's task checklist
- Quick study timer using timestamps
- Browser-local persistence for Phase 1 dashboard state

> **Important:** This is the Phase 1 foundation, not the complete application. The sample weekly chart and subject-progress values are demonstration data. Dashboard task, target and timer state are saved in the current browser using `localStorage`; they are not yet synced to a database or available on another device. Supabase, secure authentication, real calendar/task CRUD, Excel workflows and push notifications are planned for later phases.

## Requirements

- Node.js 20.9 or newer
- npm

## Run locally

1. Extract the ZIP.
2. Open the extracted `my-study-os` folder in VS Code.
3. Open Terminal in that folder.
4. Install packages:

   ```bash
   npm install
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open http://localhost:3000

## Build check

```bash
npm run build
```

## Database design

A proposed Supabase schema is included at `supabase/migrations/0001_initial_schema.sql`. It defines profiles, subjects, topics, tasks, sessions, notes, daily reflections, notification preferences and push subscriptions, with per-user Row Level Security policies. It is a Phase 2 starting migration: review and apply it only after creating your Supabase project.

## Project structure

```text
my-study-os/
├── public/
│   ├── manifest.json
│   └── icon-placeholder.txt
├── src/
│   ├── app/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   └── components/
│       └── dashboard.tsx
├── supabase/
│   └── migrations/
│       └── 0001_initial_schema.sql
├── .env.example
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

## Next phases

1. Supabase project, schema, Row Level Security and authentication
2. Real subjects and topics CRUD
3. Study planner and calendar
4. Persistent study sessions and Pomodoro timer
5. Notes and progress tracker
6. Excel import/export
7. Analytics and daily accountability reports
8. PWA, server-scheduled reminders and Web Push
9. Settings, testing and Vercel deployment

## Environment variables

Copy `.env.example` to `.env.local` when starting Phase 2. Do not commit `.env.local`.
Never expose a Supabase service-role key in browser code.
