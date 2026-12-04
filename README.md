# VV Login

VV Login is split into a React frontend and a Bun/Express backend. The backend stores account data in MongoDB Atlas and exposes JSON APIs; Vite proxies frontend API requests to it during development.

## Project structure

```text
backend/
  package.json         Backend dependencies and type-check script
  models/User.ts       Mongoose user model
  routes/auth.ts       Signup, login, profile update, and account deletion APIs
  server.ts            Express API server
frontend/
  package.json         React and Vite dependencies and scripts
  src/App.tsx          React login, signup, profile, and dashboard screens
  src/api.ts           Frontend API client
  src/styles.css       Frontend styles
  vite.config.ts       React plugin and backend API proxy
shared/
  types.ts             Request and response types shared by both apps
```

## Setup

Requirements: Bun, Node.js/npm, and a MongoDB Atlas connection string.

1. Install the workspace dependencies from the project root:

   ```sh
   bun install
   ```

2. Copy `.env.example` to `.env` in the project root and set your MongoDB connection string:

   ```env
   MONGODB_URI=your_mongodb_connection_string
   PORT=3000
   FRONTEND_ORIGIN=
   ```

3. Start the backend from the project root:

   ```sh
   bun run dev:backend
   ```

4. In a second terminal, start the frontend:

   ```sh
   bun run dev:frontend
   ```

5. Open the Vite URL shown in the frontend terminal, usually `http://localhost:5173`.

The Profile menu is available on the first screen before login or signup. Editing account details asks for the account email and password before showing the editable name, email, and department. Logging in opens the dashboard, where users can log out or delete their account.

## Scripts

Run these commands from the project root:

| Command | Purpose |
| --- | --- |
| `bun run dev:backend` | Start the API server with watch mode |
| `bun run start:backend` | Start the API server |
| `bun run dev:frontend` | Start the React/Vite development server |
| `bun run build:frontend` | Type-check and build the frontend |
| `bun run typecheck:frontend` | Type-check the React frontend |
| `bun run typecheck:backend` | Type-check the API server |

For separate production deployments, set `VITE_API_BASE_URL` to the backend API origin when building the frontend, and set `FRONTEND_ORIGIN` to the deployed frontend origin in the backend environment.
