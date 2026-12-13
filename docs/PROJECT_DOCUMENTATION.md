# Smart IT Help Desk Management System — Project Documentation

## 1. Abstract
Employees in an organisation regularly face IT problems with hardware, software and networks.
Handling these by phone or e-mail is slow and hard to track. This project is a web-based help
desk where employees raise tickets, a machine-learning model classifies each ticket and
estimates its priority, the system assigns it automatically to a suitable agent, and managers
monitor progress through statistics.

## 2. Problem statement
- Tickets raised by e-mail or phone get lost or are handled out of order.
- Someone has to read each issue and decide its type, urgency and owner.
- There is no easy view of workload, overdue tickets or resolution time.

## 3. Objectives
1. Provide one place for employees to report IT issues and follow their status.
2. Automatically categorise tickets, predict priority and suggest fixes from the text.
3. Auto-assign tickets to the least busy agent with the matching specialty.
4. Track deadlines (SLA) and show overdue tickets and average resolution time.
5. Give each role (employee, agent, admin) only the access it needs.

## 4. Scope
**In scope:** registration and login, role-based access, ticket creation, automatic
classification and assignment, status updates, comments, statistics, SLA due times.
**Out of scope (future work):** e-mail notifications, single sign-on, file attachments,
live chat, deployment hardening for a large organisation.

## 5. Technology stack
| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React (Vite), port 5173 | User interface for all roles |
| Backend | Node.js, Express (ES modules), port 5000 | REST API, authentication, business rules |
| Database | MongoDB Atlas + Mongoose | Stores users, tickets, comments |
| ML service | Python, FastAPI, scikit-learn, port 8000 | Predicts category and priority, suggests fixes |
| Auth | JWT (`jsonwebtoken`) + `bcryptjs` password hashing | Login and protected routes |
| HTTP client | axios | Express → Python service |

## 6. System architecture
```
React (5173)  ──►  Express API (5000)  ──►  MongoDB Atlas
                        │
                        └──►  FastAPI + ML model (8000)
                              returns category, priority, suggestions
```
**Flow of one ticket**
1. Employee submits title and description in React.
2. React calls `POST /api/tickets` with the JWT.
3. Express checks the token and that the role is `employee`.
4. `analyse()` (in `utils/ml.js`) calls the Python `/predict` endpoint.
5. Express picks an agent (`pickAgent`), computes `dueAt` from the priority and saves the ticket.
6. Agent updates status and comments; admin views statistics.

If the Python service is down, `analyse()` returns the defaults `Other / Medium`, so a ticket
is still saved.

## 7. Modules
**7.1 Authentication and roles** – register and login return a JWT and the user (including
`role`). Middleware `auth` verifies the token; `allow(...roles)` restricts routes.

**7.2 Ticket management** – create, list (filtered by role), update status/priority, assign,
comment.

**7.3 Smart classification** – the ML service returns a category (Hardware, Software, Network,
Other), a priority (Low, Medium, High, Critical) and up to three suggested fixes taken from a
knowledge base of past problems and solutions.

**7.4 Auto-assignment** – `pickAgent(category)` selects agents whose `specialty` equals the
category (otherwise all agents) and picks the one with the fewest tickets in status
`Open` or `In Progress`.

**7.5 SLA and statistics** – due time = now + hours for the priority:
Critical 4 h, High 8 h, Medium 24 h, Low 72 h. Statistics: tickets by category, tickets by
status, overdue count, average resolution time in hours.

**7.6 Frontend by role** – one page for everyone. Employees see the ticket form and their
tickets. Agents and admins also see the Stats panel (`staff = role !== 'employee'`).

## 8. Database design (MongoDB, database `helpdesk`)
**users**: `name`, `email`, `password` (bcrypt hash), `role` (`employee` | `agent` | `admin`),
`specialty` (for agents, matches a ticket category).

**tickets**: `title`, `description`, `category`, `priority`, `status`
(`Open`, `In Progress`, `Resolved`, `Closed`), `suggestions[]`, `createdBy` → user,
`assignedTo` → user, `dueAt`, `resolvedAt`, `comments[]` (`user`, `name`, `text`),
timestamps.

> Field names are taken from how `routes/tickets.js` uses them. Check them against your own
> `models/Ticket.js` and `models/User.js` before submitting.

## 9. REST API
Base URL `http://localhost:5000/api`. All ticket routes need `Authorization: Bearer <token>`.

| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/health` | public | Returns `{ ok: true }` |
| POST | `/auth/register`, `/auth/login` | public | Create account / log in (see `routes/auth.js`) |
| POST | `/tickets` | employee | Create ticket (AI category + priority, auto-assign) |
| GET | `/tickets?status=` | all | Employees: own, agents: assigned, admin: all |
| GET | `/tickets/stats` | agent, admin | Counts by category/status, overdue, avg resolution |
| PATCH | `/tickets/:id` | agent, admin | Update status; priority; admin may reassign |
| POST | `/tickets/:id/comments` | owner, assignee, admin | Add a comment |

ML service: `POST http://127.0.0.1:8000/predict` with `{ "title": "...", "description": "..." }`
returns `{ "category": "Network", "priority": "High", "suggestions": [{ "problem": "...", "solution": "..." }] }`.
`GET /health` returns `{ "ok": true, "trained_model": false }`.

## 10. Machine-learning design
The service is `ml-service/main.py` (FastAPI). It has three parts.

**10.1 Category.** If `model.pkl` exists, a scikit-learn pipeline (TF-IDF on words and word
pairs, then Logistic Regression) predicts the category. `train.py` builds it from
`data/tickets.csv` (columns `text`, `category`). If there is no trained model, keyword rules are
used instead: the category whose keywords (for example "wifi", "vpn" for Network; "laptop",
"keyboard" for Hardware; "outlook", "password" for Software) match most often, otherwise Other.

**10.2 Priority.** Keyword rules, checked from most to least severe: Critical (for example "server
down", "outage", "everyone", "virus"), High ("urgent", "cannot work", "deadline"), Low ("request",
"no rush"), otherwise Medium. Critical maps to a 4-hour SLA.

**10.3 Suggested fixes.** `data/kb.json` is a knowledge base of `{ problem, solution }` entries. The
ticket text and every known problem are turned into TF-IDF vectors, and cosine similarity finds
the closest ones. Up to the three best matches with a similarity above 0.12 are returned.

**Fallback.** If the service is unreachable, Express uses `Other / Medium` with no suggestions.

**Limitations.** Priority is rule-based, not learned. Keyword rules match substrings, so short
words can match inside longer ones. Accuracy depends on the size and quality of `tickets.csv` and
`kb.json`, and was not measured on real tickets, so no accuracy figure is claimed here.

## 11. Setup and run
See `README.md`. Environment variables (`server/.env`): `MONGO_URI`, `JWT_SECRET`, `PORT`, `ML_URL`.

Demo data: `npm run seed` (script `seed.js`) creates one admin, three agents (Network, Hardware, Software specialty) and one employee, all with the password `password123`. Change or delete them before deployment.

MongoDB Atlas steps: create a free M0 cluster → create a database user → Network Access: add your
IP (or `0.0.0.0/0` for development) → copy the connection string and add `/helpdesk` as the
database name.

## 12. Test cases
| # | Action | Expected result |
|---|---|---|
| 1 | Register employee, log in | Header shows `Name (employee)` |
| 2 | Employee raises "my laptop is not connecting to wifi" | Category Network, suggested fixes shown, assigned to the Network agent |
| 3 | Employee raises "server down, everyone cannot work" | Priority Critical (4-hour deadline) |
| 4 | Stop the Python service and raise a ticket | Ticket saves as Other / Medium |
| 5 | Agent changes status to Resolved | `resolvedAt` set, employee sees new status |
| 6 | Agent opens a ticket assigned to someone else | 403 "assigned to someone else" |
| 7 | Employee calls `/tickets/stats` | 403 (role not allowed) |
| 8 | Admin opens the app | Header shows `(admin)`, Stats panel visible |
| 9 | Ticket past `dueAt` still Open | Counted in `overdue` |
| 10 | Wrong password at login | Error message, no token |

## 13. Security
- Passwords hashed with bcrypt; never stored in plain text.
- JWT authentication and role checks on every ticket route.
- Secrets live in `.env`, which is excluded by `.gitignore`.
- For production: strong `JWT_SECRET`, restrict Atlas network access, HTTPS, restrict CORS to the
  frontend address, rate-limit login attempts.

## 14. Limitations
- Priority is keyword-based; category accuracy on real tickets has not been measured.
- No e-mail or push notifications.
- Admin and agent accounts are promoted by editing the database.
- Free-tier hosting sleeps when idle and Atlas free tier has no automatic backups.

## 15. Future enhancements
E-mail notifications, file attachments, knowledge-base search over resolved tickets,
growing the knowledge base from resolved tickets, a learned priority model, charts in the dashboard, single sign-on, deployment
(Atlas + Render/Railway + Vercel).

## 16. Conclusion
The system shows how a MERN application can be combined with a small Python ML service to
reduce manual triage: tickets are classified, prioritised, assigned and tracked automatically,
with role-based views for employees, agents and administrators.

## 17. Viva questions and short answers
- **Why MERN?** One language (JavaScript) across the stack, flexible documents, large ecosystem.
- **Why a separate Python service?** ML libraries are in Python, and the two parts stay independent.
- **What if the ML service is down?** `analyse()` catches the error and returns Other / Medium.
- **How does TF-IDF work?** It turns text into numbers, giving higher weight to words that are
  frequent in a ticket but rare across all tickets.
- **Why Logistic Regression?** Fast, simple, works well on small text datasets, easy to explain.
- **How are fixes suggested?** TF-IDF vectors and cosine similarity against a knowledge base of past problems.
- **What if there is no trained model?** The service falls back to keyword rules.
- **How is the agent chosen?** Matching specialty first, then the fewest open tickets.
- **How is access controlled?** JWT in the header, `auth` middleware, `allow(role)` per route.
- **How would you improve accuracy?** Train on more real tickets, learn priority too, and grow the knowledge base.
