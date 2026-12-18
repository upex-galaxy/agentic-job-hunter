# agentic-job-hunter

Un agente de IA que arma tu CV con hechos que puedes defender, lo adapta a cada vacante, te ayuda a mejorar tu perfil de LinkedIn y atiende a los reclutadores que te escriben. Las postulaciones quedan en un panel Kanban local.

## Empieza con un mensaje

```bash
git clone https://github.com/upex-galaxy/agentic-job-hunter.git && cd agentic-job-hunter
```

Abre tu agente (Claude Code, Codex, OpenCode o Pi) en esa carpeta y pega:

> Configura Job Hunter para mí desde cero y entrevístame para armar mi CV con el preset Agentic Quality Engineer. No toques mi LinkedIn sin preguntarme.

El agente ejecuta `bun run onboard`, te pregunta lo que falta de a un bloque y genera tu CV en PDF. Necesitas Bun y Chrome; el resto se pide cuando hace falta.

## Aviso importante

> **LinkedIn prohíbe la automatización** en sus términos de uso. Usar este proyecto puede llevar a que restrinjan o cierren tu cuenta. Es **bajo tu propia responsabilidad**. La cuenta del autor ya fue restringida una vez.

Para reducir el riesgo:

- Mantén los topes bajos. El máximo que usa el proyecto es **33 envíos y 40 lecturas por día**; recomendado, menos.
- Deja la autonomía en el valor por defecto: **pedir aprobación antes de enviar o postular**.
- No uses MCPs ni APIs no oficiales de LinkedIn.
- Si LinkedIn muestra un aviso de restricción, el agente se pausa 7 días. No lo saltes.

Este repo no hace prospección en frío ni envía invitaciones: solo responde a quien te escribió y, si lo pides, cambia tu propio perfil de a un cambio aprobado.

## Qué es

- Lee tu bandeja de LinkedIn con un navegador real y un perfil persistente (`playwright-cli`).
- Clasifica cada oferta, la compara con tus preferencias (rango, modalidad, país, stack) y decide: interés, pedir datos o declinar.
- Registra cada oferta en un Kanban local (SQLite) con etapas, notas e historial.
- Te entrevista y guarda cada hecho con su evidencia; lo que no consta no entra en ningún CV.
- Genera un CV maestro en español o inglés y una variante por vacante, en PDF.
- Propone cambios de titular, acerca de, experiencia, educación, aptitudes, foto y banner, con preview y aprobación por cambio.
- Puede coordinar la entrevista con tu calendario (opcional).
- Funciona con Claude Code, Codex, OpenCode y Pi.

## Requisitos

| Para | Necesitas |
|---|---|
| CV y panel | [Bun](https://bun.sh) 1.1 o superior, Chrome, Chromium o Edge, y uno de estos agentes: Claude Code, Codex, OpenCode o Pi |
| LinkedIn | [`playwright-cli`](https://www.npmjs.com/package/@playwright/cli) y una cuenta tuya |
| Vigilante de la bandeja | `jq` y `bash` |
| CV en Word (opcional) | Python 3 con `python-docx` |
| Verificar el texto del PDF (opcional) | `poppler` (`pdftotext`, `pdftoppm`) |

## Instalación manual

Es lo mismo que hace el agente con el mensaje de arriba.

1. `bun run onboard`: deja listas las skills y la carpeta de estado, y dice qué falta.
2. `bun run setup`: preferencias, autonomía y notificaciones.
3. Entrevista: completa `cv/base/facts.json` (`bun run cv gaps` dice qué falta).
4. `bun run cv master`, escribe titular y resumen, y `bun run cv build`.
5. Para LinkedIn: `scripts/browser.sh login` ([guía](docs/browser-profile.md)) y valida los selectores de la bandeja (`docs/selectors.md`).
6. Abre el panel con `bun run board` y lanza el agente con `scripts/launch.sh` (o programa el horario, ver `docs/scheduler.md`).

## Uso

```bash
bun run board                     # panel en http://localhost:4747 (JOBHUNTER_BOARD_PORT cambia el puerto)
bun run jobs add --company Acme --role "QA Engineer" --recruiter "Nombre"
bun run jobs move 1 en_revision
bun run jobs note 1 "pide inglés B2"
bun run jobs log 1 "respondí con el rango y la modalidad"
bun run jobs list
bun run jobs template declinar

bun run cv variant --offer oferta.json   # carpeta de la vacante y tabla de encaje
bun run cv build --variant <carpeta>     # PDF de la variante
bun run cv status                        # variantes desactualizadas
bun run profile preview                  # cambios de perfil pendientes
```

Etapas del Kanban: `recibida`, `en_revision`, `postulada`, `cv_enviado`, `entrevista`, `negociacion`, `oferta`, `cerrada`, `descartada`. Arrastra las tarjetas entre columnas en el panel.

Horario por defecto: arranque a las 7:00, el vigilante revisa la bandeja hasta las 21:00. Se cambia en `config/schedule.conf`.

Niveles de autonomía (`config/preferences.json`, campo `autonomy`):

| Valor | Significado |
|---|---|
| `ask_before_send` | Por defecto. Pide aprobación antes de enviar o postular |
| `reply_alone_ask_to_apply` | Responde solo, pide aprobación para postular o mandar CV |
| `full_auto` | Hace todo sin pedir aprobación |

## Arquitectura

```mermaid
flowchart LR
  S[Scheduler: launchd, cron u Orca] -->|7:00 y cada 10 min| L[scripts/launch.sh]
  L --> A[Agente: Claude Code, Codex, OpenCode o Pi]
  A --> K[skills en .agents/skills]
  A -->|bash, background| W[scripts/wait-inbox.sh]
  W -->|playwright-cli| LI[(LinkedIn, perfil persistente)]
  W -->|VERDICT| A
  A -->|playwright-cli| LI
  A -->|bun run jobs| DB[(~/.agentic-job-hunter/jobs.db)]
  B[bun run board: Bun.serve + HTML] --> DB
  A -->|notify.sh| N[Archivo, osascript, notify-send, Slack o WhatsApp]
```

El vigilante duerme sin gastar tokens y termina con un veredicto: `MENSAJE`, `PENDIENTE`, `RELOJ`, `LATIDO`, `FIN_DEL_DIA`, `SESION_PERDIDA` o `ERROR`. El agente lo atiende y lo relanza. `watcher.alive` evita lanzar duplicados.

```
AGENTS.md                  cuerpo único de instrucciones (CLAUDE.md lo importa)
.agents/skills/            store único de skills
  onboarding/              primer uso desde un solo mensaje
  candidate-interview/     hechos, evidencias y brechas
  linkedin-profile/        cambios del perfil propio con aprobación
  recruiter-attention/     flujo de la bandeja
  cv-tuning/               CV maestro y variantes
  linkedin-browser/        playwright-cli con perfil persistente
  interview-scheduling/    calendario (opcional)
presets/                   áreas de entrevista (Agentic Quality Engineer)
cv/                        tu fuente de hechos, CV maestro y variantes (ignorados)
config/                    schedule.conf, selectors.json y ejemplos; tus preferencias quedan ignoradas
scripts/                   launch, close, vigilante, relojes, notificaciones, setup
src/ board/                CLI de jobs, API y panel
docs/                      scheduler, selectores, pruebas, MCPs y STATUS
```

## Datos y privacidad

El repo no versiona estado ni datos de terceros. Todo lo que se genera vive en `~/.agentic-job-hunter/` (base de datos, diarios, relojes, perfil del navegador) o en rutas ignoradas por `.gitignore` (`cv/base/` salvo las plantillas, `cv/applications/`, los `.docx` y `.pdf`, `.playwright-cli/`, `config/preferences.json`, `.env`). Revisa `git status` antes de cada commit. El panel escucha solo en `127.0.0.1` y no tiene autenticación.

## Pruebas

```bash
bun test
```

Las pruebas no abren LinkedIn ni lanzan agentes: simulan la bandeja con `JOBHUNTER_FAKE_INBOX` y usan `--dry-run`. Ver `docs/testing.md`. Qué está verificado y qué requiere una sesión real de LinkedIn: `docs/STATUS.md`.

## Licencia

MIT. Ver `LICENSE`.
