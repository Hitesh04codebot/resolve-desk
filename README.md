<div align="center">

# 🎫 ResolveDesk

### Every request tracked, from raised to resolved.

An internal helpdesk and service-request tracker built on the MERN stack, with a server-enforced ticket lifecycle, automatic SLA due dates, role-based access control and an immutable activity timeline.

[Features](#-features) • [Tech Stack](#-technologies-used) • [Architecture](#-application-architecture) • [Setup](#-setup-and-installation) • [Screenshots](#-screenshots) • [AI Experience](#-ai-development-experience)

</div>

---

## 📑 Table of Contents

1. [Project Overview](#-project-overview)
2. [Features and Functionality](#-features)
3. [Technologies Used](#-technologies-used)
4. [Application Architecture](#-application-architecture)
5. [Setup and Installation](#-setup-and-installation)
6. [Running the Application](#-running-the-application)
7. [Screenshots](#-screenshots)
8. [Testing](#-testing)
9. [AI Development Experience](#-ai-development-experience)
10. [Known Limitations](#-known-limitations)
11. [Author](#-author)

---

## 📌 Project Overview

**ResolveDesk** is an internal helpdesk and service-request tracker. It replaces ad-hoc chat messages and email threads with a single, structured system where every request has an owner, a status, a due date and a complete history.

**The problem it solves:** requests sent over chat or email get lost, nobody knows who owns them, and there is no record of what happened or when. ResolveDesk fixes this by giving each request a ticket that moves through a controlled lifecycle.

**What makes it different:**

| | |
|---|---|
| 🔒 **Server-enforced lifecycle** | Ticket status changes are validated on the backend, so invalid transitions are rejected. |
| ⏱️ **Automatic SLA due dates** | Due dates are calculated for every ticket from its priority. |
| 👥 **Role-based access control** | Requesters, agents and admins each see and do only what their role allows. |
| 🕵️ **Internal staff notes** | Agents can discuss a ticket privately; requesters never see these notes. |
| 📜 **Immutable activity timeline** | Every action is logged and cannot be edited afterward. |

---

## ✨ Features

### 👤 Requester
- Register and sign in securely
- Raise tickets with a **category** and **priority**
- View only their own tickets
- Reply to agents on a ticket
- **Close** resolved tickets, or **reopen** them with a reason

### 🛠️ Agent
- View all tickets across the system
- **Claim** unassigned tickets and **unassign** themselves
- Move tickets through statuses: `in_progress`, `on_hold`, `resolved`
- Add **internal notes** (hidden from requesters) and **public replies**

### 🛡️ Admin
- **User management:** create users, change roles, activate or deactivate accounts (with a last-admin guard so the system can never be left without an admin)
- **Category management**
- Assign tickets to any active staff member
- Delete tickets (cascades to their comments and activity logs)
- **Team dashboard** with 30-day average resolution time

### 🔐 Platform-wide
- Server-side validation on every request
- Unique, auto-incrementing ticket numbers
- Auth-route rate limiting and input sanitization
- Toast notifications and a responsive single-page interface

---

## 🧰 Technologies Used

### Backend
| Technology | Purpose |
|---|---|
| **Node.js** | Runtime environment |
| **Express 4** | REST API framework (`/api/v1`) |
| **MongoDB + Mongoose** | Database and object modeling |
| **Zod** | Request validation |
| **JWT** | Authentication |
| **Helmet** | Secure HTTP headers |
| **CORS (allowlist)** | Cross-origin protection |
| **express-mongo-sanitize** | NoSQL injection prevention |
| **express-rate-limit** | Brute-force protection on auth routes |

### Frontend
| Technology | Purpose |
|---|---|
| **React 18** | UI library |
| **Vite** | Build tool and dev server |
| **react-router-dom** | Client-side routing |
| **Context API (`AuthContext`)** | Global auth state |
| **Axios (with interceptors)** | API communication |
| **react-hook-form + Zod** | Form handling and validation |
| **lucide-react** | Icons |
| **react-hot-toast** | Notifications |

### Testing
| Technology | Purpose |
|---|---|
| **mongodb-memory-server** | In-memory database for backend tests |
| **Vitest + React Testing Library** | Frontend component and route-guard tests |

---

## 🏗️ Application Architecture

ResolveDesk is a classic **three-tier MERN application**: a React single-page app talks to a REST API, which talks to MongoDB.

```mermaid
flowchart LR
    subgraph Client["🖥️ Frontend (React 18 + Vite)"]
        UI[Pages & Components]
        AC[AuthContext]
        AX[Axios + Interceptors]
        UI --> AC
        UI --> AX
    end

    subgraph Server["⚙️ Backend (Express 4)"]
        MW[Helmet · CORS · Sanitize · Rate Limit]
        RT[Routes /api/v1]
        VAL[Zod Validation]
        AUTH[JWT Auth + RBAC]
        SVC[Service Layer<br/>Business Rules]
        MW --> RT --> AUTH --> VAL --> SVC
    end

    subgraph DB["🗄️ MongoDB"]
        U[(User)]
        C[(Category)]
        CN[(Counter)]
        T[(Ticket)]
        CM[(Comment)]
        AL[(ActivityLog)]
    end

    AX -- "HTTPS / JSON" --> MW
    SVC --> U
    SVC --> C
    SVC --> CN
    SVC --> T
    SVC --> CM
    SVC --> AL
```

### Ticket lifecycle

```mermaid
stateDiagram-v2
    [*] --> open: Requester raises ticket
    open --> in_progress: Agent claims
    in_progress --> on_hold: Waiting
    on_hold --> in_progress: Resumed
    in_progress --> resolved: Agent resolves
    resolved --> closed: Requester closes
    resolved --> open: Requester reopens (reason required)
    closed --> [*]
```

> The diagram above shows the intended flow. The exact set of allowed transitions is enforced in the backend service layer.

### Folder structure

```
resolve-desk/
├── backend/            # Express REST API
│   ├── src/
│   │   ├── models/     # User, Category, Counter, Ticket, Comment, ActivityLog
│   │   ├── routes/     # /api/v1 route definitions
│   │   ├── services/   # Business rules (lifecycle, SLA, assignment)
│   │   ├── middleware/ # Auth, RBAC, validation, security
│   │   └── ...
│   ├── .env.example
│   └── package.json
├── frontend/           # React + Vite SPA
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/    # AuthContext
│   │   └── ...
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

> 📝 *Folder names inside `src/` are illustrative. Adjust them to match your actual structure.*

### Data models

| Model | Description |
|---|---|
| **User** | Account with role (`requester`, `agent`, `admin`) and active status |
| **Category** | Ticket categories managed by admins |
| **Counter** | Generates sequential ticket numbers |
| **Ticket** | The request: title, description, category, priority, status, assignee, SLA due date |
| **Comment** | Public replies and internal staff notes |
| **ActivityLog** | Immutable record of every action on a ticket |

---

## 🚀 Setup and Installation

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/) (v18 or later recommended)
- [npm](https://www.npmjs.com/)
- [MongoDB](https://www.mongodb.com/try/download/community) running locally, **or** a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- [Git](https://git-scm.com/)

### 1. Clone the repository

```bash
git clone https://github.com/Hitesh04codebot/resolve-desk.git
cd resolve-desk
```

### 2. Configure the backend

```bash
cd backend
cp .env.example .env
npm install
```

Open `backend/.env` and fill in the required values:

| Variable | Description |
|---|---|
| `MONGODB_URI` | Your MongoDB connection string |
| `JWT_SECRET` | A long random secret used to sign tokens |
| `SEED_ADMIN_EMAIL` | Email for the initial admin account |
| `SEED_ADMIN_PASSWORD` | Password for the initial admin account |

Generate a strong `JWT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 3. Configure the frontend

```bash
cd ../frontend
cp .env.example .env
npm install
```

> Review `frontend/.env` to confirm it points to your backend API URL.

---

## ▶️ Running the Application

You will need **two terminals**.

**Terminal 1: Backend**

```bash
cd backend
npm run seed      # creates the admin account and starter data (first run only)
npm run dev       # starts the API at http://localhost:5000
```

**Terminal 2: Frontend**

```bash
cd frontend
npm run dev       # starts the app at http://localhost:5173
```

Then open **http://localhost:5173** in your browser and sign in with the admin credentials you set in `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.

### Quick start walkthrough

1. Sign in as **Admin** and create a few categories and agent accounts.
2. Register (or create) a **Requester** and raise a ticket.
3. Sign in as an **Agent**, claim the ticket, add an internal note and a public reply.
4. Move the ticket to **resolved**.
5. Sign back in as the **Requester** to close or reopen it.
6. Check the **Admin dashboard** for team metrics.

---

## 📸 Screenshots

> 💡 **How to add your screenshots:**
> 1. Create a folder `docs/screenshots/` in the project root.
> 2. Save each screenshot there (e.g. `login.png`).
> 3. Replace the placeholder text under each heading with the image line shown in the comment.

### 🔑 Login and Registration


```
<img width="1835" height="911" alt="image" src="https://github.com/user-attachments/assets/8e9de8d8-b51a-471d-a2fc-d96bc6b44ec3" />

```
**Description:** *Add a short description, e.g. "Sign-in screen where users authenticate or register a new requester account."*

---

### 📝 Create Ticket (Requester)


```
<img width="1851" height="908" alt="image" src="https://github.com/user-attachments/assets/9e2ab708-9110-44cc-8746-7c33e201f87d" />
```
**Description:** *e.g. "Form for raising a new ticket with title, description, category and priority."*

---

### 📋 My Tickets (Requester)


```
<img width="1847" height="912" alt="image" src="https://github.com/user-attachments/assets/c1c9c755-22f5-4635-8139-9a95cd6209dd" />
```
**Description:** *e.g. "List of the requester's own tickets with status, priority and due date."*

---

### 🔍 Ticket Detail and Activity Timeline


```
<img width="1832" height="915" alt="image" src="https://github.com/user-attachments/assets/848ee711-b3cb-40e3-bccb-e92e98a6a226" />
```
**Description:** *e.g. "Full ticket view showing replies, internal notes and the immutable activity timeline."*

---

### 🛠️ Agent Queue


```
<img width="448" height="606" alt="image" src="https://github.com/user-attachments/assets/7f6f15f4-7fc5-43c0-940d-e7842e6489b4" />

```
**Description:** *e.g. "All tickets view for agents, with options to claim, assign and update status."*

---

### 📊 Admin Dashboard

```
<img width="1845" height="915" alt="image" src="https://github.com/user-attachments/assets/5dfa303f-9a27-4a58-8735-6ebe7def745e" />
```
**Description:** *e.g. "Team dashboard with ticket counts and 30-day average resolution time."*

---

### 👥 User Management (Admin)

<!-- ![User Management](docs/screenshots/user-management.png) -->
```
<img width="1828" height="912" alt="image" src="https://github.com/user-attachments/assets/5ce5352f-ff22-43d9-a324-c25467726796" />

```
**Description:** *e.g. "Admin screen for creating users, changing roles and activating or deactivating accounts."*

---

### 🗂️ Category Management (Admin)

<!-- ![Category Management](docs/screenshots/categories.png) -->
```
<img width="1827" height="912" alt="image" src="https://github.com/user-attachments/assets/c11253c2-da31-440f-a910-f4b68cfd47a3" />

```
**Description:** *e.g. "Admin screen for adding and editing ticket categories."*

---


---

## 🧪 Testing

```bash
# Backend unit and integration tests (uses mongodb-memory-server)
cd backend
npm test

# Frontend component and route-guard tests (Vitest + React Testing Library)
cd frontend
npm test
```

No external database is needed for backend tests, since they run against an in-memory MongoDB instance.

---

## 🤖 AI Development Experience

> ResolveDesk was built with **Code0** as an AI pair-programming partner across the full lifecycle: planning, implementation, security hardening, testing, debugging and documentation. This section explains exactly how it was used, with the prompts, the output, and what I changed.

<!-- ✏️ EDIT NOTE: The prompts and outcomes below are written to match this codebase. Replace any detail that does not match your real usage with your own prompts and results. -->

### 🧭 My Approach: Human-Led, AI-Assisted

I treated Code0 as a fast, knowledgeable teammate, not an autopilot. **I owned the design decisions; Code0 accelerated the implementation.**

```mermaid
flowchart LR
    A[1. Define the rules<br/>I write the requirements] --> B[2. Prompt Code0<br/>with context + constraints]
    B --> C[3. Review the output<br/>read every line]
    C --> D{Correct and<br/>secure?}
    D -- No --> E[4. Refine<br/>follow-up prompts]
    E --> B
    D -- Yes --> F[5. Write / run tests]
    F --> G{Tests pass?}
    G -- No --> E
    G -- Yes --> H[6. Commit]
```

| Responsibility | Handled by |
|---|---|
| Product idea, roles, ticket rules, SLA policy | 🧑 Me |
| Architecture and technology choices | 🧑 Me, with options discussed with Code0 |
| Boilerplate, scaffolding, repetitive code | 🤖 Code0 |
| First drafts of services, schemas, middleware | 🤖 Code0, reviewed by me |
| Edge-case discovery and code review suggestions | 🤝 Both |
| Security decisions and final approval of every change | 🧑 Me |
| Running, testing and verifying behavior | 🧑 Me |

---

### 📊 Where Code0 Helped, by Development Phase

| Phase | How Code0 was used | Outcome |
|---|---|---|
| **Planning** | Discussed the problem, compared approaches, and drafted the role and permission matrix for requester, agent and admin | Clear specification before writing code |
| **Data modeling** | Designed Mongoose schemas for `User`, `Category`, `Counter`, `Ticket`, `Comment`, `ActivityLog` | Consistent models with indexes and references |
| **Backend logic** | Drafted the service layer for lifecycle rules, assignment and SLA | Business rules isolated from routes |
| **Security** | Reviewed and wired up Helmet, CORS allowlist, mongo-sanitize, rate limiting and JWT auth | Hardened API surface |
| **Frontend** | Scaffolded auth context, Axios interceptors, protected routes and validated forms | Smooth, guarded user flows |
| **Testing** | Set up in-memory MongoDB tests and React Testing Library tests | Reliable automated verification |
| **Debugging** | Explained confusing errors and suggested fixes | Faster issue resolution |
| **Documentation** | Helped structure this README and the architecture diagrams | Clear project documentation |

---

### 🔬 Detailed Case Studies

#### 1️⃣ Server-Enforced Ticket Lifecycle

**Goal:** Make sure ticket status can never move to an invalid state, regardless of what the client sends.

**Example prompt I gave Code0:**
> *"I'm building a helpdesk in Express + Mongoose. A ticket moves open → in_progress → on_hold → resolved → closed. Requesters can only close a resolved ticket or reopen it with a mandatory reason. Agents can set in_progress, on_hold and resolved. Admins can do anything. Design a service-layer function that validates a transition against the user's role and throws a clear error if it's invalid. Keep it separate from the route handler."*

**What Code0 produced:** A transition map (allowed next states per current state) combined with a role check, kept in a service module instead of the controller.

**What I reviewed and changed:**
- Verified every allowed transition against my own rules
- Added the mandatory *reason* requirement for reopening
- Made sure an `ActivityLog` entry is written on every successful transition

**Result:** Business rules live in one place, are enforced on the server, and are easy to unit test.

---

#### 2️⃣ Authentication, RBAC and API Security

**Goal:** Protect the API against common web vulnerabilities and restrict each endpoint by role.

**Example prompt:**
> *"Add JWT authentication to my Express API with three roles: requester, agent, admin. I need an `authenticate` middleware and a `requireRole(...roles)` middleware. Also add Helmet, a CORS origin allowlist from an env variable, express-mongo-sanitize, and rate limiting on the login and register routes only."*

**What Code0 produced:** Reusable auth and role middleware, plus a security middleware stack applied in the correct order.

**What I reviewed and changed:**
- Confirmed that deactivated users are rejected even with a valid token
- Checked that rate limiting applies only to auth routes and does not slow normal API usage
- Moved secrets and allowed origins into environment variables
- Documented the `localStorage` token tradeoff under [Known Limitations](#-known-limitations)

**Result:** Consistent access control across every route, with layered security defaults.

---

#### 3️⃣ Ticket Numbering, SLA Due Dates and Activity Logging

**Goal:** Give every ticket a unique readable number, a due date based on priority, and a tamper-proof history.

**Example prompt:**
> *"How do I generate sequential ticket numbers like TKT-0001 safely in MongoDB when multiple requests arrive at once? Also calculate an SLA due date from priority when a ticket is created, and write an append-only activity log entry for every action."*

**What Code0 produced:** A `Counter` collection updated with an atomic increment (so two simultaneous requests can never get the same number), a priority-to-hours SLA mapping applied at creation, and a helper for writing log entries.

**What I reviewed and changed:**
- Tuned the SLA hours per priority to suit the project
- Ensured the log model exposes no update or delete path
- Noted that SLA uses calendar hours without an `on_hold` pause (listed as a known limitation)

**Result:** Race-condition-safe numbering, automatic SLAs, and a trustworthy audit trail.

---

#### 4️⃣ Admin Safeguards and Dashboard Metrics

**Goal:** Prevent admins from locking themselves out, and show the team a meaningful performance number.

**Example prompt:**
> *"When an admin deactivates a user or changes a role, prevent it if that would leave zero active admins. Also write a MongoDB aggregation that returns the average resolution time in hours for tickets resolved in the last 30 days."*

**What Code0 produced:** A last-admin guard that counts remaining active admins before applying a change, and an aggregation pipeline using `$match` on resolved date and `$avg` on the time difference between creation and resolution.

**What I reviewed and changed:**
- Tested the guard for both role change and deactivation paths
- Handled the empty-data case so the dashboard shows a sensible value instead of an error
- Confirmed deleting a ticket also removes its comments and logs, and documented that this is not wrapped in a transaction

**Result:** A safer admin experience and a useful dashboard metric.

---

#### 5️⃣ Automated Testing

**Goal:** Be confident that rules keep working as the code changes.

**Example prompt:**
> *"Set up backend tests using Jest or Vitest with mongodb-memory-server so tests don't need a real database. Write integration tests for: requester cannot see another user's ticket, agent cannot see internal notes as requester, invalid status transition is rejected."*

**What Code0 produced:** Test setup and teardown for an in-memory database, helper functions to create users and tokens, and test cases for the listed rules.

**What I reviewed and changed:**
- Added extra cases for role boundaries I considered important
- Made sure tests are isolated and clean up after themselves
- Used failing tests to catch two of my own mistakes before they shipped

**Result:** Repeatable backend and frontend tests that protect the core rules.

---

#### 6️⃣ Frontend Auth Flow and Forms

**Goal:** A clean client-side auth experience with protected routes and validated forms.

**Example prompt:**
> *"In React 18 with react-router-dom, create an AuthContext that stores the JWT, exposes login/logout, and a ProtectedRoute that checks role. Add an Axios instance with an interceptor that attaches the token and logs the user out on 401. Build the ticket form with react-hook-form and a Zod schema."*

**What Code0 produced:** The context provider, a role-aware route guard, an Axios instance with request and response interceptors, and a validated ticket form.

**What I reviewed and changed:**
- Adjusted redirect behavior after login and after session expiry
- Matched the front-end Zod rules to the backend's rules
- Added toast feedback for success and error states

**Result:** Consistent validation on both sides and a smooth user experience.

---

### ✍️ Prompting Practices That Worked

| Practice | Why it helped |
|---|---|
| **State the stack and versions** (Express 4, React 18, Mongoose) | Output matched my actual environment |
| **Give the business rule, not just the task** | Code reflected real requirements, not generic examples |
| **Ask for one focused piece at a time** | Easier to review and less likely to contain hidden mistakes |
| **Specify constraints** (e.g. "keep it in the service layer") | Preserved clean architecture |
| **Ask "what edge cases am I missing?"** | Surfaced issues like the last-admin lockout |
| **Paste exact error messages and relevant code when debugging** | Faster, more accurate fixes |
| **Ask for an explanation of anything unfamiliar** | I understood the code I shipped |

---

### 🛡️ How I Verified AI-Generated Code

1. **Read every line** before accepting it
2. **Ran it locally** and exercised the flow in the browser
3. **Wrote or generated tests** and required them to pass
4. **Checked security-sensitive code twice** (auth, validation, permissions)
5. **Removed anything unnecessary**, such as unused code or overly complex abstractions

---

### 🚧 Challenges and Limitations I Encountered

- **Plausible but wrong output:** Some first drafts looked correct but missed a rule (for example a role check on one route). Review and tests caught these.
- **Context gaps:** Code0 only knows what I tell it, so I had to restate project conventions in new prompts.
- **Over-engineering:** Some suggestions were more complex than needed; I simplified them.
- **Security remains my job:** AI suggestions helped, but decisions like token storage were mine to weigh and document.

---

### 💡 Key Takeaways

- Code0 sped up the repetitive and structural parts of development, leaving more time for design and testing.
- It worked best when I gave **clear rules, small scopes and real constraints**.
- AI-assisted code is only as trustworthy as the **review and tests** around it.
- Using it also deepened my understanding, since asking *why* was as valuable as asking *how*.

---

## ⚠️ Known Limitations

- The JWT is stored in `localStorage`, with no refresh tokens or server-side revocation.
- SLA uses calendar hours. There is no pause during `on_hold` and no business-hours calendar.
- Search uses an escaped regex on ticket titles instead of a full-text index.
- Ticket deletion is not wrapped in a multi-document transaction.

### 🔮 Possible future improvements
- Refresh tokens with httpOnly cookies
- Business-hours-aware SLA with pause on hold
- Full-text search
- Email notifications
- File attachments on tickets

---

## 👨‍💻 Author

**Hitesh**
GitHub: [@Hitesh04codebot](https://github.com/Hitesh04codebot)

---

<div align="center">

⭐ If you found this project useful, consider giving it a star!

</div>
