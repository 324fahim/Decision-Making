# Clarity Engine - Privacy-First Decision-Making AI

## Original Problem Statement
Build a Decision-Making AI "Clarity Engine" (not a chatbot) that helps users think better through structured analysis. Core concept: People don't want answers, they want confidence they won't regret the decision later.

## User Personas
- **Final-year students**: Career decisions, job offers
- **Early-career professionals**: Job changes, skill development
- **Founders**: Business pivots, investments, partnerships

## Core Requirements (Static)
1. **Decision Canvas**: Input options, pros/cons, fears, non-negotiables
2. **Bias Detection Engine**: Flag emotional bias, fear-based thinking, social pressure
3. **Scenario Simulation**: Best/worst/most likely case with probability ranges
4. **Values Alignment Score**: Match decisions to user-defined values
5. **Decision Confidence Meter**: Confidence %, Risk %, Regret likelihood

## What's Been Implemented (January 2025)

### Backend (FastAPI + MongoDB)
- [x] JWT + Google OAuth authentication
- [x] User management with values storage
- [x] Decision CRUD operations
- [x] AI analysis endpoint using GPT-5.2 (Emergent LLM Key)
- [x] Stats/analytics endpoints

### Frontend (React + Tailwind + Shadcn UI)
- [x] Landing page with premium dark theme
- [x] Auth pages (login/register/Google OAuth)
- [x] Values setup page (6 values with 1-10 sliders)
- [x] Dashboard with stats and decision list
- [x] 5-step decision wizard
- [x] Decision results page with tabs (Overview, Biases, Scenarios, Values)

### AI Features
- [x] Bias detection (cognitive & emotional patterns)
- [x] Scenario simulation (best/worst/likely for each option)
- [x] Values alignment scoring
- [x] Decision confidence meter

## Prioritized Backlog

### P0 (Must Have) - COMPLETED
- Decision flow end-to-end
- AI analysis integration
- User authentication

### P1 (Should Have) - Pending
- Decision history insights
- Export decisions to PDF
- Share anonymized decisions

### P2 (Nice to Have) - Future
- Weekly clarity check-ins
- Pattern recognition across decisions
- Team decision modeling

## Tech Stack
- Frontend: React 19, Tailwind CSS, Shadcn UI
- Backend: FastAPI, MongoDB
- AI: GPT-5.2 via Emergent LLM Key
- Auth: JWT + Emergent Google OAuth

## Next Tasks
1. Add decision export/share functionality
2. Implement decision history insights
3. Add weekly clarity check-in reminders
4. Build pattern recognition for returning users
