#!/bin/bash
set -e
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
unset OPENAI_API_KEY CODEX_API_KEY OPENAI_BASE_URL

echo ""
echo "=============================================="
echo "       SECRET TALES – CHATGPT BUILDING"
echo "=============================================="
echo ""

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js fehlt. Bitte zuerst die LTS-Version installieren:"
  echo "https://nodejs.org/"
  echo ""
  read -r -p "Enter zum Schließen ..."
  exit 1
fi

if ! command -v codex >/dev/null 2>&1; then
  echo "Installiere Codex CLI..."
  curl -fsSL https://chatgpt.com/codex/install.sh | sh
  export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
fi

if ! command -v codex >/dev/null 2>&1; then
  echo "Codex CLI wurde nicht gefunden. Terminal neu öffnen und erneut starten."
  read -r -p "Enter zum Schließen ..."
  exit 1
fi

STATUS="$(codex login status 2>&1 || true)"
echo "$STATUS"
if ! printf "%s" "$STATUS" | grep -Eiq "chatgpt|oauth"; then
  if printf "%s" "$STATUS" | grep -Eiq "api[ _-]?key"; then
    echo ""
    echo "Codex ist noch mit einem API-Key angemeldet."
    echo "Bitte zuerst 'codex logout' und danach 'codex login' eingeben."
    echo "Wähle im Browser 'Mit ChatGPT anmelden' – nicht API-Key."
    read -r -p "Enter zum Schließen ..."
    exit 1
  fi
  echo ""
  echo "Bitte melde dich im Browser mit deinem ChatGPT-Konto an."
  codex login
fi

echo ""
echo "Starte Secret Tales Building Studio..."
node local-chatgpt-bridge/server.mjs
