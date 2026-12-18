# Selectores de la bandeja de LinkedIn

`scripts/wait-inbox.sh` lee la lista de conversaciones con lo que dice `config/selectors.json`. **LinkedIn cambia su HTML sin aviso**: hoy usa clases con hash (por ejemplo `etwa2n etwf2f`) que pueden cambiar en cada despliegue, así que el lector no depende de clases. Se apoya en roles, atributos y el orden de los elementos. El campo `validated` queda en `false` hasta que alguien confirme el lector con una sesión real.

| Clave | Qué es |
|---|---|
| `inbox_url` | `/messaging/thread/new/`. Muestra la lista sin abrir ninguna conversación |
| `conversation_item` | `[role=listitem]`. También coincide con las burbujas del hilo abierto; solo cuentan las que tienen la clave del hilo |
| `thread_key_attribute`, `thread_key_marker` | El atributo `componentkey` que contiene `_facepile_`. Lo que sigue al marcador es base64 de un binario que trae el id real del hilo |
| `thread_id_pattern` | Cómo es ese id dentro del binario (`2-…`) |
| `thread_url_prefix` | Con el id forma la URL del hilo, que es el `id` del veredicto. Una fila sin id se salta |
| `text_block` | `p`. El primero es el nombre, el segundo la fecha y el último la vista previa |
| `unread_label_pattern` | Expresión regular, sin distinguir mayúsculas, que tiene que coincidir con un `aria-label` completo de la fila. La marca es un `<span aria-label="Unread messages">` con el número de mensajes. Las variantes en español son una suposición: LinkedIn en español no se probó |
| `login_path_patterns` | Rutas que significan sesión vencida; el vigilante emite `ERROR` de login |

## No abras estas URLs para leer la bandeja

`/messaging/` y `/messaging/?filter=unread` abren solas una conversación (la más reciente, o la primera sin leer) y la marcan como leída. El vigilante se perdería justo ese mensaje. Por eso `inbox_url` es `/messaging/thread/new/`.

## Cómo validarlo

Con tu sesión iniciada (ver [browser-profile.md](browser-profile.md)):

1. Abre la bandeja: `scripts/browser.sh open https://www.linkedin.com/messaging/thread/new/`.
2. Cuenta las conversaciones que ves y cuáles están sin leer. No hagas clic en ninguna.
3. Ejecuta el mismo JS que usa el vigilante sobre esa página:

   ```bash
   sel=$(jq -c 'del(._comment)' config/selectors.json)
   eval "$(grep -E '^\s*js="' scripts/wait-inbox.sh)"
   playwright-cli -s=linkedin --raw eval "$js" | jq -r . | jq '[.[] | {id, name, unread}]'
   ```

   El `eval` copia la línea `js=` tal como está en el script, así que prueba exactamente el JS del vigilante. `playwright-cli --raw eval` devuelve el resultado como texto JSON entre comillas: el primer `jq -r .` lo desarma. Si el resultado es `"unreadable"`, hay filas pero ninguna se pudo leer: los selectores quedaron viejos.

4. Tiene que haber una entrada por conversación visible, cada una con un `id` distinto que empieza con `https://www.linkedin.com/messaging/thread/2-`, y `unread` en `true` solo en las que ves sin leer. Si no coincide, inspecciona la fila con `playwright-cli -s=linkedin snapshot` y ajusta `config/selectors.json`.
5. Cuando coincide también con al menos una conversación sin leer, pon `"validated": true`.

Un lector roto no rompe nada visible: la lista llega vacía y el vigilante emite `LATIDO` sin avisar de mensajes nuevos. Si tienes mensajes sin leer y el agente no los ve, revisa primero este archivo.
