# Finger Dojo

PWA para aprender y practicar finger drumming en el iPad (pensada para trasladar lo aprendido a una Maschine Mikro MK3).

- 21 lecciones en 5 unidades: primeros golpes, grooves básicos, técnica de dedos (rudimentos), estilos y melodías.
- Tres modos por lección: **Escuchar**, **Paso a paso** (espera a que pulses) y **Practicar** (evalúa tu precisión con estrellas).
- Rejilla de notación con mano (color) y dedo (letra) en cada golpe.
- Tocar libre con batería o pads melódicos (escalas y tónica elegibles) y metrónomo.
- Calibración de latencia, soporte de teclado (1234/QWER/ASDF/ZXCV) y Web MIDI en navegadores de escritorio.
- Sonidos sintetizados con Web Audio: no usa samples ni servicios externos. Funciona sin conexión.

## Ejecutar en local

```sh
python3 -m http.server 8000
```

Abre http://localhost:8000. Para instalarla en el iPad hace falta servirla por HTTPS (por ejemplo, con GitHub Pages) y en Safari usar Compartir → «Añadir a pantalla de inicio».

Al cambiar cualquier archivo, sube la versión de `CACHE` en `sw.js` para que los dispositivos instalados descarguen la nueva.

## Licencia

Copyright © 2026 jnogol

Este programa es software libre: puedes redistribuirlo y/o modificarlo bajo los términos de la [GNU Affero General Public License](LICENSE), versión 3 o posterior, publicada por la Free Software Foundation. Si ofreces una versión modificada a través de una red, tienes que poner su código fuente a disposición de sus usuarios.

La tipografía Oswald (`fonts/`) se distribuye bajo la SIL Open Font License 1.1 (ver `fonts/OFL.txt`), no bajo la licencia del programa.

---

Proyecto personal, sin afiliación con Native Instruments. «Maschine» es una marca de sus respectivos propietarios y se menciona solo para describir la disposición de los pads.
