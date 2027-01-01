<a href="https://youssef-da.github.io/oculus-mundi/"><img src="docs/img/hero.svg" alt="Oculus Mundi: un globo satelital con banderas e iconos sobre cada suceso, rodeado de un resplandor rojo y barrido por un radar" width="100%"></a>

<p align="center">
  <b>Un globo que enseña qué está pasando, dónde y quién controla cada zona.</b><br>
  Sin registro, sin anuncios y con la fuente siempre a un clic.
</p>

<p align="center">
  <a href="https://youssef-da.github.io/oculus-mundi/"><img src="https://img.shields.io/badge/Abrir_el_radar-ff3b2f?style=for-the-badge&logo=googleearth&logoColor=white" alt="Abrir el radar"></a>
  <a href="#cómo-funciona"><img src="https://img.shields.io/badge/Cómo_funciona-0b0f14?style=for-the-badge&logo=githubactions&logoColor=white" alt="Cómo funciona"></a>
  <a href="#fuentes"><img src="https://img.shields.io/badge/Fuentes-0b0f14?style=for-the-badge&logo=rss&logoColor=white" alt="Fuentes"></a>
  <a href="#ejecutarlo-en-local"><img src="https://img.shields.io/badge/Ejecutar_en_local-0b0f14?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Ejecutar en local"></a>
</p>

<p align="center">
  <a href="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/deploy.yml"><img src="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/deploy.yml/badge.svg" alt="Estado de la última actualización"></a>
  <a href="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/secrets-check.yml"><img src="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/secrets-check.yml/badge.svg" alt="Comprobación de secretos"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-0b0f14?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/MapLibre_GL-0b0f14?style=flat-square&logo=maplibre&logoColor=white" alt="MapLibre GL">
  <img src="https://img.shields.io/badge/Vite-0b0f14?style=flat-square&logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Vitest-0b0f14?style=flat-square&logo=vitest&logoColor=white" alt="Vitest">
  <img src="https://img.shields.io/badge/GitHub_Actions-0b0f14?style=flat-square&logo=githubactions&logoColor=white" alt="GitHub Actions">
  <img src="https://img.shields.io/badge/GitHub_Pages-0b0f14?style=flat-square&logo=github&logoColor=white" alt="GitHub Pages">
</p>

---

La información sobre las guerras es pública, pero está repartida entre mapas, bases de datos y cientos de periódicos. **Oculus Mundi** («el ojo del mundo») la reúne en un solo globo que cualquiera puede abrir. El conocimiento no tiene dueño: por eso cada zona, cada noticia y cada ficha dice de dónde sale.

| 88 | 197 | 182 | 72 h |
|:-:|:-:|:-:|:-:|
| conflictos y focos de crimen organizado, con 610 zonas dibujadas | países con ficha: territorio, regiones y Gobierno | canales de noticias en diez idiomas | de sucesos en el mapa |

<img src="docs/img/radar.webp" alt="El radar en el escritorio: el globo con las alertas y la lista de violencia grave de las últimas 24 horas, cada una con su bandera, su icono y su lugar" width="100%">

## Qué enseña

**Quién controla qué.** Las zonas siguen límites reales (distritos, municipios, muros, líneas de alto el fuego) y las disputadas van rayadas. El frente de Ucrania se recalcula en cada actualización; Palestina se lee zona por zona, con sus nombres palestinos.

<table>
  <tr>
    <td width="50%"><img src="docs/img/ucrania.webp" alt="Ucrania: el territorio ocupado el 1 de septiembre de 2022, con el frente de hoy a trazos blancos, y el panel con la barra de fechas y las ciudades junto al frente"></td>
    <td width="50%"><img src="docs/img/palestina.webp" alt="Palestina: las zonas A, B y C de Cisjordania, la zona de costura y Gaza partida por la Línea Amarilla"></td>
  </tr>
</table>

**Cada país, por dentro.** Al pulsar cualquier país se abre su ficha: qué parte controla su Gobierno, qué regiones están ocupadas, disputadas o quieren independizarse, sus últimas noticias y quién gobierna, con partido y tiempo en el cargo.

<img src="docs/img/pais.webp" alt="Ficha de Sudán: el territorio del Gobierno, el que dominan las Fuerzas de Apoyo Rápido y las regiones reclamadas por otros Estados" width="100%">

**Lo que hay detrás.** El botón «Capas» cambia los sucesos por las fuerzas que los empujan. Son cinco, y casi todo se puede pulsar para ver el dato, su fecha y su fuente.

<img src="docs/img/capa-estrechos.webp" alt="Ficha del estrecho de Ormuz: de 95,6 barcos al día en 2023 a 3,7 en la última semana, con la gráfica desde enero de 2023; en el globo, los cables submarinos y los demás pasos" width="100%">

<table>
  <tr>
    <td width="50%"><img src="docs/img/capa-sanciones.webp" alt="Capa de sanciones: Irán con embargo amplio, Rusia y Bielorrusia con restricciones económicas y los países con embargo de armas"></td>
    <td width="50%"><img src="docs/img/capa-trafico.webp" alt="Capa de tráfico: los países con aviso de EASA rayados, los aviones militares y cuántos aviones vuelan sobre cada zona de tensión"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/img/capa-fronteras.webp" alt="Capa de fronteras disputadas: territorios ocupados, en disputa, independientes de hecho y reclamados"></td>
    <td width="50%"><img src="docs/img/capa-recursos.webp" alt="Capa de recursos con el cobalto elegido: la República Democrática del Congo produce el 74,2 % del mundo"></td>
  </tr>
</table>

| Capa | Qué enseña |
|---|---|
| **Cables submarinos y estrechos** | 133 cables, 10 pasos estratégicos con los barcos y el petróleo que los cruzan, y 9 incidentes con su atribución |
| **Fronteras disputadas** | 70 territorios: quién los controla, quién los reclama y desde cuándo |
| **Sanciones y embargos** | Las de la ONU, la Unión Europea y Estados Unidos, por la medida más dura en vigor |
| **Recursos y dependencias** | 12 materias primas, de petróleo a tierras raras, y cuánto depende cada país de importar energía o de vender lo que extrae |
| **Tráfico aéreo y marítimo** | Cielos que EASA aconseja evitar, aviones militares, vuelos sobre ocho zonas de tensión y los barcos del Báltico en directo |

**Lo mismo en el bolsillo.** Cada conflicto, cada país y cada combinación de capas tiene su propio enlace para compartir, y todo se maneja también con el teclado (`/` busca, `Esc` cierra).

<p align="center">
  <img src="docs/img/movil-1.webp" alt="El globo en el móvil" width="31%">
  <img src="docs/img/movil-2.webp" alt="Ucrania en el móvil, con su leyenda" width="31%">
  <img src="docs/img/movil-3.webp" alt="Ficha de España en el móvil: territorio y regiones" width="31%">
</p>

<details>
<summary><b>Todo lo que se puede hacer</b></summary>
<br>

| | |
|---|---|
| **Ventana de tiempo** | Últimas 24 h, 48 h o 3 días. |
| **Tipos de suceso** | Once categorías que se pueden ocultar: masacre, ataque aéreo o con drones, explosión, combate, ataque, ciberataque, disturbios, detención o represión, protesta, diplomacia y política y justicia |
| **Menú de conflictos** | Ordenados por región, con los sucesos que ha tenido cada uno en la ventana elegida. |
| **Buscador** | Por país, región, conflicto o ciudad con sucesos. |
| **Campana y cinta** | La violencia grave de las últimas 24 horas y los últimos titulares. |
| **El frente de Ucrania, mes a mes** | Una barra de fechas enseña el territorio ocupado desde mayo de 2022 sobre el frente de hoy, con los hitos de la guerra. |
| **Ciudades junto al frente** | A cuántos kilómetros está el territorio ocupado de 53 ciudades ucranianas y cuánto ha cambiado en 30 días; en el mapa, las direcciones de ataque. |
| **Víctimas en Palestina** | El último parte de Gaza y de Cisjordania, con su fecha y su fuente. |
| **Zona por zona** | Porcentaje ocupado de cada óblast de Ucrania y de cada gobernación de Palestina, calculado sobre el mapa; en los focos de crimen, cada barrio con una cifra y sus fuentes. |
| **Noticias en el mapa** | Las de los medios de confianza aparecen en la ciudad o región que nombra su titular. |
| **Nombres palestinos** | Con el actual entre paréntesis: «Al-Majdal (Ashkelon)», «Isdud (Asdod)». |

</details>

## Qué vigila

25 guerras y tensiones y 63 focos de crimen organizado. Fuera de ellos, el radar muestra igualmente los sucesos de cualquier lugar del mundo.

<details>
<summary><b>Mediterráneo y Oriente Medio (7)</b></summary>
<br>

| Intensidad | Conflicto | Qué muestra el mapa |
|---|---|---|
| alta | **Palestina** | El Estado de Palestina: las zonas A, B y C de Cisjordania, el muro de separación y la zona de costura, los campos de refugiados vaciados y la ocupación israelí de Gaza al este de la Línea Amarilla |
| alta | **Líbano** | La «Línea Amarilla» israelí del sur, trazada entre los pueblos ocupados, la cresta de Beaufort y la zona de combate hasta el Zahrani |
| alta | **Guerra de Irán** | Los ataques en Irán, Israel y el Golfo |
| media | **Libia** | El Gobierno de Unidad Nacional, el Ejército de Haftar y la insurgencia del Fezzan |
| alta | **Yemen** | Los hutíes, con toda la costa de Al Hudaydah, y las fuerzas progubernamentales; el cerco de Taiz |
| baja | **Siria** | El Gobierno de Ahmed al-Sharaa, Suwayda y la ocupación israelí del sur, con sus puestos y la franja de incursiones |
| baja | **Irak** | Las bases turcas del norte y la actividad residual del Estado Islámico |

</details>

<details>
<summary><b>Europa (5)</b></summary>
<br>

| Intensidad | Foco | Qué muestra el mapa |
|---|---|---|
| alta | **Ucrania y Rusia** | El territorio ocupado por Rusia, Crimea incluida, la zona gris del frente y lo ocupado o recuperado en los últimos 30 días, recalculado en cada actualización con el último mapa de DeepState |
| media | **Guerra híbrida rusa en Europa** | Sin zonas: solo las noticias y los eventos de drones, sabotajes y cables cortados |
| baja | **Transnistria** | La región separatista, la zona de seguridad del Dniéster y las tropas rusas de Cobasna, Tiraspol y Bender |
| baja | **Abjasia y Osetia del Sur** | La ocupación rusa de Georgia y la «borderización» junto a Osetia del Sur |
| baja | **Norte de Kosovo** | Los municipios de mayoría serbia y los incidentes de Banjska, Zvečan y el canal Ibar-Lepenac |

</details>

<details>
<summary><b>África, Asia y América (13)</b></summary>
<br>

| Intensidad | Conflicto | Qué muestra el mapa |
|---|---|---|
| alta | **Sudán** | El Ejército (SAF), las Fuerzas de Apoyo Rápido (RSF), el SPLM-N y el SLM de Jebel Marra; el frente de Kordofán y del Nilo Azul |
| alta | **Sahel central** | El JNIM, el FLA y el Estado Islámico en Malí (por comunas), Burkina Faso, Níger y el norte de Benín y Togo; los bloqueos alrededor de Bamako |
| alta | **Norte de Nigeria** | ISWAP, Boko Haram, las bandas del noroeste, Lakurawa y el corredor de Borgu |
| alta | **Myanmar** | El Ejército de Arakán, el KIA, la resistencia contra la junta y las zonas en tregua del norte de Shan |
| alta | **Etiopía** | La guerra de Tigray, el Fano en Amhara y el Ejército de Liberación Oromo |
| media | **Este de RD Congo** | El FRN de Kabila y el M23, las ADF en Beni e Ituri y la CODECO |
| media | **Somalia** | El feudo de Al Shabab en el Juba Medio, el campo que disputa y la toma de Baidoa |
| media | **Sudán del Sur** | El SPLA-IO, el Ejército Blanco y el NAS |
| media | **Cabo Delgado** | La insurgencia del Estado Islámico en el norte de Mozambique |
| media | **Camerún** | Las regiones anglófonas (Ambazonia) y Boko Haram e ISWAP en el Extremo Norte |
| media | **Haití** | 18 bandas, cada una con su color: Puerto Príncipe barrio a barrio, la llanura del Cul-de-Sac, el Centro y el Artibonito |
| baja | **República Centroafricana** | La milicia azande AAKG, los grupos armados del noreste y el 3R en el noroeste |
| baja | **Sáhara Occidental** | El territorio controlado por Marruecos y el controlado por el Frente Polisario |

</details>

<details>
<summary><b>Crimen organizado en Europa y el Mediterráneo (47)</b></summary>
<br>

Barrios y municipios donde la prensa y la policía sitúan a cada grupo. Son zonas de influencia, no territorios cerrados: la mayoría de sus vecinos no tiene nada que ver.

| Intensidad | Foco | Qué muestra el mapa |
|---|---|---|
| alta | **Lyon** (crímenes) | Les Minguettes, Vaulx-en-Velin, Décines, Villeurbanne y los barrios del 7.º, el 8.º y el 9.º |
| alta | **Grenoble** (crímenes) | Mistral, La Villeneuve, el Village Olympique y Échirolles |
| alta | **Libia** (crímenes) | La refinería y la ciudad de Zawiya, Sabratha, Zuwara, Tobruk, la bahía de Bomba, Bengasi y Kufra |
| media | **Marsella** (crímenes) | Las cités de los distritos del norte |
| media | **Nîmes, Alès y Aviñón** (crímenes) | Pissevin, Valdegour, Mas de Mingue, Chemin-Bas d'Avignon, Alès y Monclar |
| media | **Barcelona** (crímenes) | El puerto, el aeropuerto, el Poblenou, La Marina, La Mina, Sant Roc y Ciutat Vella |
| media | **Valencia y la Costa Blanca** (crímenes) | El puerto, Natzaret, Velluters, Sagunto, Carlet, Torrevieja y Orihuela Costa |
| media | **Sur de España** (crímenes) | Costa del Sol, Campo de Gibraltar, Guadalquivir, Barbate y la costa de Huelva |
| media | **Nápoles** (crímenes) | Barrios del norte, el este y el centro, y municipios de la provincia |
| media | **Roma** (crímenes) | Tuscolano, Centocelle, Tor Bella Monaca, San Basilio, Ostia y Romanina |
| media | **Bari** (crímenes) | Bari Vecchia, Libertà, San Paolo, Carrassi, Carbonara, Japigia y Bisceglie |
| media | **Foggia y el Gargano** (crímenes) | Foggia, Monte Sant'Angelo, Manfredonia, Vieste, Apricena y Cerignola |
| media | **Palermo** (crímenes) | Zen, Tommaso Natale, Brancaccio, Sperone, Noce y el centro histórico |
| media | **Catania** (crímenes) | San Cristoforo, Librino, Monte Po, San Berillo y otros barrios |
| media | **Bélgica** (crímenes) | Barrios de Bruselas, el puerto y el norte de Amberes |
| media | **Países Bajos** (crímenes) | El puerto y el sur de Róterdam, barrios de Ámsterdam |
| media | **Suecia** (crímenes) | Barrios de Estocolmo, Södertälje, Uppsala, Gotemburgo y Malmö |
| media | **Copenhague** (crímenes) | Nørrebro, Amager, Nordvest, Christiania, Tingbjerg y Østerbro |
| media | **Estambul** (crímenes) | Yenibosna, Esenyurt, Bağcılar, Küçükçekmece y Kâğıthane |
| media | **Rif** (crímenes) | Ketama, Issaguen, Bab Berred, Nador, Tánger Med y el Tarajal de Ceuta |
| media | **París** (crímenes) | Les Beaudottes en Sevran, el Chemin Vert en Bobigny y Charles-Schmidt en Saint-Ouen |
| media | **Toulouse** (crímenes) | La Reynerie y Bellefontaine en el Mirail, Les Izards y Empalot |
| media | **Milán** (crímenes) | Buccinasco, Corsico, Quarto Oggiaro, Rho, Legnano, Lonate Pozzolo y San Siro |
| media | **Belgrado** (crímenes) | Kumodraž, el monte Avala, Senjak y el estadio del Partizan |
| media | **Bekaa** (crímenes) | Baalbek, Boudai, Yammouneh y la zona de Hermel |
| media | **Sur de Siria** (crímenes) | Sweida, Arman, Nasib y Daraa, en la frontera con Jordania |
| baja | **Calabria** (crímenes) | San Luca, Platì, Africo, Siderno, Gioia Tauro, Rosarno, Reggio, Vibo y Crotone |
| baja | **Galicia** (crímenes) | A Guarda, Ribeira, A Pobra do Caramiñal, Muxía, Vilanova de Arousa y el puerto de Vigo |
| baja | **Balcanes** (crímenes) | Kotor, Budva, Cetinje y Podgorica |
| baja | **Albania** (crímenes) | Durrës, Elbasan y Vlorë |
| baja | **Atenas** (crímenes) | Zefyri, Ano Liosia, el puerto del Pireo, Agia Varvara y Patisia |
| baja | **Berlín** (crímenes) | Neukölln y Kreuzberg |
| baja | **Renania** (crímenes) | Colonia, Hürth, Engelskirchen, Duisburgo y Essen |
| baja | **Dublín** (crímenes) | El centro, el oeste y el norte de Dublín, y Drogheda |
| baja | **Londres y Liverpool** (crímenes) | Hackney, Newham, Kirkdale, Kirkby y Litherland |
| baja | **Oslo** (crímenes) | Grønland, Tøyen, Mortensrud, Holmlia, Furuset, Vestli y Økern |
| baja | **Madrid** (crímenes) | Puente de Vallecas, Pueblo Nuevo, Villaverde Alto, Carabanchel, Usera y la Cañada Real |
| baja | **Lisboa** (crímenes) | Cova da Moura, la Damaia, Porto Salvo, la Baixa y el puerto de Sines |
| baja | **Mánchester y Birmingham** (crímenes) | Moss Side, Handsworth, Castle Vale y Falcon Lodge |
| baja | **Viena** (crímenes) | Reumannplatz, Arthaberpark, Anton-Kummerer-Park y la estación de Meidling |
| baja | **Chipre** (crímenes) | Limasol, Lárnaca, Pyla y Ayia Napa |
| baja | **Hamburgo** (crímenes) | El puerto de Waltershof, St. Pauli y Tonndorf |
| baja | **Fráncfort** (crímenes) | El Bahnhofsviertel, Sachsenhausen, el Nordend, la Zeil y Offenbach |
| baja | **Turín** (crímenes) | Barriera di Milano, Volpiano y Brandizzo |
| baja | **Sofía** (crímenes) | Studentski grad, el parque Oeste y Hristo Botev |
| baja | **Sarajevo** (crímenes) | Istočno Novo Sarajevo |
| baja | **Norte de Kosovo** (crímenes) | Mitrovica Norte, Zvečan, Zubin Potok y Leposavić |

</details>

<details>
<summary><b>Crimen organizado en América (16)</b></summary>
<br>

| Intensidad | Foco | Qué muestra el mapa |
|---|---|---|
| alta | **México** (crímenes) | Los territorios de 14 grupos, estado por estado y municipio por municipio, cada uno con su color |
| alta | **Culiacán** (crímenes) | Las sindicaturas de El Salado, Costa Rica, Jesús María y Tepuche, Villa Juárez y la costa de Navolato |
| alta | **Tijuana** (crímenes) | La Zona Norte, la Obrera, Sánchez Taboada, Los Laureles, Los Valles, la Presa Rural y Valle de las Palmas |
| alta | **Río de Janeiro** (crímenes) | Alemão, Penha, la Maré, el Complexo de Israel, Rio das Pedras, Gardênia Azul y Muzema |
| alta | **Guayaquil** (crímenes) | Pascuales, Bastión Popular, Flor de Bastión, Socio Vivienda, el Suburbio, la Isla Trinitaria, el Guasmo y Durán |
| alta | **Colombia** (crímenes) | 8 grupos armados, cada uno con su color, y Buenaventura |
| alta | **Brasil** (crímenes) | 12 facciones por estados y municipios |
| alta | **Ecuador** (crímenes) | 4 grupos, cantón por cantón |
| media | **Venezuela** (crímenes) | Apure, Táchira, Zulia, el Yapacana y las minas de Bolívar |
| media | **Perú** (crímenes) | El VRAEM, la minería ilegal de Pataz y La Pampa, Trujillo y Lima |
| media | **Paraguay** (crímenes) | Pedro Juan Caballero y Canindeyú |
| media | **Ciudad Juárez** (crímenes) | El centro, Riberas del Bravo, Urbivilla del Cedro y Bosques de Senecú |
| media | **São Paulo** (crímenes) | La Cracolândia, la Favela do Moinho y el puerto de Santos |
| baja | **Rosario** (crímenes) | Los barrios en disputa entre dos grupos |
| baja | **Chile** (crímenes) | Santiago, Arica y la Macrozona Sur |
| baja | **Montevideo** (crímenes) | Cerro Norte, Casabó, Marconi, Casavalle y Villa Española |

</details>

## Cómo funciona

No hay servidor ni base de datos ni claves. Un proceso de GitHub Actions junta las fuentes, las filtra y publica ficheros estáticos; el navegador hace el resto.

```mermaid
flowchart LR
    subgraph auto["Automático, en cada actualización"]
        G["GDELT<br/>sucesos de la prensa mundial"]
        R["182 canales RSS<br/>de medios elegidos"]
        D["DeepState<br/>frente de Ucrania"]
        C["Sanciones, estrechos,<br/>avisos aéreos y aviones"]
    end
    subgraph mano["Revisado a mano, con fecha y fuentes"]
        Z["Zonas de control"]
        P["Fichas de 197 países"]
        M["Lista de medios"]
        K["Cables, disputas<br/>y recursos"]
    end
    W["Lo ya publicado<br/>72 h de sucesos, 7 días de noticias"]
    F{"Filtrar, clasificar,<br/>situar y agrupar"}
    T["Pruebas y validación<br/>de los datos editoriales"]
    S(["GitHub Pages"])
    G --> F
    R --> F
    M --> F
    W --> F
    F --> S
    D --> T
    Z --> T
    P --> T
    K --> T
    C --> S
    T --> S
    S -.-> W
    B["Barcos del Báltico<br/>en directo"] -.-> N(["Navegador"])
    S --> N
```

**¿Cada cuánto se actualiza?** Está programado dos veces por hora, pero GitHub retrasa y se salta ejecuciones: del 17 al 22 de diciembre de 2026 pasaron entre 3 y 10 horas entre una y otra, con una mediana de 5,6. La cabecera de la web dice siempre de cuándo son los datos.

<details>
<summary><b>Qué pasa con cada suceso antes de llegar al mapa</b></summary>
<br>

1. **Se descargan** los ficheros de [GDELT](https://www.gdeltproject.org/) posteriores a la última actualización, aunque se haya saltado alguna.
2. **Se filtran.** Fuera deportes, medios bloqueados y artículos viejos. El titular tiene que confirmar la categoría que propone GDELT: si confirma otra, se reclasifica; si no confirma ninguna, se descarta. Fuera de las guerras, un hecho violento solo cuenta con contexto político, armado o de crimen organizado, para no colar sucesos locales.
3. **Se agrupan** los del mismo lugar y día.
4. **Se leen las noticias** de los canales RSS y se reparten por conflicto y país: el lugar tiene que salir en el titular, o venir de un medio local de ese país. Se guardan 7 días.
5. **Se publica.** Antes han tenido que pasar las pruebas del código y de los datos editoriales; si algo falla, queda en pie la versión anterior.

</details>

<details>
<summary><b>Qué pasa cuando algo falla</b></summary>
<br>

| Falla | Qué hace |
|---|---|
| GDELT no responde | Se conservan los sucesos anteriores y la cabecera lo avisa |
| Un medio no responde | Se sigue con los demás |
| No se pueden leer los datos ya publicados | Se reintenta; si persiste, se aborta sin publicar, para no perder lo acumulado |
| La fuente de víctimas no responde | Se mantiene el último balance publicado, que lleva su fecha |
| DeepState no responde | Se publica el último frente guardado en el repositorio |
| No responden las sanciones, los estrechos o los avisos aéreos | Se mantiene lo último publicado, que lleva su fecha; los avisos caducados se quitan |
| No responden los aviones | No se enseña ninguno: una posición vieja engaña |
| No responden los barcos del Báltico | La capa lo dice y el resto sigue |
| El visitante no tiene red o WebGL | La web lo dice; sin WebGL, las alertas y las fichas siguen funcionando |

</details>

## Qué es automático, qué es manual y qué puede fallar

| | Cómo se hace | Con qué ojos leerlo |
|---|---|---|
| **Sucesos** | Automático. GDELT extrae hechos y lugares de la prensa. | Nadie los verifica uno a uno. Hay errores de lugar y de clasificación, y el titular sale de la dirección de la noticia, en su idioma. |
| **Noticias** | Automático, solo de una [lista de medios](public/data/medios.json) elegida a mano. | Una noticia que solo nombra el país se sitúa en su capital. |
| **Zonas de control** | A mano, con límites reales. Solo el frente de Ucrania es automático. | Los límites son reales; **el reparto entre bandos es una valoración** a partir de las fuentes citadas, y envejece: mire la fecha. |
| **Frente de Ucrania** | Automático, del mapa de [DeepState](https://deepstatemap.live/). El porcentaje se calcula sobre la superficie oficial del país (603.628 km²). | Una sola fuente, ucraniana. La zona gris es control sin confirmar, y las distancias se miden en línea recta desde el centro de cada ciudad. |
| **Cables y pasos** | Trazados de OpenStreetMap; 16 cables estratégicos van a trazos, como esquema. Barcos al día, automático; petróleo e incidentes, a mano. | Faltan cables, sobre todo en el Pacífico y en Asia. Los barcos que apagan su señal no se cuentan, y la serie llega con unos días de retraso. |
| **Fronteras disputadas** | De las fichas de país, más seis disputas marítimas escritas a mano. | Qué se llama ocupado, disputado o independiente de hecho es una decisión editorial. |
| **Sanciones** | Automático, de las listas oficiales, clasificadas en cuatro niveles. | Los niveles simplifican, y los embargos de un solo país no salen. No es asesoramiento legal. |
| **Recursos** | De datos anuales, que se rehacen a mano. | Producir no es refinar: el dato es de la mina o del pozo. Los minerales son estimaciones, y las rentas, de 2021. |
| **Aviones y barcos** | Los aviones son una foto de cada actualización; los barcos del Báltico, en directo. | Solo se ve a quien emite su posición donde hay un receptor. Un cielo con cero aviones puede estar cerrado o no tener quien lo escuche. |
| **Gobiernos** | A mano. Cada lunes se comparan con Wikidata y se avisa de las diferencias. | El aviso no corrige nada: lo revisa una persona. |

**Los sesgos, a la vista.** La lista de medios es una decisión editorial: en Palestina se usan medios palestinos, árabes y de derechos humanos, y no los del Estado israelí ni los afines a la ocupación. Casi la mitad de los canales (85 de 179) son en inglés, así que lo que no interesa a esa prensa se ve menos. Más puntos en un país puede significar más violencia o solo más periodistas. Un lugar sin sucesos no es un lugar en paz.

No use este mapa para decisiones de seguridad.

## Fuentes

| Dato | Fuente |
|---|---|
| Sucesos | [GDELT 2.0 Events](https://www.gdeltproject.org/) |
| Noticias | Los medios de [`medios.json`](public/data/medios.json), enlazados en cada titular |
| Zonas de control | Las citadas en cada conflicto, sobre [geoBoundaries](https://www.geoboundaries.org/) (CC BY 4.0), [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL), [Natural Earth](https://www.naturalearthdata.com/), las zonas de Oslo del [Ministerio de Planificación palestino](https://data.humdata.org/dataset/d3a843df-a640-4e9d-b867-8ca974c2aa74) y [DeepState](https://deepstatemap.live/) |
| Lugares de las noticias | [GeoNames](https://www.geonames.org/) (CC BY 4.0), filtrado con los diccionarios de [LibreOffice](https://github.com/LibreOffice/dictionaries) |
| Víctimas en Palestina | Ministerio de Sanidad de Gaza y OCHA, reunidos por [Tech for Palestine](https://data.techforpalestine.org/) |
| Nombres palestinos | [Palestine Remembered](https://www.palestineremembered.com/), [Zochrot](https://www.zochrot.org/) y la lista de pueblos despoblados en 1948 |
| Cables submarinos | [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL); los esquemáticos citan su fuente en la ficha |
| Barcos en los estrechos | [PortWatch](https://portwatch.imf.org/) del FMI, en la serie de [Global Oil Shock](https://globaloilshock.com/en/data/strait-of-hormuz-ship-transits/) (CC BY 4.0) |
| Petróleo en los estrechos | [EIA](https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints), por la tabla de [Energy Factbook](https://energyfactbook.com/oil-chokepoints/) |
| Sanciones | [EU Sanctions Map](https://www.sanctionsmap.eu/) (UE y ONU) y [OFAC](https://ofac.treasury.gov/sanctions-programs-and-country-information) (Estados Unidos) |
| Recursos y dependencias | [USGS](https://pubs.usgs.gov/publication/mcs2026), [Our World in Data](https://ourworldindata.org/energy) (CC BY 4.0) y [Banco Mundial](https://data.worldbank.org/) (CC BY 4.0) |
| Espacio aéreo y aviones | Boletines de [EASA](https://www.easa.europa.eu/en/domains/air-operations/czibs) y [adsb.lol](https://www.adsb.lol/) (ODbL) |
| Barcos del Báltico | [Fintraffic / digitraffic.fi](https://www.digitraffic.fi/en/marine-traffic/) (CC BY 4.0) |
| Imagen satelital | [Sentinel-2 cloudless](https://s2maps.eu) de EOX (datos de Copernicus Sentinel 2023) |
| Mapa base y banderas | [OpenFreeMap](https://openfreemap.org/) con datos de © [OpenStreetMap](https://www.openstreetmap.org/copyright); [flag-icons](https://github.com/lipis/flag-icons) |

## Ejecutarlo en local

Hace falta Node 22 o posterior.

```sh
git clone https://github.com/Youssef-Da/oculus-mundi.git
cd oculus-mundi
npm ci
npm run update-data   # sucesos y noticias, en public/data/live
npm run dev           # http://localhost:5173/oculus-mundi/
```

`npm test` comprueba el código y valida todos los datos editoriales.

TypeScript y [Vite](https://vite.dev/) sin frameworks, el globo con [MapLibre GL](https://maplibre.org/), las zonas con Python y las pruebas con [Vitest](https://vitest.dev/).

<details>
<summary><b>Estructura del repositorio</b></summary>
<br>

```
src/                       la web: mapa, marcadores, paneles, filtros y estilos
scripts/                   sucesos, noticias, capas automáticas, comprobación de gobiernos y reparto de datos
herramientas/zonas/        genera las zonas de control con geometría real
herramientas/paises/       textos de las fichas de país: regiones y gobiernos
herramientas/capas/        cables, fronteras disputadas y recursos
herramientas/noticias/     lugares y términos de búsqueda en diez idiomas
public/data/
  conflicts.json           conflictos: resumen, bandos y fuentes
  zones/  detalle/         zonas de cada conflicto y su «zona por zona»
  frente/                  el frente de Ucrania: ciudades, ataques e historia
  paises.json  paises/     fichas de país y sus regiones
  capas/                   datos fijos de las capas geopolíticas
  medios.json              medios de confianza y bloqueados
tests/                     pruebas y validación de los datos
.github/workflows/         publicación, comprobación de gobiernos y de secretos
```

</details>

<details>
<summary><b>Añadir o actualizar un conflicto</b></summary>
<br>

1. Edite su registro en `public/data/conflicts.json`: resumen, región (`mediterraneo`, `europa`, `africa`, `asia` o `america`), tipo (`guerra` o `crimen`), facciones con su color, `zonas_actualizadas` y `fuentes_zonas`.
2. Genere `public/data/zones/<id>.geojson` con las herramientas de [`herramientas/zonas`](herramientas/zonas/README.md), que construyen cada zona con límites reales en vez de dibujarla a mano. Cada polígono lleva `faccion` y, si procede, `"estado": "disputada"`.
3. Ejecute `npm test` para validarlo.

</details>

<details>
<summary><b>Actualizar las capas geopolíticas</b></summary>
<br>

Las sanciones, los tránsitos, los avisos y los aviones se actualizan solos. Los cables, las disputas, los recursos, el petróleo de los estrechos y los incidentes se rehacen como explica [`herramientas/capas`](herramientas/capas/README.md).

</details>

<details>
<summary><b>Cambiar los medios de confianza</b></summary>
<br>

`public/data/medios.json` tiene los `canales` de noticias (dirección RSS, idioma y, en los medios locales, un `contexto` con el país que no nombran en sus titulares) y tres listas de dominios: `confianza` (general), `por_conflicto` (listas propias, que sustituyen a la general) y `bloqueados` (ni noticias ni eventos). Una noticia solo se publica si su dominio está en la lista que toca. Un dominio incluye sus subdominios. Las pruebas comprueban que ningún medio esté a la vez permitido y bloqueado.

</details>

<details>
<summary><b>Publicar una copia propia</b></summary>
<br>

En un repositorio nuevo, GitHub Pages debe usar GitHub Actions como origen **antes** del primer despliegue (Settings → Pages → Source: GitHub Actions), o bien:

```sh
gh api -X POST repos/<usuario>/<repo>/pages -f build_type=workflow
```

Cambie también `PAGES_URL` en `.github/workflows/deploy.yml`.

</details>

¿Ha visto un error en una zona, una ficha o un nombre? [Abra una incidencia](https://github.com/Youssef-Da/oculus-mundi/issues) con la fuente que lo corrige.

---

<p align="center"><sub>Hecho por <a href="https://github.com/Youssef-Da">Youssef-Da</a> con datos abiertos y el trabajo de los periodistas enlazados en cada noticia.</sub></p>
