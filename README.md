# @viora-studio/ui-react

Shared, framework-agnostic React UI library for Viora Studio.

This repository is the common source for reusable React components, hooks, utilities, theme primitives and design tokens. Framework-specific applications, routing, rendering and deployment configuration belong in downstream repositories.

## Source layout

- `src/components/ui`: shared UI components
- `src/components/theme-provider.tsx`: shared theme provider
- `src/hooks`: reusable hooks
- `src/lib`: utilities and code highlighting
- `src/styles/globals.css`: shared design tokens and Tailwind CSS theme
- `src/index.ts`: public package exports

## Styling

Components use Tailwind CSS v4 utility classes and shared CSS custom properties. Consuming applications must configure Tailwind to scan this package and import its stylesheet once.

## Scope

No Vite or Next.js applications, examples, routes, pages, build adapters or framework-specific setup are included. Those belong in separate forks based on this library.
