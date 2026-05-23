# Espressivo Core Overlay

Files in this directory are copied into the Code OSS source tree by
`prepare_vscode.sh` before dependency installation and compilation.

This overlay is first-party product code. It is not a VS Code extension and
must not depend on the extension host for product startup, score preview,
project state, runtime lifecycle, import/export, validation, or review
workflow ownership.

The extension host remains available as plugin infrastructure for Claude Code,
Codex, and future Espressivo plugins. If Code OSS defaults conflict with the
score-first product model, change the product fork while preserving only the
substrate APIs required by plugins.

An `espressivo.studio` extension may exist later only as a compatibility shim
for extension-facing commands or API boundaries. It must not own core product
behavior.
