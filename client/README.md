# Rayeva React frontend

See the [project README](../README.md) for architecture, features, setup, environment variables, testing and deployment.

```bash
npm ci
cp .env.example .env
npm run dev
npm run lint
npm run build
```

Configure `VITE_BACKEND_URL` to point at the Express API. Never place MongoDB, Gemini or JWT secrets in Vite variables.
