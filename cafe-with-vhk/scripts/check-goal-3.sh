#!/usr/bin/env sh
set -e
npm run lint
npm run typecheck
npm run build
test -f src/components/BepPanel.tsx
test -f src/lib/calc/bep.ts
