# AGENTS.md

Finger Dojo: PWA para aprender y practicar finger drumming en el iPad. Es HTML + CSS + JavaScript vanilla, sin build ni dependencias. Todo el texto de la interfaz y la documentación están en español.

## Cómo probar

Las pruebas se hacen **levantando la app en una IP local accesible desde la Wi-Fi local**, para poder abrirla desde el iPad u otro dispositivo conectado a la misma red. No basta con `localhost`/`127.0.0.1`: otros dispositivos no pueden acceder a él.

1. Averigua la IP local de la Wi-Fi. Lo más fiable es la IP de origen de la ruta por defecto:

   ```sh
   ip route get 1.1.1.1   # campo «src» (p. ej. src 192.168.1.49)
   ```

   `hostname -I` también sirve, pero incluye interfaces de Docker/Tailscale; elige la de la Wi-Fi.

2. Sirve la app en el **puerto 8000 si no está ocupado** (`ss -ltn | grep ':8000 '` para comprobarlo). Si está ocupado, usa el siguiente libre (8001, 8002…) e indica siempre en qué puerto se ha levantado.

3. Levanta el servidor vinculado a esa IP (o a `0.0.0.0`, que escucha en todas) y comprueba que responde antes de avisar al usuario:

   ```sh
   python3 -m http.server 8000 --bind 0.0.0.0
   curl -sI http://<IP-local>:8000/ | head -n 1
   ```

4. Indica la URL exacta que hay que abrir en el dispositivo: `http://<IP-local>:8000`. Si dejas el servidor levantado para que el usuario pruebe, dile cómo pararlo; si no, páralo al terminar.

Sobre HTTP (sin HTTPS) el service worker no se registra, así que la app se sirve siempre fresca y no hace falta tocar la caché para probar. Al publicar un cambio, sube la versión de `CACHE` en `sw.js` para que los dispositivos con la PWA instalada descarguen la nueva (ver `README.md`).

## Convenciones

- **Colores de mano**: `--left` (azul) = mano izquierda; `--right` (verde) = mano derecha. El ámbar/naranja (`--warn`) se reserva exclusivamente para avisos: última vuelta del modo Practicar y audio parado. En la última vuelta **todas** las franjas de los pads pasan a ámbar, por eso ninguna mano puede usar naranja (dejarían de distinguirse las manos).
- Los colores viven como variables CSS en `css/style.css` y se referencian con `var(--…)`; evita valores de color hardcodeados en CSS o JS.

## Estilo visual

Referencia: negro cálido, luz de un foco, crema, cromo y latón. La app debe parecer un instrumento, no un panel de administración.

- **Paleta**: fondo negro cálido (`--bg`, `--bg2`) y texto crema (`--text`). No uses grises azulados ni negro puro.
- **Papel de cada color**: el crema (`--accent`) es el único acento (botón principal, lección siguiente, «perfecto», celdas activas de la rejilla sin mano). El rojo (`--bad`) es solo para fallos. Azul, verde y ámbar tienen el papel descrito arriba. No añadas un segundo color de acento.
- **Tipografía**: el texto corrido usa la fuente del sistema. La condensada en mayúsculas (`--display`, Oswald, guardada en `fonts/`) se reserva para lo que se lee de un vistazo: nombre de la app, títulos `h1` y `h2`, número de tempo, cuenta atrás y nombres de los pads. Nunca para párrafos ni botones. Los `h2` van en mayúsculas, con espaciado amplio y una línea fina debajo.
- **Pads**: redondos, con casco negro mate y aro metálico (`--metal`). Los melódicos llevan la piel más clara y la tónica, el aro crema. La franja del color de mano va en la parte inferior.
- **Formas**: solo los radios `--radius-s`, `--radius` y `--radius-lg`, más los círculos. Sin píldoras (pestañas, insignias, avisos) ni degradados decorativos. Las cajas con fondo propio se reservan para lo que muestra algo en vivo (evaluación, rejilla) o flota (modal, guía).
- **Estructura**: las secciones se separan con títulos y líneas finas, no envolviendo cada bloque en una tarjeta. Las listas de elementos (p. ej. lecciones) van en filas.
- **Fondos**: sin imágenes ni ilustraciones de fondo; estorban al contenido. La única atmósfera es la luz cenital suave de `body`.
