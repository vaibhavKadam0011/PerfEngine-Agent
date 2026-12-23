# PerfEngine-Agent

Autonomous AI Performance Engineer for React Applications.

## Overview
PerfEngine-Agent is a JavaScript-native autonomous agent designed to profile, analyze, and optimize React applications. It supports local LLMs (Ollama) and optional Groq-hosted LLMs, and uses objective benchmarking to empirically validate its own code changes.

## Core Features
1. **Local-first**: Powered by Node.js and Ollama without external databases. If configured with a Groq API key, model prompts are sent to Groq.
2. **Empirical Evaluation**: Every optimization is benchmarked via Puppeteer. If it doesn't improve metrics (like LCP or Render Time), it is automatically reverted.
3. **Local RAG**: Queries a local markdown knowledge base for React anti-patterns before generating patches.
4. **Human-In-The-Loop (HITL)**: Risk-assessed optimizations pause execution and request user approval via a real-time WebSocket dashboard.
5. **LangGraph.js**: Robust state-machine orchestration supporting branching, retries, and pausing.

## Architecture

```text
                    USER
                     │
             React Dashboard (REST/WS)
                     │
              Express Server
                     │
            LangGraph Orchestration
                     │
 ┌────────┼────────┬─────────┐
 ▼        ▼        ▼         ▼
Profiler Analyzer RAG      Ollama
 │        │        │         │
 └────────┴────────┴─────────┘
              │
         Patch Engine
              │
          Benchmark
              │
          Evaluation
              │
       ┌──────┴──────┐
     KEEP          REVERT
```

## Running the Project

Ensure you have Ollama running locally with `qwen2.5-coder`, or configure the optional Groq provider. Copy `backend/.env.example` to `backend/.env` for local configuration. Never commit your API key.

1. **Install Dependencies**
```bash
npm install
```

2. **Run Backend**
```bash
npm run dev:backend
```

3. **Run Frontend Dashboard**
```bash
npm run dev:frontend
```

4. **Run Target Application**
```bash
cd target-app && npm run dev
```

Visit `http://localhost:5173` and enter the absolute path to your local `target-app` folder to start an autonomous audit. Use a disposable workspace for testing: the agent may modify target source code.

See [project architecture](docs/architecture/project-architecture.md) for more details.
