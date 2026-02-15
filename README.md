# Cosmic Dream Journal ✨🌙

An ethereal dream journaling experience with AI-powered interpretation, artwork generation, and audio narration.

## Features

- 🌙 **Dream Journaling** - Record your dreams with titles, descriptions, and mood tags
- 🔮 **AI Interpretation** - Get mystical, Jungian-inspired dream interpretations
- 🎨 **Dream Artwork** - Generate surreal AI artwork based on your dreams
- 🔊 **Audio Narration** - Listen to your dreams with text-to-speech
- ⭐ **Favorites** - Star your most meaningful dreams
- 🌌 **Cosmic UI** - Beautiful animated starfield background with smooth animations

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4 + shadcn/ui
- **Database**: Prisma ORM (SQLite locally, in-memory on serverless)
- **Animations**: Framer Motion
- **AI**: Custom AI integration for dream analysis

## Getting Started

### Local Development

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Initialize the database:
   ```bash
   npm run db:push
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

### Vercel Deployment

1. Push this repository to GitHub
2. Import the project in [Vercel](https://vercel.com)
3. Deploy!

## Project Structure

```
├── prisma/
│   └── schema.prisma      # Database schema
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── dreams/    # API routes
│   │   ├── globals.css    # Global styles
│   │   ├── layout.tsx     # Root layout
│   │   └── page.tsx       # Main page
│   ├── components/ui/     # UI components
│   ├── hooks/             # Custom hooks
│   └── lib/
│       ├── db.ts          # Database client
│       └── utils.ts       # Utility functions
├── public/                # Static assets
└── package.json           # Dependencies
```

## License

MIT
