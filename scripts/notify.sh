#!/usr/bin/env bash
# Notificación opt-in al dueño. Uso: notify.sh "<texto>"
# Canales activos: config/notify.json (copia de notify.example.json). Sin ese archivo, no hace nada.
# shellcheck source=lib/env.sh
source "$(dirname "$0")/lib/env.sh"
CFG="${JOBHUNTER_NOTIFY_CONFIG:-$ROOT/config/notify.json}"; [ -f "$CFG" ] || exit 0
MSG="${1:?uso: notify.sh \"<texto>\"}"
for ch in $(jq -r '.enabled[]' "$CFG"); do
  case "$ch" in
    file) p=$(jq -r '.file.path' "$CFG"); p="${p/#\~/$HOME}"; mkdir -p "$(dirname "$p")"; echo "$(date '+%F %T') $MSG" >> "$p" ;;
    desktop)
      # Linux (libnotify). Cron no trae DISPLAY ni DBUS_SESSION_BUS_ADDRESS: se derivan solo para esta llamada.
      command -v notify-send >/dev/null 2>&1 || continue
      bus="${DBUS_SESSION_BUS_ADDRESS:-}"; sock="/run/user/$(id -u)/bus"
      [ -z "$bus" ] && [ -S "$sock" ] && bus="unix:path=$sock"
      env DISPLAY="${DISPLAY:-:0}" ${bus:+"DBUS_SESSION_BUS_ADDRESS=$bus"} notify-send --app-name="Job Hunter" "Job Hunter" "$MSG" >/dev/null 2>&1 ;;
    osascript) osascript -e "display notification \"${MSG//\"/\\\"}\" with title \"Job Hunter\"" ;;
    slack) url="${JOBHUNTER_SLACK_WEBHOOK:-}"; [ -n "$url" ] && curl -s -X POST -H 'content-type: application/json' --data "$(jq -n --arg t "$MSG" '{text:$t}')" "$url" >/dev/null ;;
    whatsapp) [ -n "${JOBHUNTER_WHATSAPP_URL:-}" ] && curl -s -X POST -H "authorization: ${JOBHUNTER_WHATSAPP_TOKEN:-}" -H 'content-type: application/json' --data "$(jq -n --arg t "$MSG" --arg to "${JOBHUNTER_WHATSAPP_TO:-}" '{to:$to,text:$t}')" "$JOBHUNTER_WHATSAPP_URL" >/dev/null ;;
  esac
done
exit 0
