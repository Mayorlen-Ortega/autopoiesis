# AUTOPOIESIS — Obra Audiovisual Generativa (60.0s)

> **Concurso:** *Chile Re-Descubre: La tecnocreatividad revive nuestra ciencia* (Edición 2026)  
> **Organizan:** ACHIPEC (Asociación Chilena de Periodistas y Profesionales de la Comunicación de la Ciencia), CRTIC (Centro de Revolución Tecnológica para las Industrias Creativas) y Congreso Futuro (apoya *Innovación El Mercurio*).  
> **Caso Seleccionado:** *Definición de vida, autopoiesis* — Humberto Maturana & Francisco Varela (1972).

---

## 1. Descripción para postulación

**AUTOPOIESIS: Existir es crearse** es una experiencia audiovisual web de 60 segundos sobre la autopoiesis, concepto propuesto por los científicos chilenos Humberto Maturana y Francisco Varela para describir cómo los seres vivos producen y mantienen su propia organización. La obra busca acercar ese aporte al público mediante una experiencia que combina imagen, sonido y una breve narrativa.

En pantalla, una red de nodos se organiza dentro de una membrana dinámica. Las perturbaciones del entorno orbitan alrededor del sistema y, al tocar su límite, lo deforman y generan destellos. Mientras tanto, el organismo cambia de forma: de célula a planta, pez y escarabajo. Es una interpretación visual de cómo un sistema puede transformarse y conservar su continuidad.

El paisaje sonoro combina síntesis en tiempo real, voces generadas con inteligencia artificial y espacialización binaural HRTF, que sitúa sonidos alrededor del oyente. Imagen, sonido y texto avanzan sincronizados en una línea temporal de un minuto, con un cierre gradual.

Desarrollada con Canvas 2D y Web Audio API, la obra integra la tecnología como parte de su lenguaje artístico: la frontera, las perturbaciones y la reorganización estructuran lo que el público ve y escucha. Así propone experimentar el concepto científico mediante una creación tecnocreativa que articula pertinencia temática, integración tecnológica y claridad conceptual.

---

## 2. Alineación con las Bases y Criterios del Concurso

| Criterio de Evaluación | Ponderación | Implementación en la Obra |
| :--- | :---: | :--- |
| **Calidad artística y conceptual** | **40%** | El contraste visual, la membrana orgánica, las transformaciones y la narrativa sincronizada dan forma al concepto y sostienen un mensaje reconocible. |
| **Innovación tecnocreativa** | **30%** | Canvas 2D y Web Audio API se integran como recursos expresivos: visuales generativos, sonido espacial HRTF y voces generadas con IA forman parte de una misma secuencia audiovisual. |
| **Pertinencia temática** | **30%** | La frontera, las perturbaciones y los cambios de forma proponen una interpretación visual y sonora de la autopoiesis y su relación con el entorno. |

---

## 3. Especificaciones Técnicas

* **Plataforma:** Aplicación web modular que se ejecuta en un navegador moderno.
* **Stack Tecnológico:**
  * JavaScript Moderno (ES6+ Modular).
   * HTML5 Canvas 2D para los visuales.
   * Web Audio API con síntesis en tiempo real, filtros, buses de ganancia y `PannerNode` HRTF.
   * Clips de voz generados con inteligencia artificial e integrados en la secuencia sonora.
* **Duración:** **60 segundos**, con la línea de tiempo coordinada mediante `AudioContext.currentTime` y el ciclo de renderizado.
* **Audio:** Las envolventes usan rampas de volumen para suavizar entradas, transiciones y cierre.
* **Modo de grabación:** La tecla **`H`** o el botón de la cabecera alterna la visibilidad de la interfaz HUD.

---

## 4. Estructura del Proyecto

```
autopoiesis/
├── index.html                   # Entry point, Canvas y HUD responsivo
├── css/
│   └── styles.css               # Paleta dark bioluminiscente y glassmorphism
├── js/
│   ├── main.js                  # Orquestador del ciclo de vida y bucle de renderizado
│   ├── audio/
│   │   ├── AudioEngine.js       # Master AudioContext, busses, analizadores FFT y fade maestro
│   │   ├── SystemSound.js       # Latido cardíaco y pad Fmaj7add9/Am9
│   │   ├── EnvironmentSound.js  # Texturas, marimba y fuentes espaciales HRTF
│   │   ├── WhisperSound.js      # Voces generadas con IA y espacializadas
│   │   └── voice/               # Clips de voz usados por la experiencia
│   ├── visuals/
│   │   ├── CanvasRenderer.js     # Renderizado 2D y cierre visual
│   │   ├── CoverArt.js           # Ilustración de portada
│   │   ├── PerturbationField.js  # Partículas exteriores y colisiones
│   │   └── SystemMembrane.js     # Membrana, nodos y transformaciones
│   └── timeline/
│       └── TimelineManager.js    # Reloj, actos y subtítulos
└── README.md                    # Documentación oficial y memoria del proyecto
```

---

## 5. Instrucciones de Ejecución Local

Para levantar la obra en un entorno local y reproducirla en el navegador:

1. **Abrir un servidor estático local** (desde la raíz del proyecto):
   ```bash
   # Opción con Python:
   python -m http.server 8000
   
   # O con Node.js / npx:
   npx serve .
   ```
2. **Acceder en el navegador:**
   Ingresar a `http://localhost:8000`.
3. **Experiencia sonora:**
   Se recomienda conectar **audífonos estéreo** para percibir la espacialización binaural HRTF.
4. **Comenzar:**
   Hacer clic en **"Iniciar"**. Presionar **`H`** si se desea alternar la visibilidad de la interfaz durante la captura.

---

## 6. Créditos y Reconocimientos

* **Concepto Científico Original:** Humberto Maturana Romesín & Francisco Varela García (*"De Máquinas y Seres Vivos: Autopoiesis, la organización de lo vivo"*, 1972).
* **Desarrollo Tecnocreativo:** Obra postulante al concurso *Chile Re-Descubre* (2026).
* **Inspiración Institucional:** CRTIC, ACHIPEC y Congreso Futuro.
