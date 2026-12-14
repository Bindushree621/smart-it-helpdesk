# Smart IT Help Desk Management System

Employees raise IT problems (hardware, software, network, other). A Python ML service
auto-categorises and prioritises each ticket and suggests fixes; the MERN app assigns it
to the least-loaded matching agent and tracks it against an SLA deadline.

```
client/      React (Vite) UI
server/      Node + Express + MongoDB API
ml-service/  Python FastAPI (classification, priority, suggested solutions)
```

## Screenshots
![Employee view](screenshots/employee.png)
![Tickets with suggested fixes](screenshots/tickets.png)
![Ticket assigned to an agent](screenshots/ticket-assign.png)
![Agent view](screenshots/agent.png)
![Admin stats](screenshots/admin.png)


## Run (3 terminals; MongoDB must be running)

```bash
# 1. ML service
cd ml-service && pip install -r requirements.txt
python train.py            # optional: trains model.pkl from data/tickets.csv
uvicorn main:app --port 8000

# 2. API
cd server && cp .env.example .env && npm install
npm run seed               # creates demo users
npm run dev                # http://localhost:5000

# 3. UI
cd client && npm install && npm run dev   # http://localhost:5173
```

Demo logins (password `password123`): admin@corp.com, net@corp.com, hw@corp.com,
sw@corp.com (agents), emp@corp.com (employee). New sign-ups are employees.
The API still works if the ML service is down (ticket becomes "Other / Medium").

## API
| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | /api/auth/register, /api/auth/login | all | JWT auth |
| POST | /api/tickets | employee | create (auto category, priority, assignment, SLA) |
| GET | /api/tickets?status= | all | own / assigned / all (admin) |
| GET | /api/tickets/stats | agent, admin | counts by category/status, avg resolution hours |
| PATCH | /api/tickets/:id | agent, admin | status, priority, assignee |
| POST | /api/tickets/:id/comments | participants | add comment |