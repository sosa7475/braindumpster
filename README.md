# BrainDump

AI-powered voice note and second-brain mobile app. Speak your thoughts → transcribed, summarized, tagged, and visualized as an interactive node graph of related ideas.

- **Mobile**: React Native + Expo (SDK 51), Expo Router, NativeWind
- **Backend**: Node.js + Express, deployed to Vercel/Railway
- **Database**: Neon PostgreSQL (serverless) via Drizzle ORM
- **AI**: OpenAI Whisper (transcribe), Anthropic Claude (summarize + link), ElevenLabs (TTS)

## Repo layout

```
braindump/
├── app/                 # Expo Router screens
├── components/          # Reusable mobile components
├── lib/                 # Mobile client services (api, whisper, claude, elevenlabs)
├── server/              # Node/Express API + Drizzle schema
├── assets/              # Fonts, images
├── app.json             # Expo config
├── eas.json             # EAS build profiles
└── package.json
```

## Getting started

### 1. Install

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env` and fill in:

```bash
cp .env.example .env
```

Required for the server:
- `DATABASE_URL` — Neon Postgres connection string
- `OPENAI_API_KEY` — for Whisper transcription

Optional (gracefully disabled when absent):
- `ANTHROPIC_API_KEY` — for Claude summarization + link extraction
- `ELEVENLABS_API_KEY` — for TTS playback

For the mobile app, set `EXPO_PUBLIC_API_URL` to your deployed backend URL.

### 3. Database

Generate and run migrations:

```bash
npm run db:generate
npm run db:migrate
```

### 4. Run

```bash
# Backend (port 3001)
npm run server

# Mobile (Expo)
npm run start
```

### 5. Build for TestFlight / Play

```bash
eas build --platform ios --profile preview
eas build --platform android --profile preview
```

## Architecture notes

- **Device-id auth**: mobile sends `X-Device-ID` header; server upserts a user row on first request. No accounts in MVP.
- **Graceful degradation**: if Anthropic or ElevenLabs keys are missing, those endpoints return `501` and the mobile app skips that step.
- **Optimistic UI**: dumps are written to local `expo-sqlite` immediately; server response patches in `summary`, `tags`, and `links`.
- **Graph**: Claude is asked to compare each new dump against the most recent 50 summaries and emit weighted relationship links. D3 force simulation runs on the client; rendered with `react-native-svg`.
