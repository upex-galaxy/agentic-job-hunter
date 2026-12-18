# Herramientas, MCPs y notificaciones

## LinkedIn: solo CLI

LinkedIn se usa con la CLI `playwright-cli` ([perfil de navegador](browser-profile.md)). **No hace falta ningún MCP**, y no se usa ni el MCP de Playwright ni ningún MCP o API de LinkedIn: un MCP de navegador abre otra sesión fuera de este perfil, y los que scrapean LinkedIn hacen más probable que restrinjan la cuenta.

## MCPs opcionales

| Servidor | Para qué | Necesario |
|---|---|---|
| Google Calendar | Libre u ocupado y crear el evento de entrevista (`interview-scheduling`) | No |
| Gmail | Enviar el CV por correo cuando el reclutador lo pida | No |

Las credenciales de cada MCP se configuran en tu agente, no en este repo. Un 401 o 403 significa que falta o venció la credencial: corrígela y reinicia la sesión.

## Notificaciones

Todas son opt-in. `bun run setup` crea `config/notify.json` (ignorado por git) a partir de `config/notify.example.json`. `scripts/notify.sh "<texto>"` envía a cada canal de la lista `enabled`.

| Canal | Qué hace | Configuración |
|---|---|---|
| `file` | Añade una línea a `~/.agentic-job-hunter/notifications.log` | ninguna |
| `osascript` | Notificación de macOS | ninguna |
| `desktop` | Notificación de escritorio en Linux con `notify-send` (libnotify); sin `notify-send`, no hace nada | ninguna |
| `slack` | POST a un webhook entrante | variable `JOBHUNTER_SLACK_WEBHOOK` |
| `whatsapp` | POST a una pasarela HTTP que tú elijas | `JOBHUNTER_WHATSAPP_URL`, `_TOKEN` y `_TO` |

Los valores secretos van en variables de entorno o en un `.env` local, nunca en `notify.json`. Sin `notify.json`, no se envía nada.

Un aviso es la única forma de que el agente te pida aprobación fuera de la sesión: con `ask_before_send` conviene activar al menos `file`, `osascript` (macOS) o `desktop` (Linux).
