# React + Vite

## Eventora AI chatbot

The chatbot calls the User Side API at `POST /chatbot/ask`. The frontend uses
`https://event-userbackend.vercel.app` by default; set the optional
`VITE_USER_API_URL` build variable to the User Side API base URL for local or
alternate deployments. Do not put AI provider keys in any `VITE_` variable.

Configure `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) only in the User
Side backend environment; never expose provider credentials in frontend build
variables. The chatbot uses the existing User Side MongoDB connection and Event
model.

Failed Axios and chatbot requests log only the method, endpoint (without query
parameters), status, and a sanitized response message. Browser resource-load
errors log the resource path; the browser Network panel is still required to
see the resource's HTTP status.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
