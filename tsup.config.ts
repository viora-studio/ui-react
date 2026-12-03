import { defineConfig } from "tsup"

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  dts: true,
  clean: true,
  splitting: false,
  external: [
    "react",
    "react-dom",
    "@base-ui/react",
    "@shadcn/react",
    "class-variance-authority",
    "cmdk",
    "cn",
    "date-fns",
    "embla-carousel-react",
    "input-otp",
    "lucide-react",
    "react-day-picker",
    "react-resizable-panels",
    "recharts",
    "shiki",
  ],
})
