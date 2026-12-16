# Oculus Mundi 2: mapa estilo radar

Fecha: 16 dic 2026. Aprobado por el usuario en el chat.

## Intención

El usuario quiere que Oculus Mundi se parezca casi por completo a Conflict Radar 360: un globo satelital lleno de alertas con bandera e icono, ondas rojas, cinta en directo, campana de alertas, filtros y modos de vista. Que se vea "todo lo que pasa", también en Europa (bandas, mafias, redadas). Prioridad a Europa y el Mediterráneo: Palestina, Siria, Libia, Irak, Líbano, Yemen. Noticias solo de medios de confianza: en Palestina, fuera la propaganda sionista. Nombres palestinos de ciudades y pueblos con el actual entre paréntesis.

## Objetivos

- Globo satelital con estrellas y resplandor rojo; al acercarse, mapa detallado con fronteras y nombres.
- Eventos de todo el mundo (no solo dentro de un conflicto), con bandera del país e icono de categoría, ondas rojas en los recientes y agrupación al alejarse.
- Categorías: combate, ataque aéreo o con drones, explosión, ataque (asalto, secuestro, asesinato), masacre, detención o represión, protesta, disturbios.
- Cinta "EN DIRECTO" abajo con los últimos eventos: hora, país, titular.
- Campana con el número de alertas de las últimas 24 h y lista de las más graves; cada una vuela a su lugar.
- Barra superior: logo, botones rápidos de conflictos (Europa y Mediterráneo primero) con desplegable del resto, selector 24 h / 48 h / 3 días.
- Panel de filtros por categoría. Buscador de conflictos y lugares.
- Modos de vista: Normal, Visión nocturna, Térmica.
- Panel de conflicto (quién controla qué, fuentes, noticias), como ahora.
- Nuevos conflictos: Libia, Irak, Líbano; Palestina pasa a cubrir Gaza y Cisjordania. Focos de crimen organizado en Europa: Suecia, Países Bajos y Bélgica, Marsella, Nápoles, Balcanes (y los que confirme la investigación).
- Nombres palestinos en las etiquetas del mapa: "Al-Majdal (Ashkelon)".
- Noticias: solo de una lista de medios de confianza; para Palestina, medios palestinos, árabes e internacionales sin medios del Estado israelí ni afines a la ocupación. Los eventos cuya fuente sea uno de esos medios bloqueados se descartan.
- Rotación: cada hora se piden las noticias de Palestina y de unos pocos conflictos más por turnos, para no chocar con el límite de GDELT.

## No objetivos

- Copiar el nombre, logo o iconos de Conflict Radar: los iconos son propios.
- "Antes y Después" (requiere imágenes satelitales de pago), planes de pago, anuncios.
- Textos de eventos escritos a mano: el titular sale de la URL de la noticia.
- Coloreado de países por actividad (las ondas y zonas ya cumplen esa función).

## Anti-objetivos

- Ninguna clave ni secreto. Todo con servicios abiertos.
- La web no puede pesar tanto que tarde en abrir en móvil: los eventos se agrupan.

## Restricciones

- Sitio estático en GitHub Pages, actualizado cada hora con Actions (sin servidor).
- Mapa satelital: Sentinel-2 cloudless de EOX (sin clave, atribución obligatoria, uso no comercial). Etiquetas y fronteras: OpenFreeMap.
- GDELT: el límite de la API de noticias es de una petición cada 5 s y da muchos 429 desde GitHub.

## Enfoques considerados

1. **Rehacer la interfaz sobre el mismo motor (elegido).** MapLibre ya tiene globo, capas raster y símbolos; se cambian base, marcadores e interfaz, y se amplía el script de datos. Coste moderado, reutiliza pruebas.
2. Cesium o globo 3D propio con imágenes: más parecido "de videojuego", pero mucho más pesado y sin las zonas vectoriales que ya funcionan.
3. Marcadores HTML (DOM) en vez de capas: más fácil de dibujar banderas, pero miles de nodos hacen el mapa lento.

## Decisiones de cómo (del asistente, corregibles)

- Ventana de eventos de 72 h. Se descartan duplicados por URL y se agrupan por lugar (coordenadas a 2 decimales) y categoría: un punto por grupo con su recuento, el último titular y la fecha más reciente.
- Bandera desde el código FIPS de GDELT (columna 53) convertido a ISO; banderas del paquete `flag-icons`, servidas por la propia web. Gaza, Cisjordania e Israel se muestran con la bandera de Palestina, coherente con los nombres palestinos.
- Etiqueta del país "Israel" en el mapa: "Palestina (Israel)".
- Marcadores: imágenes generadas en el navegador (bandera encima, icono debajo) bajo demanda con `styleimagemissing`, en una capa de símbolos con agrupación.
- Lista lateral de conflictos sustituida por los botones rápidos y el desplegable.
- Medios de confianza y bloqueados en `public/data/medios.json`, validados por las pruebas.

## Lo que queda al constructor

Forma exacta de los iconos, colores del resplandor, textos de la interfaz, cuántos conflictos rotan por hora.
