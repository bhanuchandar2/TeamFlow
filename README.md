# TeamFlow — Freelance Agency Management System (MERN)

TeamFlow is a centralized internal agency operations platform built with **MongoDB, Express.js, React.js, and Node.js (MERN)** based on `Doc/TeamFlow_PRD.pdf`.

## Features Implemented (P0 + P1)
- **Authentication & Role-Based Access Control (RBAC)**: JWT authentication + `bcryptjs` password hashing with 3 roles (`Admin`, `Team Leader`, `Team Member / Developer`) enforced on both backend APIs and frontend routes.
- **Role-Aware Dashboard**: Live metrics calculated from MongoDB records (lead pipeline counts, upcoming/overdue follow-ups, active projects & deadlines, overdue tasks, recent work logs, and revenue/payment balances).
- **CRM (Leads, Pipeline, Customers, Interactions & Follow-ups)**:
  - Lead CRUD, duplicate email/phone detection, status history, archive/restore.
  - Visual Sales Pipeline board across all 8 stages.
  - Chronological customer interaction logs and internal follow-up reminders with completion outcomes.
  - One-click Lead conversion to Customer and linked Project.
- **Project & Task Delivery**:
  - Project CRUD, team assignment, activity history, and **auto-calculated progress** from completed tasks.
  - Cross-project Task management with filters, overdue/blocked highlights, and task comments.
- **Daily Work Logs & Calendar**:
  - Daily work log submission (validated 0.1–24 hours) and role-scoped history.
  - Day / Week / Month Calendar showing follow-ups, meetings, task due dates, and project deadlines.
- **Proposals, Payments & Reports**:
  - Proposals with revision history.
  - Internal payment tracking against agreed project budgets (`Pending`, `Partially Paid`, `Paid`).
  - Reports & Analytics with Recharts visualizations, date-range filtering, and CSV export.
- **In-App Notifications & User Management**:
  - Notification bell with unread count and mark-as-read actions.
  - Admin user management (create, edit, assign roles, activate/deactivate).

## Quick Start

1. **Install dependencies** (root, server, and client):
   ```bash
   npm install
   npm run install:all
   ```
2. **Ensure MongoDB is running** locally on `mongodb://127.0.0.1:27017/teamflow` (or update `server/.env`).
3. **Seed sample data** (optional, creates demo accounts):
   ```bash
   npm run seed
   ```
4. **Run both backend and frontend**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`

## Demo Credentials (after `npm run seed`)
- **Admin**: `admin@teamflow.io` / `Admin@123`
- **Team Leader**: `leader@teamflow.io` / `Leader@123`
- **Developer**: `rohan@teamflow.io` / `Dev@123`
