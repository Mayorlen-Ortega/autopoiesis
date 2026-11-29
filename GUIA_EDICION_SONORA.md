# Guía de Edición Sonora — AUTOPOIESIS

Esta guía explica cómo personalizar la base armónica, el pulso, los timbres y la reverberación de la obra en el archivo [`js/audio/SystemSound.js`](./js/audio/SystemSound.js).

---

## 1. ¿Por qué a veces no se reflejan los cambios en el navegador?

Los navegadores web (Chrome, Edge, Firefox) almacenan en **memoria caché** los módulos JavaScript de audio. Si editas el archivo y solo presionas `F5`, es común que el navegador continúe ejecutando la versión en caché.

### Soluciones:
* **Recarga forzada:** Usa `Ctrl + Shift + R` (o `Ctrl + F5`).
* **Cache-busting:** Si necesitas forzar la actualización a nivel de código, cambia la etiqueta de versión en [`index.html`](./index.html) y [`js/main.js`](./js/main.js) (por ejemplo: `?v=v2`, `?v=v3`).

---

## 2. Base Armónica y Pulso

El archivo principal a editar es:
👉 [`js/audio/SystemSound.js`](./js/audio/SystemSound.js)

La capa automática conserva un pad de **Fmaj7(add9)** y **Am9**, además de un pulso grave lento. El pad emerge con la autogénesis y gana cuerpo durante la organización; el cambio a Am9 y el regreso a Fmaj7(add9) duran 8 segundos cada uno.

La lista de notas, la cadena de salida, el planificador y el sintetizador de melodía se conservan comentados en `SystemSound.js`. La capa de marimba también se conserva comentada en `EnvironmentSound.js`, con notas, intervalo, duración, volumen y parciales editables. Ninguna de estas capas suena mientras siga comentada. Las colisiones aún deforman la membrana y generan chispas visuales.

---

## 3. Tabla de Frecuencias: Fmaj7(add9) y Am9

Las frecuencias del pad se organizan alrededor de **Fmaj7(add9)** (Fa mayor con 7ma mayor y 9na) y **Am9** (La menor con 9na).

| Nota Musical | Octava 3 (Grave / Cálida) | Octava 4 (Media / Cristalina) | Octava 5 (Aguda / Brillante) | Función Armónica |
| :---: | :---: | :---: | :---: | :--- |
| **F (Fa)** | `174.61 Hz` | `349.23 Hz` | `698.46 Hz` | Fundamental de Fmaj7 |
| **G (Sol)** | `196.00 Hz` | `392.00 Hz` | `783.99 Hz` | 9na de Fmaj7 / 7ma de Am9 |
| **A (La)** | `220.00 Hz` | `440.00 Hz` | `880.00 Hz` | 3ra de Fmaj7 / Fundamental de Am9 |
| **B (Si)** | `246.94 Hz` | `493.88 Hz` | `987.77 Hz` | 9na de Am9 |
| **C (Do)** | `261.63 Hz` | `523.25 Hz` | `1046.50 Hz` | 5ta de Fmaj7 / 3ra de Am9 |
| **D (Re)** | `293.66 Hz` | `587.33 Hz` | `1174.66 Hz` | 6ta / 11na (puente de paso) |
| **E (Mi)** | `329.63 Hz` | `659.25 Hz` | `1318.51 Hz` | 7ma de Fmaj7 / 5ta de Am9 |

---

## 4. Control del Timbre y Reverberación

En [`js/audio/SystemSound.js`](./js/audio/SystemSound.js), dentro del método `start()`, puedes controlar el color y la atmósfera del pad:

### A. Ajuste de Reverberación Espacial
```javascript
this.padReverb = this._createReverbNode(5.2, 2.0);
this.padDryGain.gain.setValueAtTime(0.62, now);
this.padWetGain.gain.setValueAtTime(0.42, now);
```

La cola larga suaviza el pad sin añadir notas agudas ni ataques percusivos.

### B. Ajuste de Calidez del Filtro
```javascript
this.padFilter.frequency.setValueAtTime(220, now);
```

El filtro se abre lentamente conforme se organiza el sistema. Las notas melódicas y los sonidos tonales de impacto no se sintetizan en esta versión.
