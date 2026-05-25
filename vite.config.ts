import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Use a base path matching the GitHub Pages project URL so asset URLs resolve
// when hosted at https://<user>.github.io/blurroom/. Override at build time
// with BLURROOM_BASE if the repository name is different.
const base = process.env.BLURROOM_BASE ?? "/blurroom/";

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react()],
  build: {
    target: "es2020",
  },
});
