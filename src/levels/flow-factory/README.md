# Flow Factory

El nivel procede de la rama `piloto/ai-week-jc`, revisión `a64fb4e`, del repositorio ANDA Odyssey. Se carga al entrar desde la pantalla de Pilot Room AME o desde la agenda del jueves. Comparte los personajes, el joystick y el motor de la planta mediante `js/base.js`.

| Reto | Evaluaciones | Puntos máximos |
|---|---:|---:|
| Manual Overload | 5 | 15 |
| Build the Flow | 4 | 20 |
| Smart Sorting | 6 | 20 |
| Copilot Protocol | 4 | 20 |
| System Overload | 10 | 25 |

La precisión aporta hasta 70 puntos y el tiempo hasta 30. El motor cuenta la primera evaluación de cada acción. El servidor recalcula el total de la primera partida completa a partir de los aciertos y tiempos de los cinco retos. Las repeticiones muestran su propio resumen. El cuestionario del jueves se abre por separado en la misma ficha y su terminación inicia la espera del correo del final.

Los parámetros de cada reto están en `js/config.js`. Ejecuta `npm run test:pilot` desde la raíz del proyecto para probar los límites de puntuación, el cierre del jueves y el registro único.
