# Estado de verificación

Última revisión: noviembre de 2026, en macOS con Bun 1.4, Python 3.9 y Chrome. Lo que figura como verificado tiene una prueba en `bun test` o se ejecutó a mano sin cuenta de LinkedIn.

## Verificado

| Pieza | Cómo |
|---|---|
| CLI `bun run jobs` | `tests/jobs.test.ts`: altas, etapas inválidas, notas, log, plantillas |
| API del panel | `tests/jobs.test.ts`: `PATCH /stage` (válido, etapa inválida, id inexistente, JSON roto), `POST /notes`, 404 |
| `bun run setup` | `tests/setup.test.ts` en modo `--yes`, con variables `JOBHUNTER_SETUP_*` y sin terminal, sobre una copia del repo y con `HOME` temporal. El modo interactivo se probó a mano con una pseudo terminal |
| Vigilante `wait-inbox.sh` | `tests/scripts.test.ts` con `JOBHUNTER_FAKE_INBOX`: `MENSAJE`, `PENDIENTE`, `RELOJ`, `LATIDO`, `FIN_DEL_DIA`, `SESION_PERDIDA` y `ERROR` (lecturas fallidas, login, vigilante duplicado). También en Linux con GNU `stat` |
| JS de lectura de la bandeja | Un `playwright-cli` falso captura el JS generado desde `config/selectors.json`, que se ejecuta contra un DOM mínimo con la estructura de diciembre de 2026 (filas con `componentkey`, burbujas excluidas, filas sin id descartadas). En diciembre de 2026 se ejecutó `read_inbox` sobre la bandeja real, en Linux: 14 de 14 conversaciones con id único. Con una página real, `playwright-cli --raw eval` imprime el resultado entre comillas (literal JSON) y la lista tarda alrededor de un segundo en aparecer: el lector desarma las comillas y reintenta hasta `RENDER_WAIT_SECONDS`. Validado (`validated: true`) con una conversación sin leer: 14 filas y solo esa con `unread: true`. LinkedIn en español no se probó |
| `launch.sh` y `close.sh` | `--dry-run`, fuera de horario, lanzamiento de un agente falso, guardia contra duplicados y cierre por PID. También con el entorno mínimo de launchd (`env -i`), y en Linux con el sistema en español (`ps` y `date` corren con `LC_ALL=C`) |
| Relojes, pendientes, `notify.sh` (canales `file` y `desktop`) | `tests/scripts.test.ts`, `desktop` con un `notify-send` simulado. En diciembre de 2026 también con `notify-send` real en Linux, desde una sesión y con el entorno vacío de cron (`env -i`): las dos notificaciones aparecieron en pantalla |
| `build_cv.py` | `tests/cv.test.ts` con el venv local: CV desde la plantilla vacía y desde `tests/fixtures/`, reabierto con python-docx; corte por `never_include` |
| Plantillas launchd y cron | `scripts/scheduler/render.sh` y `plutil -lint` |
| Primer uso (`bun run onboard`) | `tests/onboard.test.ts` sobre una copia sin configuración y un clon limpio con `HOME` temporal |
| Capas del CV y PDF | `tests/cv-layers.test.ts` con un candidato inventado: maestro, variante en inglés, A4, texto comparado con `pdftotext`. Render y paginación de dos páginas revisados a la vista en macOS con Chrome |
| Primer uso por chat con un agente real | Claude Code 2.1.332 en modo no interactivo (`claude -p`), clon limpio y `HOME` vacío, candidato inventado: preferencias, entrevista, CV maestro y variante en PDF, propuesta de perfil con texto pegado, rechazo respetado y ninguna llamada al navegador |
| Cambios de perfil | `tests/profile.test.ts`: preview, rechazo sin cambios, aprobación por cambio, bloqueo si el perfil cambió, verificación. **Simulado**, sin LinkedIn |
| `scripts/browser.sh` | Solo en `--dry-run`: comando generado y rechazo de rutas y URLs no válidas |
| `agents:setup` y `agents:compat` | `tests/agents.test.ts` y un clon limpio. Codex: `codex debug prompt-input` muestra `AGENTS.md` y las skills. OpenCode: `opencode debug config` carga `AGENTS.md`. Pi lee las skills de `.agents/skills` (OpenCode y Pi se comprobaron antes de añadir `onboarding`, `candidate-interview` y `linkedin-profile`). Claude Code: `CLAUDE.md` importa `AGENTS.md` y `.claude/skills` enlaza al store |
| Scripts de bash | `bash -n` en todos los `.sh` |

## Requiere login real de LinkedIn (sin verificar)

- Login manual con `bun run setup` y el perfil persistente de `playwright-cli`.
- Leer un hilo, escribir y enviar un mensaje (skill `linkedin-browser`).
- Leer y editar secciones del perfil, incluida la subida de foto y banner (skill `linkedin-profile`).
- Detección de avisos de restricción y la pausa de 7 días con una página real.

## Sin verificar por otros motivos

- El primer uso en la interfaz interactiva (diálogo de confianza y avisos de permisos) y con Codex, OpenCode o Pi.
- Una sesión con un agente real atendiendo la bandeja.
- PDF en Linux o Windows: la búsqueda de Chrome está escrita, no probada.
- Las comprobaciones contra invenciones cubren cifras y el vocabulario conocido (preset y aptitudes). Una herramienta fuera de esa lista en un texto libre no se detecta: la revisa una persona.
- launchd y cron cargados de verdad, y `AGENT_CMD` dentro de tmux o Terminal.app (el entrecomillado se comprobó, la ejecución no).
- `shellcheck`: no estaba instalado en la máquina de prueba.
- Conversión a PDF con LibreOffice.
- Canales `osascript`, `slack` y `whatsapp` de `notify.sh`, y la skill `interview-scheduling` con Google Calendar.
