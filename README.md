
# BanCSU – Banking Management System

**Tagline:** Your Money. Your Future.

BanCSU is a web-based banking management system developed as an academic project. It provides banking-related features for individual members, organizations, and administrators through a responsive and user-friendly interface.

> **Disclaimer:** BanCSU is an academic project and is not an official banking service of Caraga State University. Do not use real financial information or real banking credentials.

## Table of Contents

- [BanCSU – Banking Management System](#bancsu--banking-management-system)
  - [Table of Contents](#table-of-contents)
  - [Project Overview](#project-overview)
  - [Project Objectives](#project-objectives)
  - [User Roles](#user-roles)
    - [1. Member](#1-member)
    - [2. Organization](#2-organization)
    - [3. Administrator](#3-administrator)
  - [Features](#features)
    - [Member Features](#member-features)
    - [Organization Features](#organization-features)
    - [Administrator Features](#administrator-features)
  - [Technology Stack](#technology-stack)
  - [Project Structure](#project-structure)
  - [Requirements](#requirements)
  - [Installation and Setup](#installation-and-setup)
    - [1. Clone the repository](#1-clone-the-repository)
    - [2. Open the project folder](#2-open-the-project-folder)
    - [3. Install dependencies](#3-install-dependencies)
    - [4. Prepare the local database](#4-prepare-the-local-database)
  - [Running the Application](#running-the-application)
  - [Building for Production](#building-for-production)
  - [Data and Security Notes](#data-and-security-notes)
  - [Future Improvements](#future-improvements)
  - [Academic Project](#academic-project)

## Project Overview

BanCSU aims to provide a centralized interface for managing member accounts, transactions, deposits, withdrawals, loans, and organizational banking activities.

The system includes separate interfaces and permissions for members, organizations, and administrators. It uses Vue 3 for the frontend, Pinia for shared application state, and a JSON Server-based backend for local development and data management.

## Project Objectives

- Provide a responsive and accessible banking interface.
- Support individual members and organization accounts.
- Organize account balances and transaction histories.
- Provide deposit, withdrawal, transfer, QR, and loan workflows.
- Give administrators tools to review requests and manage accounts.
- Demonstrate CRUD operations, routing, state management, form validation, and data handling.
- Apply basic security and usability practices in an academic project.

## User Roles

### 1. Member

Members can access their personal banking dashboard and available banking services.

### 2. Organization

Organization users can access organization-related account information and supported banking workflows.

### 3. Administrator

Administrators can review and manage supported requests, organizations, loans, users, reports, and other administrative activities.

Access to features depends on the routes, permissions, and functionality implemented in the application.

## Features

### Member Features

- Member login and registration
- Account dashboard and balance display
- Account balance visibility control
- Deposit and withdrawal workflows
- Transfers and transaction history
- Transaction search and filtering
- QR code features
- Loan application and repayment information
- Profile and account settings
- Light and dark theme support

### Organization Features

- Organization account access
- Organization-related banking information
- Supported transaction workflows
- Organization profile management

### Administrator Features

- Administrative dashboard
- Organization management
- User management
- Loan request review
- Deposit and withdrawal request queues
- Transaction and financial reports
- Analytics and early-payer information
- Administrative settings and audit information

**Note:** The availability and completeness of individual features depend on the current project implementation.

## Technology Stack

| Technology | Purpose |
|---|---|
| Vue 3 | Frontend framework |
| TypeScript | Type-safe JavaScript development |
| Vite | Development server and build tool |
| Vue Router 4 | Application routing |
| Pinia | Shared state management |
| Axios | HTTP requests |
| JSON Server | Local mock REST API |
| Tailwind CSS | Styling and responsive layouts |
| VeeValidate | Form validation |
| Zod | Schema validation |
| Chart.js | Charts and data visualization |
| Vitest | Unit testing |
| Vue Test Utils | Component testing |

## Project Structure

```text
BanCSU-Updated_Frontend/
├── public/
│   └── images/
├── server/
│   └── server.js
├── src/
│   ├── assets/
│   ├── components/
│   ├── layouts/
│   ├── router/
│   ├── stores/
│   ├── views/
│   ├── App.vue
│   └── main.ts
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

The exact structure may vary as the project develops. The local database file, `server/db.json`, is intentionally excluded from Git.

## Requirements

Install the following before running the application:

- [Node.js](https://nodejs.org/) — preferably an LTS version
- npm, which is included with Node.js
- [Git](https://git-scm.com/)
- [Visual Studio Code](https://code.visualstudio.com/) or another code editor

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/newdemeia/BanCSU.git
```

### 2. Open the project folder

```bash
cd BanCSU
```

### 3. Install dependencies

```bash
npm install
```

### 4. Prepare the local database

The project uses a local JSON database for development. If `server/db.json` is required by the server and is not present, create it using the database structure expected by `server/server.js`.

**Important:** Do not upload the local database or real personal information to GitHub.

## Running the Application

Start the frontend and backend using the configured npm script:

```bash
npm run dev
```

If the project uses separate scripts, start them in separate terminals:

```bash
npm run server
```

```bash
npm run vite
```

The frontend commonly runs at:

```text
http://localhost:5173
```

The local API commonly runs at:

```text
http://localhost:3001
```

The actual ports depend on the project configuration and whether those ports are available.

## Building for Production

Run the production build:

```bash
npm run build
```

To preview the production build locally, if the project defines the preview script:

```bash
npm run preview
```

## Data and Security Notes

- `server/db.json` is intended for local development and must not be committed.
- Keep passwords, access tokens, API keys, and other secrets out of source control.
- Do not commit `.env` files containing secrets.
- Use fictional data when demonstrating the application.
- A frontend-only role check is not sufficient for securing a real banking application.
- A JSON Server-based backend is suitable for prototyping and coursework, not for handling real financial transactions.
- Production banking software requires a properly secured backend, authentication, authorization, input validation, audit logging, encrypted communications, and appropriate financial and privacy safeguards.

## Future Improvements

Potential improvements include:

- Stronger server-side authentication and authorization
- One-time password (OTP) verification
- Transaction PIN verification
- Account lockout after repeated failed login attempts
- Session inactivity timeout
- Improved audit logging
- More comprehensive automated tests
- A production-grade database and backend
- Better reporting and export features
- Additional accessibility testing

## Academic Project

BanCSU is developed for educational purposes to demonstrate frontend development, application routing, state management, CRUD operations, validation, and banking workflow design.

It is not an actual bank and must not be used to store real financial data or process real financial transactions.
