# CraftyAI

A responsive web app for kids 8–12 that acts as a conversational AI craft companion. Kids chat with the AI about supplies, mood, or project ideas, and the AI guides them through making something.

## Stack

- **Backend:** Node.js + Express + TypeScript, JSON-file database (abstracted), Anthropic AI (abstracted), JWT auth
- **Frontend:** React + Vite + TypeScript + Tailwind CSS, responsive (mobile + tablet)

## Getting started

```bash
# Install dependencies (root + workspaces)
npm install

# Configure env files
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Edit backend/.env and set ANTHROPIC_API_KEY

# Seed a demo user (username: elaina, pin: 1234)
npm run seed

# Run backend (:3001) and frontend (:5173) concurrently
npm run dev
```

Open http://localhost:5173.

## Layout

```
backend/   Express API, prompts, AI + DB abstractions
frontend/  Vite + React + Tailwind app
reference/ Design + prompt + conversation references
```

## Reference docs

- [reference/design.md](reference/design.md) – visual style guide
- [reference/prompts.md](reference/prompts.md) – AI prompt architecture
- [reference/conversations.md](reference/conversations.md) – sample conversations
