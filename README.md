# Pilot — AI Agent

A **tool-using AI agent** that answers questions by calling real tools and **showing its work** — every tool call and result is visible, step by step.

🔗 **Live demo:** _(add Vercel URL after deploy)_

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![AI SDK](https://img.shields.io/badge/Vercel_AI_SDK-6-7c6cff) ![Gemini](https://img.shields.io/badge/Google_Gemini-free_tier-c084fc)

## What it does

Ask Pilot a question and it decides which tools to use, calls them in sequence, then summarizes the answer. The UI streams each step live:

- 🧮 **Calculator** — safe arithmetic evaluation
- 📚 **Wikipedia search** — real summaries via the Wikipedia REST API
- 🌤️ **Live weather** — real current conditions via Open-Meteo (geocoding + forecast)
- 🕐 **Current time** — for any IANA timezone

> Every tool uses a **free, keyless public API** — so the agent genuinely works at **$0 cost**. The only key needed is the Gemini one that powers the agent's reasoning.

Try: _"What's the weather in Tokyo right now, and what time is it there?"_ — Pilot will geocode Tokyo, fetch live weather, look up the timezone, and combine the results.

## Why it's interesting

This demonstrates **agentic AI**: multi-step tool-calling loops, not just a single prompt. The agent reasons about *which* tool to use, chains multiple calls, observes results, and composes a final answer — the foundation of real-world AI agents.

## Tech stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| AI | Vercel AI SDK v6 + `@ai-sdk/google` (Gemini) |
| Tools | `tool()` + Zod schemas, `stopWhen: stepCountIs(6)` agent loop |
| Hosting | Vercel |

## Run locally

```bash
npm install
cp .env.example .env.local   # paste your free Gemini key
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Get a free Gemini key (no card) at <https://aistudio.google.com/apikey>.

## How it works

`/api/chat` runs `streamText` with a tool set and `stopWhen: stepCountIs(6)`, so the
model can call a tool, read the result, and keep going until it has an answer. The
browser's `useChat` hook renders each `UIMessage` part in order — reasoning, tool
calls (with their inputs/outputs), and the final markdown answer.

---

Part of [Ramit's freelance portfolio](https://github.com/ramitworks) — building AI apps, chatbots, agents, and modern web experiences.
