#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="$HOME/.local/bin:/opt/homebrew/opt/node@24/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) < 24 ? 1 : 0)'; then
  echo "Node.js 24 以降が必要です。"
  exit 1
fi
if [[ ! -d node_modules ]]; then
  echo "初回はこのフォルダで npm ci を実行してください。"
  exit 1
fi
echo "日々ログを開いています。終了するにはこのウインドウで Control + C を押します。"
exec node scripts/run.mjs --open
