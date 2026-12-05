# Secret Tales – lokale ChatGPT-Verbindung (Mac)

Diese Variante nutzt die lokale Codex-CLI-Anmeldung mit deinem ChatGPT-Konto. Ein OpenAI-Platform-API-Key ist dafür nicht nötig. Die lokale Verbindung bindet ausschließlich an 127.0.0.1 auf deinem Mac.

## Start

1. Repository als ZIP herunterladen und entpacken.
2. Falls Node.js fehlt, die LTS-Version von https://nodejs.org/ installieren.
3. START-SECRET-TALES-MAC.command im entpackten Ordner starten. Falls macOS sie blockiert: Rechtsklick → Öffnen oder im Terminal `bash START-SECRET-TALES-MAC.command` ausführen.
4. Beim ersten Start wird Codex CLI installiert und die Browser-Anmeldung mit deinem ChatGPT-Konto geöffnet.
5. Das Studio öffnet sich unter http://127.0.0.1:43171/generator/chatgpt-building-studio.html.

## Wichtig

- Das Terminalfenster und der lokale Server müssen geöffnet bleiben, solange du das Studio verwendest.
- Codex verwendet die verfügbaren Nutzungslimits deines ChatGPT-Tarifs. API-Abrechnung über die Plattform ist für diesen lokalen Ablauf nicht vorgesehen.
- Der lokale Codex-Prozess bekommt nur einen temporären Arbeitsordner, das hochgeladene Foto und die Gebäudespezifikation. Er läuft mit Read-only-Sandbox.
- Diese lokale Lösung macht die KI-Funktionen nicht automatisch auf der gehosteten GitHub-Pages-Version verfügbar. Die Cloud-Version benötigt weiterhin einen unterstützten Remote-KI-Zugang.
- Ein einzelnes Foto kann verdeckte Seiten und die Rückseite nicht exakt zeigen; diese werden plausibel ergänzt.
