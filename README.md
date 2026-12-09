# @viora-studio/ui-react

[![npm version](https://img.shields.io/npm/v/@viora-studio/ui-react?logo=npm)](https://www.npmjs.com/package/@viora-studio/ui-react)

Shared React UI components and design system for Viora Studio. This package is framework-agnostic and can be consumed by Next.js, Vite or any React application.

## Preview

Explore the components and see the design system in action:

- [**Live Preview**](https://tpl-viora.rodriaum.com/)
- [Preview Repository](https://github.com/viora-studio/template-preview)

## Install

```bash
pnpm add @viora-studio/ui-react
```

Import the stylesheet once in the application entry point or root layout:

```ts
import "@viora-studio/ui-react/styles.css"
```

Then import components from the package:

```tsx
import { Button, Card, CardContent, CardHeader, CardTitle } from "@viora-studio/ui-react"
```

## Theme

The package exports `ThemeProvider` and `useTheme`. Wrap the application with the provider if the application wants to use the shared theme state. The provider toggles the `light` and `dark` classes on the document root and supports `system` preference.

## Styling

The package ships a compiled Tailwind CSS v4 stylesheet. It includes the shared design tokens, component utilities, Inter Variable font and the component styles generated from `src/components`. Import `styles.css` once. Do not import the source `globals.css` directly from a consuming application.

The stylesheet includes Tailwind's base styles. If the consuming application also imports its own Tailwind preflight, ensure the styles are ordered deliberately to avoid duplicate resets.

## Development

```bash
pnpm install
pnpm typecheck
pnpm build
```

## Framework integrations

This repository contains no application examples, routing, page layouts, Vite setup or Next.js setup. Keep those integrations in the respective template repositories.
