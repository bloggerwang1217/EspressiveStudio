# Espressivo Runtime Bundle

This directory is the product-owned runtime bundle target for Espressivo Studio.

The current runtime source remains in the adjacent `espress.` checkout during development. Build integration copies or vendors the runtime into the application bundle so the core workbench services can start it without requiring users to launch terminal commands.

The current desktop bootstrap starts `preview-app` through its npm script, so `preview-app/node_modules` is intentionally retained when the runtime is copied into the application bundle. Replace this with a prebuilt runtime artifact when the preview server and React preview are packaged for production.
