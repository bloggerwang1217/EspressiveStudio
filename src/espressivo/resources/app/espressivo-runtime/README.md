# Espressivo Runtime Bundle

This directory is the product-owned runtime bundle target for Espressivo Studio.

The current runtime source remains in the adjacent `espress.` checkout during development. Build integration copies or vendors the runtime into the application bundle so the core workbench services can start it without requiring users to launch terminal commands.

The build script injects production preview scripts into `preview-app/package.json` and builds `preview-app/dist` when dependencies are available. The desktop bootstrap prefers `npm run start:production` when `dist/index.html` exists, falling back to the development `npm run start` contract only for local runtime checkouts that have not been built yet.
