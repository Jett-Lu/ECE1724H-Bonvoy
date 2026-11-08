# ECE 1724 Web Project

A single Git repository containing two independent TypeScript applications:

- `frontend/`: A Next.js application using the App Router, Tailwind CSS, and ESLint. It includes a request wrapper and authentication utilities; the homepage remains the default starter page.
- `backend/`: A minimal Express application with a server entry point and a `GET /health` endpoint.

## Requirements

Use Node.js 24 and npm. If you use nvm, run `nvm use` from the repository root.

## Run the Frontend

From the repository root, run the following commands in one terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:3000.

## Run the Backend

From the repository root, run the following commands in a separate terminal:

```bash
cd backend
npm ci
npm run dev
```

Check the health endpoint at http://localhost:4000/health.

Run `npm ci` in each application directory after cloning the repository. If dependencies are already installed and the lockfile has not changed, you can start the application directly with `npm run dev`.

## Checks and Builds

From the `frontend` directory:

```bash
npm run lint
npm run build
```

From the `backend` directory:

```bash
npm run typecheck
npm run build
```

After a successful build, run `npm start` in the corresponding application directory to start it in production mode.

## Repository Conventions

Each application maintains its own `package.json` and `package-lock.json`. Install dependencies, run checks, and build each application separately. Manage Git only from the repository root.

Keep local environment files and credentials out of version control. Commit environment variable examples with placeholder values when needed.

## Current Status

The project is in early development. Frontend request and authentication foundations are present, but authentication has not been integrated with a working backend. Prisma and PostgreSQL dependencies are installed in the backend; database configuration, schema migrations, and business endpoints are not implemented yet.
