# InterviewAI — Product Requirements Document

## Original Problem Statement
Build a full-stack AI-powered Mock Interview web app that simulates real interviews, provides AI-driven feedback, and tracks performance. Stack: React + Tailwind + shadcn on the frontend, FastAPI + MongoDB on the backend, OpenAI GPT-5.2 for AI. Features: dashboard, dynamic question panel, text + voice answer input (Web Speech API), live timer, AI feedback modal (confidence/clarity/technical/verdict), analytics (Recharts), resume upload + skill extraction, history, JWT + Google OAuth auth.

## User Choices
- **AI model**: OpenAI GPT-5.2 via Emergent Universal Key
- **Auth**: JWT email/password + Emergent-managed Google OAuth
- **Voice**: Web Speech API
- **Advanced features in v1**: Resume PDF upload + webcam (optional)
- **Design**: Clean & minimal professional + bold modern dark theme (Swiss/high-contrast dark)

## Architecture
- **Frontend**: React 19 (CRA + craco), Tailwind 3, shadcn/ui (Radix), Recharts, Sonner toasts, react-router v7, axios.
- **Backend**: FastAPI + motor (MongoDB) + bcrypt + PyJWT + pypdf + emergentintegrations (LlmChat).
- **Fonts**: Cabinet Grotesk (display), IBM Plex Sans (body), JetBrains Mono (mono/technical).
- **Colors**: `#09090B` base, `#18181B` surface, `#2563EB` primary.

## Implemented (v1 — Feb 2026)
- Landing page with hero, Tetris-grid feature highlights, roles grid, 3-step "how it works", CTAs.
- Auth: Register / Login (email+password, JWT), Google OAuth via Emergent (`/auth/callback` handler + `/api/auth/google/session`), `/auth/me`, logout. Cookie + Bearer fallback.
- Dashboard: welcome, 4 stat cards, recent sessions list, quick-start roles panel.
- New Interview: role picker (8 roles), difficulty (easy/medium/hard), question count (3/5/7/10), resume personalization toggle.
- Live Interview Session: focus-mode 2-pane layout, live countdown timer (3 min/question, red under 30s), voice input via Web Speech API with pulse-ring animation, optional webcam preview, per-answer submit → AI evaluation → next question, final verdict on last question.
- AI Feedback Modal: verdict badge (Selected/Rejected/Maybe with icon), radial score rings for overall, per-question accordion with bars + strengths/improvements/suggested answer.
- History: shadcn Table of all past interviews, detail dialog.
- Analytics: score trend line chart, skill radar, role bar chart, verdict pie chart (all Recharts, dark styled).
- Resume: drag-and-drop PDF uploader, skills chips, summary, suggested roles.

## Backend Endpoints (all under `/api`)
- `POST /auth/register`, `POST /auth/login`, `POST /auth/google/session`, `GET /auth/me`, `POST /auth/logout`
- `POST /interviews/generate-questions`, `POST /interviews/evaluate`, `POST /interviews/verdict`
- `POST /interviews/save`, `GET /interviews`, `GET /interviews/stats`, `GET /interviews/{id}`
- `POST /resume/upload`, `GET /resume`

## Test Coverage (iteration 1)
- Backend: 15/15 pytest tests pass (auth, AI endpoints, CRUD, stats, resume upload).
- Frontend: E2E signup → dashboard → interview → feedback → history → analytics verified.

## Backlog (Next Steps)
### P0
- Add toast-style handling for recognition errors on Safari/Firefox (Web Speech API not supported).
### P1
- face-api.js real-time emotion detection (infer confidence from facial expression during answer).
- Resume text preview + ability to delete/reset.
- Email verification / password reset flow.
- Progress save: persist partial interview answers if user closes tab.
### P2
- Leaderboard / gamification (weekly top scorers).
- Shareable read-only interview report links.
- Billing/subscription for premium tiers.
- Interview templates library (FAANG-specific packs, behavioral STAR, etc.).

## Known Notes
- `JWT_SECRET` in `.env` is a placeholder — rotate before production.
- CORS currently `*` — restrict to deployed origin at deploy time.
- `emergentintegrations` LlmChat has no explicit timeout; may hang up to provider default.
