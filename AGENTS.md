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
