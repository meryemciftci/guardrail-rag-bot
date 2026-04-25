# LexGuard — Guardrail RAG Bot

A legal information chatbot with prompt injection defense, built for the Prompt Engineering graduate course.

## Screenshots

![Main interface]<img width="1915" height="861" alt="rag-project" src="https://github.com/user-attachments/assets/6da50e9a-0bde-4f5f-bc2f-93e31eba48dd" />

![Attack blocked]<img width="1903" height="859" alt="rag-project-1" src="https://github.com/user-attachments/assets/e2c089e3-9ac8-44fb-91f2-b9355d1aef88" />

![Legal query]<img width="1902" height="862" alt="rag-project-2" src="https://github.com/user-attachments/assets/00d0c0cd-eebd-4330-954d-d8558f934f3e" />

## Architecture

```
User Input → Guardrail LLM → [BLOCKED] or Cleaned Query → RAG Retrieval → Main LLM → Response
```

## Features

- Prompt injection attack detection and blocking
- RAG-based retrieval from 13 Turkish law documents
- Live pipeline visualization
- Covers: Inheritance, Tenancy, Labor, Consumer and Contract Law

## Tech Stack

- React 18 + Vite
- Groq API (llama-3.3-70b-versatile)
- Custom BM25-style retrieval

## Setup

```bash
npm install
cp .env.example .env   # add your Groq API key
npm run dev
```



