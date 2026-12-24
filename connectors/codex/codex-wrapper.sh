#!/usr/bin/env bash
set -euo pipefail
export MEKO_DATAPACK_PATH="${MEKO_DATAPACK_PATH:-.meko}"
export MEKO_AGENT_ID="codex"

echo "[Meko Codex Wrapper] Priming context from $MEKO_DATAPACK_PATH..."
node meko-sdk/cli/index.mjs context prime --agent codex --task "${1:-general}" > /dev/null
echo "[Meko Codex Wrapper] Context primed. Ready for Codex execution."
