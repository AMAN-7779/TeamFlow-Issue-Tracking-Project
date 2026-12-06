# TeamFlow – Issue Tracking & Project Management System

TeamFlow is a full-stack Issue Tracking and Project Management System built with the **MERN** stack (MongoDB, Express.js, React.js, Node.js), **Tailwind CSS**, **JWT**, and **Socket.IO**. It enables organizations to create projects, manage team members, assign tasks and bugs, track status transitions, record audit logs, view analytics, and receive real-time notifications.

---

## Features

- **JWT Authentication & Security**: Registration and login with `bcryptjs` password hashing, HTTP-only cookies + Bearer token support, Zod input validation, `helmet` headers, and rate limiting on `/api/auth/login` (20 requests / 15 min).
- **Role-Based Access Control (RBAC)**:
  - **Admin**: Manage users, update user roles, and access all projects.
  - **Project Manager**: Create/update/delete projects, manage team members, assign tasks, and monitor progress.
  - **Developer**: View assigned tasks, update task statuses (`todo` → `in_progress` → `done`), and post comments.
- **Project & Team Management**: Create projects with deadlines, add or remove team members, and enforce project-level membership checks.
- **Task & Bug Tracking**: Filterable and paginated task lists (`status`, `priority`, `type`, `project`, `assignedTo`) with validated status transitions.
- **Comments & Activity Logs**: Task-level discussions and automatic audit trails (`TASK_CREATED`, `TASK_UPDATED`, `STATUS_CHANGED`, `COMMENT_ADDED`).
- **Real-Time Notifications**: Authenticated Socket.IO user rooms (`user_<id>`) for instant task assignment and status-change alerts, persisted in MongoDB.
- **Analytics Dashboard**: MongoDB aggregation pipelines powering KPI cards and Recharts visualizations for task status breakdown and developer workload.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS v4, React Router v6, Axios, Recharts, Lucide Icons, Socket.IO Client |
| **Backend** | Node.js, Express.js, Socket.IO, Zod, JSON Web Token (`jsonwebtoken`), `bcryptjs`, `helmet`, `express-rate-limit` |
| **Database** | MongoDB, Mongoose ODM |

---

## Project Structure

```text
project/
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/db.js
│       ├── controllers/
│       │   ├── analyticsController.js
│       │   ├── authController.js
│       │   ├── notificationController.js
│       │   ├── projectController.js
│       │   ├── taskController.js
│       │   └── userController.js
│       ├── middleware/
│       │   ├── auth.js
│       │   ├── errorHandler.js
│       │   └── validate.js
│       ├── models/
│       │   ├── ActivityLog.js
│       │   ├── Comment.js
│       │   ├── Notification.js
│       │   ├── Project.js
│       │   ├── Task.js
│       │   └── User.js
│       ├── routes/
│       │   ├── analyticsRoutes.js
│       │   ├── authRoutes.js
│       │   ├── notificationRoutes.js
│       │   ├── projectRoutes.js
│       │   ├── taskRoutes.js
│       │   └── userRoutes.js
│       ├── utils/
│       │   ├── seed.js
│       │   └── socket.js
│       └── server.js
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── components/
        │   ├── Layout.jsx
        │   └── StatusBadge.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── Dashboard.jsx
        │   ├── Login.jsx
        │   ├── ProjectDetail.jsx
        │   ├── Projects.jsx
        │   ├── Register.jsx
        │   ├── TaskDetail.jsx
        │   ├── Tasks.jsx
        │   └── Users.jsx
        ├── services/
        │   └── api.js
        ├── App.jsx
        ├── index.css
        └── main.jsx
```

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/teamflow`) or a MongoDB Atlas URI

### 1. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in `backend/` (you can copy `.env.example`):

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/teamflow
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Optional — seed sample users, a project, tasks, comments, and activity logs:

```bash
npm run seed
```

Start the backend development server:

```bash
npm run dev
```

### 2. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api` and `/socket.io` requests to `http://localhost:5000`.

---

## Demo Accounts (from `npm run seed`)

All seeded accounts use the password: `password123`

| Role | Email |
| --- | --- |
| **Admin** | `admin@teamflow.dev` |
| **Project Manager** | `rahul@teamflow.dev` |
| **Developer** | `aman@teamflow.dev` |
| **Developer** | `priya@teamflow.dev` |

---

## API Endpoints

| Module | Method | Endpoint | Access |
| --- | --- | --- | --- |
| **Health** | `GET` | `/api/health` | Public |
| **Auth** | `POST` | `/api/auth/register` | Public |
| **Auth** | `POST` | `/api/auth/login` | Public (Rate-limited) |
| **Auth** | `POST` | `/api/auth/logout` | Public |
| **Auth** | `GET` | `/api/auth/me` | Authenticated |
| **Users** | `GET` | `/api/users` | Authenticated |
| **Users** | `PATCH` | `/api/users/:id/role` | Admin |
| **Projects** | `POST` | `/api/projects` | Admin, Manager |
| **Projects** | `GET` | `/api/projects` | Authenticated (Scoped) |
| **Projects** | `GET` | `/api/projects/:id` | Project Members / Admin |
| **Projects** | `PUT` | `/api/projects/:id` | Project Manager / Admin |
| **Projects** | `DELETE` | `/api/projects/:id` | Project Manager / Admin |
| **Tasks** | `POST` | `/api/tasks` | Project Manager / Admin |
| **Tasks** | `GET` | `/api/tasks` | Authenticated (Scoped, Paginated) |
| **Tasks** | `GET` | `/api/tasks/:id` | Project Members / Admin |
| **Tasks** | `PUT` | `/api/tasks/:id` | Project Manager / Admin |
| **Tasks** | `PATCH` | `/api/tasks/:id/status` | Assignee / Manager / Admin |
| **Tasks** | `DELETE` | `/api/tasks/:id` | Project Manager / Admin |
| **Comments** | `POST` | `/api/tasks/:id/comments` | Project Members / Admin |
| **Comments** | `GET` | `/api/tasks/:id/comments` | Project Members / Admin |
| **Activity** | `GET` | `/api/tasks/:id/activity` | Project Members / Admin |
| **Notifications** | `GET` | `/api/notifications` | Authenticated |
| **Notifications** | `PATCH` | `/api/notifications/read-all` | Authenticated |
| **Notifications** | `PATCH` | `/api/notifications/:id/read` | Authenticated |
| **Analytics** | `GET` | `/api/analytics/dashboard` | Authenticated (Scoped) |
