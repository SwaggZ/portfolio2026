# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Updating work positions from LinkedIn

The home page Work section and `/resume` both read `src/data/experience.json`. To update it from LinkedIn:

1. On LinkedIn, go to Settings > Data Privacy > Download your data, select "Positions" and request the archive.
2. Run the import with the path to the downloaded ZIP, or to the `Positions.csv` inside it. Keep the quotes if the path contains spaces.

```bash
npm run import:linkedin "C:\Users\you\Downloads\Basic_LinkedInDataExport.zip"
```

The command lists what would change and asks before it writes. It adds new positions and updates titles and dates. It keeps the site's organisation names, descriptions, bullets, images, scores and ids, and never touches education. Positions that are not in the export are listed and kept.

A position matches when the organisation and start date are the same; small name differences such as "Ltd." are fine. If a position only looks similar, the command asks whether it is the same one. When you confirm a different organisation name, it is saved as `linkedinNames` in `experience.json` so you aren't asked again.

After adding a position, write its bullets by hand. A new organisation also needs an `image` and a `score`; `/resume` shows only the two highest-scored organisations.

The portfolio has one infrastructure-and-AI-focused resume. The `/resume` preview and the original Resume button use the same content from `src/resume/getResumeData.js` and `src/resume/getInfrastructureResumeData.js`. `npm run build` creates the single PDF at the original filename.

Run the import's tests with `npm test`.
