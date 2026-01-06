# Restaurant Picker 🍽️

A social restaurant picker app built with Nuxt 4 and Supabase. Create groups with friends, search restaurants by location, and let the spinner decide where to eat!

## Features

- **Group System** — Create groups and invite friends with shareable codes
- **Location Search** — Find restaurants by city or within a specific distance
- **Random Picker** — Spin the carousel to randomly select a restaurant
- **Pick History** — Track where your group has eaten

## Tech Stack

- [Nuxt 4](https://nuxt.com) — Vue framework with SSR
- [Nuxt UI](https://ui.nuxt.com) — Component library with Tailwind CSS
- [Supabase](https://supabase.com) — Authentication & PostgreSQL database
- [Pinia](https://pinia.vuejs.org) — State management
- [VueUse](https://vueuse.org) — Utility composables

## Setup

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project

### Environment Variables

Copy `.env.example` to `.env` and add your Supabase credentials:

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
```

### Database Setup

Run the SQL migrations in your Supabase SQL Editor:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_row_level_security.sql`

### Install Dependencies

```bash
npm install
```

## Development

Start the development server on `http://localhost:3000`:

```bash
npm run dev
```

## Production

Build the application for production:

```bash
npm run build
```

Preview production build locally:

```bash
npm run preview
```

## License

MIT
