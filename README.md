<p align="center">
  <img src="docs/img/banner.png" alt="Oculus Mundi: el radar de las guerras y los crímenes del planeta, en directo" width="100%">
</p>

<h3 align="center">Radar mundial de guerras y crímenes, actualizado cada hora.</h3>

<p align="center">
  <a href="https://youssef-da.github.io/oculus-mundi/"><img src="https://img.shields.io/badge/Abrir_el_radar-ff3b2f?style=for-the-badge&logo=googleearth&logoColor=white" alt="Abrir el radar"></a>
  <a href="#cómo-se-mantiene-al-día"><img src="https://img.shields.io/badge/Cómo_funciona-0b0f14?style=for-the-badge&logo=githubactions&logoColor=white" alt="Cómo funciona"></a>
  <a href="#ejecutar-en-local"><img src="https://img.shields.io/badge/Ejecutar_en_local-0b0f14?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Ejecutar en local"></a>
</p>

<p align="center">
  <a href="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/deploy.yml"><img src="https://github.com/Youssef-Da/oculus-mundi/actions/workflows/deploy.yml/badge.svg" alt="Estado de la actualización horaria"></a>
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

<p align="center">
  <img src="docs/img/globo.gif" alt="El globo satelital gira con las alertas de todo el mundo, cada una con su bandera y su icono, rodeado de un resplandor rojo" width="100%">
</p>

---

**Oculus Mundi** ("el ojo del mundo") es un radar de lo que está pasando ahora mismo en el planeta: guerras, ataques, bombardeos, masacres, detenciones, protestas y los crímenes que golpean a varias ciudades de Europa. Sobre un globo satelital, cada alerta aparece con la **bandera del país** y un **icono de lo que ha pasado**, y las más recientes laten en rojo. Al pulsar un conflicto, el mapa vuela hasta allí y muestra quién controla cada zona, dibujada con **límites reales**, y las últimas noticias de **medios de confianza**.

<table>
  <tr>
    <td width="33%" valign="top">
      <h4>🚨 Alertas en directo</h4>
      Miles de eventos de las últimas 72 horas, con bandera e icono. La campana reúne la violencia grave de las últimas 24 horas y la cinta de abajo pasa los últimos titulares.
    </td>
    <td width="33%" valign="top">
      <h4>🗺️ Quién controla qué</h4>
      Las zonas de cada facción con límites reales: las zonas A, B y C de Palestina, el muro del Sáhara, el frente de Ucrania, distritos y barrios. Las disputadas, rayadas; siempre con fecha y fuentes.
    </td>
    <td width="33%" valign="top">
      <h4>📰 Noticias de confianza</h4>
      Solo de una lista de medios fiables. En Palestina, medios palestinos, árabes y de derechos humanos, sin la propaganda de los medios afines a la ocupación.
    </td>
  </tr>
</table>

<table>
  <tr>
    <td width="68%"><img src="docs/img/palestina.png" alt="Estado de Palestina: Cisjordania partida en las zonas A, B y C y Gaza con la Línea Amarilla de la ocupación israelí"></td>
    <td width="32%"><img src="docs/img/ucrania.png" alt="Ucrania en el móvil: el territorio ocupado por Rusia y la sección zona por zona con el porcentaje ocupado de cada óblast"></td>
  </tr>
  <tr>
    <td align="center"><sub>Estado de Palestina: zonas A, B y C de Cisjordania y la Línea Amarilla de Gaza</sub></td>
    <td align="center"><sub>Ucrania zona por zona</sub></td>
  </tr>
  <tr>
    <td width="68%"><img src="docs/img/alertas.png" alt="Campana de alertas abierta y ficha de un evento"></td>
    <td width="32%"><img src="docs/img/movil.png" alt="El radar en el móvil"></td>
  </tr>
  <tr>
    <td align="center"><sub>Campana de alertas y ficha de un evento</sub></td>
    <td align="center"><sub>En el móvil</sub></td>
  </tr>
  <tr>
    <td width="68%"><img src="docs/img/paises.png" alt="Ficha de España: Cataluña, País Vasco y Galicia como movimientos independentistas y Olivenza, Ceuta, Melilla y Gibraltar como territorios reclamados"></td>
    <td width="32%"><img src="docs/img/gobierno.png" alt="Gobierno de España en el móvil: el rey y el presidente del Gobierno con foto, partido y tiempo en el cargo"></td>
  </tr>
  <tr>
    <td align="center"><sub>Ficha de país: quién controla qué</sub></td>
    <td align="center"><sub>«Ver gobierno»</sub></td>
  </tr>
</table>

## Qué se puede hacer

| | |
|---|---|
| **Botones de conflictos** | Palestina, Líbano, Libia, Yemen, Irak… arriba, con el resto en el desplegable, ordenados por región: el Mediterráneo y Europa primero. |
| **Ventana de tiempo** | Últimas 24 h, 48 h o 3 días. |
| **Noticias en el mapa** | Además de los eventos de GDELT, cada noticia de los medios de confianza que trata de algo del radar (protestas y huelgas, disturbios, ciberataques, política y justicia, violencia) aparece en la ciudad o región que nombra su titular, o en la capital si solo nombra el país: las jornadas de protesta en Francia, un ciberataque a Renfe o el regreso de Puigdemont a Girona. |
| **Tipos de evento** | Masacre, ataque aéreo o con drones, explosión, combate, ataque, ciberataque, disturbios, detención o represión, protesta, diplomacia (embajadas, treguas, negociaciones, sanciones, cumbres, intercambios de prisioneros) y política y justicia (gobiernos, elecciones, tribunales, corrupción). Cada uno se puede ocultar. |
| **Buscador** | Por país, región, conflicto o ciudad con eventos. |
| **Zona por zona** | En Ucrania y Palestina, cada óblast y cada gobernación con el porcentaje ocupado, calculado sobre el mapa, y lo ocurrido en 2026. En los focos de crimen organizado, cada barrio con el grupo que lo controla o se lo disputa, una cifra reciente y sus fuentes. En Ucrania, además, lo que ha ganado cada bando en los últimos 30 días y los últimos partes del frente, que llevan al lugar del mapa. |
| **Fichas de país** | Pulse el nombre de cualquier país del mundo (197 fichas: Europa con Rusia, el Mediterráneo, Oriente Medio, el Cáucaso, Asia central, toda África, toda Asia, Oceanía y toda América): el territorio que controla su Gobierno, las zonas ocupadas, disputadas o controladas en disputa (Cachemira, Aksai Chin, el Esequibo, las Malvinas…), en manos de grupos armados o dominadas por el crimen organizado, las independientes de facto (Transnistria, Chipre del Norte, Abjasia, Somalilandia, la Ucrania ocupada…), los territorios y autonomías (el Tíbet, Xinjiang, Hong Kong, Puerto Rico, la Nación Navajo, Nunavut, las zonas zapatistas…) y los movimientos independentistas (Cataluña, Escocia, Córcega, Flandes, Groenlandia, Quebec, Cabilia, Biafra, Casamance, Ambazonia, Baluchistán, Papúa Occidental, Bugainvilla…). |
| **Noticias de cada país** | En la ficha de cualquier país, sus últimas noticias de medios de confianza: el país nombrado en el titular, en diez idiomas, o la prensa de política nacional (en España, Europa Press, El País, eldiario.es, La Vanguardia…). |
| **Gobiernos** | Desde la ficha de país, «Ver gobierno»: jefes de Estado y de Gobierno y ministros importantes, con foto, partido, ideología y tiempo en el cargo. |
| **Ficha de evento** | Qué pasó, dónde, cuándo, cuántos eventos hubo en ese punto y enlace a la noticia. |
| **Nombres palestinos** | Las ciudades y pueblos de la Palestina histórica aparecen con su nombre palestino y el actual entre paréntesis: «Al-Majdal (Ashkelon)», «Isdud (Asdod)», «Bir al-Sab' (Beerseba)». |

## Zonas que vigila

🔴 intensidad alta &nbsp;&nbsp; 🟠 media &nbsp;&nbsp; 🟡 baja

**Mediterráneo y Oriente Medio**

| | Conflicto | Qué muestra el mapa |
|:-:|---|---|
| 🔴 | **Palestina** | El Estado de Palestina: las zonas A, B y C de Cisjordania, el muro de separación y la zona de costura, los campos de refugiados vaciados y la ocupación israelí de Gaza al este de la Línea Amarilla |
| 🔴 | **Líbano** | La «Línea Amarilla» israelí del sur, trazada entre los pueblos ocupados, la cresta de Beaufort y la zona de combate hasta el Zahrani |
| 🔴 | **Guerra de Irán** | Los ataques en Irán, Israel y el Golfo |
| 🟠 | **Libia** | El Gobierno de Unidad Nacional, el Ejército de Haftar y la insurgencia del Fezzan |
| 🔴 | **Yemen** | Los hutíes, con toda la costa de Al Hudaydah, y las fuerzas progubernamentales; el cerco de Taiz |
| 🟡 | **Siria** | El Gobierno de Ahmed al-Sharaa, las zonas kurdas en integración, Suwayda y la ocupación israelí del sur, con sus puestos y la franja de incursiones |
| 🟡 | **Irak** | Las bases turcas del norte y la actividad residual del Estado Islámico |

**Europa**

| | Foco | Qué muestra el mapa |
|:-:|---|---|
| 🔴 | **Ucrania y Rusia** | El territorio ocupado por Rusia, Crimea incluida, la zona gris del frente y lo ocupado o recuperado en los últimos 30 días, recalculado en cada actualización con el último mapa de DeepState |
| 🟠 | **Guerra híbrida rusa en Europa** | Sin zonas: solo las noticias y los eventos de drones, sabotajes y cables cortados |
| 🟡 | **Transnistria** | La región separatista, la zona de seguridad del Dniéster y las tropas rusas de Cobasna, Tiraspol y Bender |
| 🟡 | **Abjasia y Osetia del Sur** | La ocupación rusa de Georgia y la «borderización» junto a Osetia del Sur |
| 🟡 | **Norte de Kosovo** | Los municipios de mayoría serbia y los incidentes de Banjska, Zvečan y el canal Ibar-Lepenac |

**Crimen organizado en Europa y el Mediterráneo**

Cada foco marca los barrios o municipios donde la prensa y la policía sitúan a cada grupo, con su cifra más reciente y sus fuentes. Son zonas de influencia, no territorios cerrados: la mayoría de sus vecinos no tiene nada que ver.

| | Foco | Qué muestra el mapa |
|:-:|---|---|
| 🔴 | **Lyon** (crímenes) | Les Minguettes, Vaulx-en-Velin, Décines, Villeurbanne y los barrios del 7.º, el 8.º y el 9.º |
| 🔴 | **Grenoble** (crímenes) | Mistral, La Villeneuve, el Village Olympique y Échirolles |
| 🔴 | **Libia** (crímenes) | La refinería y la ciudad de Zawiya, Sabratha, Zuwara, Tobruk, la bahía de Bomba, Bengasi y Kufra |
| 🟠 | **Marsella** (crímenes) | Las cités de los distritos del norte |
| 🟠 | **Nîmes, Alès y Aviñón** (crímenes) | Pissevin, Valdegour, Mas de Mingue, Chemin-Bas d'Avignon, Alès y Monclar |
| 🟠 | **Barcelona** (crímenes) | El puerto, el aeropuerto, el Poblenou, La Marina, La Mina, Sant Roc y Ciutat Vella |
| 🟠 | **Valencia y la Costa Blanca** (crímenes) | El puerto, Natzaret, Velluters, Sagunto, Carlet, Torrevieja y Orihuela Costa |
| 🟠 | **Sur de España** (crímenes) | Costa del Sol, Campo de Gibraltar, Guadalquivir, Barbate y la costa de Huelva |
| 🟠 | **Nápoles** (crímenes) | Barrios del norte, el este y el centro, y municipios de la provincia |
| 🟠 | **Roma** (crímenes) | Tuscolano, Centocelle, Tor Bella Monaca, San Basilio, Ostia y Romanina |
| 🟠 | **Bari** (crímenes) | Bari Vecchia, Libertà, San Paolo, Carrassi, Carbonara, Japigia y Bisceglie |
| 🟠 | **Foggia y el Gargano** (crímenes) | Foggia, Monte Sant'Angelo, Manfredonia, Vieste, Apricena y Cerignola |
| 🟠 | **Palermo** (crímenes) | Zen, Tommaso Natale, Brancaccio, Sperone, Noce y el centro histórico |
| 🟠 | **Catania** (crímenes) | San Cristoforo, Librino, Monte Po, San Berillo y otros barrios |
| 🟠 | **Bélgica** (crímenes) | Barrios de Bruselas, el puerto y el norte de Amberes |
| 🟠 | **Países Bajos** (crímenes) | El puerto y el sur de Róterdam, barrios de Ámsterdam |
| 🟠 | **Suecia** (crímenes) | Barrios de Estocolmo, Södertälje, Uppsala, Gotemburgo y Malmö |
| 🟠 | **Copenhague** (crímenes) | Nørrebro, Amager, Nordvest, Christiania, Tingbjerg y Østerbro |
| 🟠 | **Estambul** (crímenes) | Yenibosna, Esenyurt, Bağcılar, Küçükçekmece y Kâğıthane |
| 🟠 | **Rif** (crímenes) | Ketama, Issaguen, Bab Berred, Nador, Tánger Med y el Tarajal de Ceuta |
| 🟠 | **París** (crímenes) | Les Beaudottes en Sevran, el Chemin Vert en Bobigny y Charles-Schmidt en Saint-Ouen |
| 🟠 | **Toulouse** (crímenes) | La Reynerie y Bellefontaine en el Mirail, Les Izards y Empalot |
| 🟠 | **Milán** (crímenes) | Buccinasco, Corsico, Quarto Oggiaro, Rho, Legnano, Lonate Pozzolo y San Siro |
| 🟠 | **Belgrado** (crímenes) | Kumodraž, el monte Avala, Senjak y el estadio del Partizan |
| 🟠 | **Bekaa** (crímenes) | Baalbek, Boudai, Yammouneh y la zona de Hermel |
| 🟠 | **Sur de Siria** (crímenes) | Sweida, Arman, Nasib y Daraa, en la frontera con Jordania |
| 🟡 | **Calabria** (crímenes) | San Luca, Platì, Africo, Siderno, Gioia Tauro, Rosarno, Reggio, Vibo y Crotone |
| 🟡 | **Galicia** (crímenes) | A Guarda, Ribeira, A Pobra do Caramiñal, Muxía, Vilanova de Arousa y el puerto de Vigo |
| 🟡 | **Balcanes** (crímenes) | Kotor, Budva, Cetinje y Podgorica |
| 🟡 | **Albania** (crímenes) | Durrës, Elbasan y Vlorë |
| 🟡 | **Atenas** (crímenes) | Zefyri, Ano Liosia, el puerto del Pireo, Agia Varvara y Patisia |
| 🟡 | **Berlín** (crímenes) | Neukölln y Kreuzberg |
| 🟡 | **Renania** (crímenes) | Colonia, Hürth, Engelskirchen, Duisburgo y Essen |
| 🟡 | **Dublín** (crímenes) | El centro, el oeste y el norte de Dublín, y Drogheda |
| 🟡 | **Londres y Liverpool** (crímenes) | Hackney, Newham, Kirkdale, Kirkby y Litherland |
| 🟡 | **Oslo** (crímenes) | Grønland, Tøyen, Mortensrud, Holmlia, Furuset, Vestli y Økern |
| 🟡 | **Madrid** (crímenes) | Puente de Vallecas, Pueblo Nuevo, Villaverde Alto, Carabanchel, Usera y la Cañada Real |
| 🟡 | **Lisboa** (crímenes) | Cova da Moura, la Damaia, Porto Salvo, la Baixa y el puerto de Sines |
| 🟡 | **Mánchester y Birmingham** (crímenes) | Moss Side, Handsworth, Castle Vale y Falcon Lodge |
| 🟡 | **Viena** (crímenes) | Reumannplatz, Arthaberpark, Anton-Kummerer-Park y la estación de Meidling |
| 🟡 | **Chipre** (crímenes) | Limasol, Lárnaca, Pyla y Ayia Napa |
| 🟡 | **Hamburgo** (crímenes) | El puerto de Waltershof, St. Pauli y Tonndorf |
| 🟡 | **Fráncfort** (crímenes) | El Bahnhofsviertel, Sachsenhausen, el Nordend, la Zeil y Offenbach |
| 🟡 | **Turín** (crímenes) | Barriera di Milano, Volpiano y Brandizzo |
| 🟡 | **Sofía** (crímenes) | Studentski grad, el parque Oeste y Hristo Botev |
| 🟡 | **Sarajevo** (crímenes) | Istočno Novo Sarajevo |
| 🟡 | **Norte de Kosovo** (crímenes) | Mitrovica Norte, Zvečan, Zubin Potok y Leposavić |

**Crimen organizado en América**

| | Foco | Qué muestra el mapa |
|:-:|---|---|
| 🔴 | **México** (crímenes) | Los territorios de 14 cárteles, estado por estado y municipio por municipio, cada uno con su color |
| 🔴 | **Culiacán** (crímenes) | Las sindicaturas de El Salado, Costa Rica, Jesús María y Tepuche, Villa Juárez y la costa de Navolato |
| 🔴 | **Tijuana** (crímenes) | La Zona Norte, la Obrera, Sánchez Taboada, Los Laureles, Los Valles, la Presa Rural y Valle de las Palmas |
| 🔴 | **Río de Janeiro** (crímenes) | Alemão, Penha, la Maré, el Complexo de Israel, Rio das Pedras, Gardênia Azul y Muzema |
| 🔴 | **Guayaquil** (crímenes) | Pascuales, Bastión Popular, Flor de Bastión, Socio Vivienda, el Suburbio, la Isla Trinitaria, el Guasmo y Durán |
| 🔴 | **Colombia** (crímenes) | 8 grupos armados, cada uno con su color: el Clan del Golfo, el ELN, las disidencias de Mordisco y Calarcá, la CNEB, las Autodefensas de la Sierra Nevada y los Shottas y Espartanos de Buenaventura |
| 🔴 | **Brasil** (crímenes) | 12 facciones por estados y municipios: el CV, el PCC, el TCP, las milícias, el BDM, el Sindicato do Crime, Os Manos… |
| 🔴 | **Ecuador** (crímenes) | Los Lobos, Los Choneros, Los Tiguerones y las disidencias colombianas, cantón por cantón |
| 🟠 | **Venezuela** (crímenes) | El ELN en Apure, Táchira y Zulia, el Frente Acacio Medina en el Yapacana y los sindicatos del oro de Bolívar |
| 🟠 | **Perú** (crímenes) | El MPCP en el VRAEM, la minería ilegal de Pataz y La Pampa, Trujillo y el Tren de Aragua en Lima |
| 🟠 | **Paraguay** (crímenes) | El PCC en Pedro Juan Caballero y el EPP en Canindeyú |
| 🟠 | **Ciudad Juárez** (crímenes) | El centro, Riberas del Bravo, Urbivilla del Cedro y Bosques de Senecú |
| 🟠 | **São Paulo** (crímenes) | La Cracolândia, la Favela do Moinho y el puerto de Santos |
| 🟡 | **Rosario** (crímenes) | Los barrios de Los Monos y Los Menores |
| 🟡 | **Chile** (crímenes) | El Tren de Aragua en Santiago, Arica y los grupos armados de la Macrozona Sur |
| 🟡 | **Montevideo** (crímenes) | Los clanes de Cerro Norte, Casabó, Marconi, Casavalle y Villa Española |

**África, Asia y América**

| | Conflicto | Qué muestra el mapa |
|:-:|---|---|
| 🔴 | **Sudán** | El Ejército (SAF), las Fuerzas de Apoyo Rápido (RSF), el SPLM-N y el SLM de Jebel Marra; el frente de Kordofán y del Nilo Azul |
| 🔴 | **Sahel central** | El JNIM, el FLA y el Estado Islámico en Malí (por comunas), Burkina Faso, Níger y el norte de Benín y Togo; los bloqueos alrededor de Bamako |
| 🔴 | **Norte de Nigeria** | ISWAP, Boko Haram, las bandas del noroeste, Lakurawa y el corredor de Borgu |
| 🔴 | **Myanmar** | El Ejército de Arakán, el KIA, la resistencia contra la junta y las zonas en tregua del norte de Shan |
| 🔴 | **Etiopía** | La guerra de Tigray, el Fano en Amhara y el Ejército de Liberación Oromo |
| 🟠 | **Este de RD Congo** | El FRN de Kabila y el M23, las ADF en Beni e Ituri y la CODECO |
| 🟠 | **Somalia** | El feudo de Al Shabab en el Juba Medio, el campo que disputa y la toma de Baidoa |
| 🟠 | **Sudán del Sur** | El SPLA-IO, el Ejército Blanco y el NAS |
| 🟠 | **Cabo Delgado** | La insurgencia del Estado Islámico en el norte de Mozambique |
| 🟠 | **Camerún** | Las regiones anglófonas (Ambazonia) y Boko Haram e ISWAP en el Extremo Norte |
| 🟠 | **Haití** | 18 bandas, cada una con su color: Puerto Príncipe barrio a barrio, la llanura del Cul-de-Sac, el Centro y el Artibonito |
| 🟡 | **República Centroafricana** | La milicia azande AAKG, los grupos armados del noreste y el 3R en el noroeste |
| 🟡 | **Sáhara Occidental** | El territorio controlado por Marruecos y el controlado por el Frente Polisario |

Fuera de estas zonas, el radar muestra igualmente los eventos de cualquier lugar del mundo.

## Cómo se mantiene al día

```mermaid
flowchart LR
    G1["GDELT<br/>eventos cada 15 min"] --> A
    R["RSS de los medios<br/>de confianza"] --> A
    P["Web ya publicada<br/>ventana de 72 h"] --> A
    Z["Zonas de control<br/>límites reales, revisadas a mano"] --> A
    A{{"GitHub Actions<br/>cada hora"}} --> W(["GitHub Pages<br/>el radar"])
```

Cada hora, un workflow de GitHub Actions:

1. **Descarga** los ficheros de eventos de [GDELT](https://www.gdeltproject.org/) publicados desde la última actualización, y recupera los huecos si GitHub se salta alguna ejecución.
2. **Filtra** lo que importa: violencia armada, detenciones y represión, protestas, disturbios y diplomacia. Se queda solo con el hecho principal de cada noticia y descarta las de deportes, las de medios bloqueados y los artículos viejos que GDELT vuelve a leer (por la fecha del evento y la de la URL). El titular tiene que confirmar la categoría de GDELT, que se equivoca mucho: si confirma otra, se reclasifica, y si no confirma ninguna, se descarta. Fuera de las guerras, un hecho violento solo cuenta si el titular tiene contexto político, armado o de crimen organizado; así no se cuelan sucesos locales.
3. **Clasifica** cada evento, le pone la bandera de su país y un titular sacado de la noticia, y agrupa los del mismo lugar y día para que el mapa no se sature.
4. **Lee las noticias** de los canales RSS de los medios de confianza, en diez idiomas (español, inglés, francés, italiano, alemán, portugués, neerlandés, sueco, danés y noruego), y las reparte por conflicto con sus términos de búsqueda: el lugar tiene que salir en el titular. Se suman a las ya publicadas y se quedan 7 días.
5. **Publica** la web en GitHub Pages.

Si GDELT falla, la web conserva los datos anteriores y lo avisa en la cabecera. Si un medio no responde, se sigue con los demás. Los datos automáticos no se guardan en el repositorio, así que no crece con cada actualización.

> [!NOTE]
> **Sin servidor y sin claves.** Todo usa servicios abiertos y gratuitos, las banderas se sirven desde la propia web y cada cambio pasa por [gitleaks](https://github.com/gitleaks/gitleaks) para que nunca se cuele un secreto.

## Fuentes de datos

| Dato | Fuente | Frecuencia |
|---|---|---|
| Eventos | [GDELT 2.0 Events](https://www.gdeltproject.org/) | Cada hora, automático |
| Noticias | Canales RSS de los medios de confianza, en [`medios.json`](public/data/medios.json) | Cada hora, automático |
| Lugares de las noticias | [GeoNames](https://www.geonames.org/) (ciudades de más de 15.000 habitantes, CC BY 4.0), filtrado con los diccionarios ortográficos de [LibreOffice](https://github.com/LibreOffice/dictionaries) en [`lugares.py`](herramientas/noticias/lugares.py) | Tabla regenerada a mano |
| Zonas de control | Revisión manual de las fuentes citadas en cada conflicto, dibujadas con [geoBoundaries](https://www.geoboundaries.org/), [OpenStreetMap](https://www.openstreetmap.org/copyright), [Natural Earth](https://www.naturalearthdata.com/), las zonas de Oslo del [Ministerio de Planificación palestino](https://data.humdata.org/dataset/d3a843df-a640-4e9d-b867-8ca974c2aa74) y el frente de [DeepState](https://deepstatemap.live/) | Periódica, con la fecha visible |
| Nombres palestinos | [Palestine Remembered](https://www.palestineremembered.com/), [Zochrot](https://www.zochrot.org/) y la lista de pueblos despoblados en 1948 | Tabla revisada a mano |
| Imagen satelital | [Sentinel-2 cloudless](https://s2maps.eu) de EOX (datos de Copernicus Sentinel 2023) | — |
| Fronteras y nombres | [OpenFreeMap](https://openfreemap.org/) con datos de © [OpenStreetMap](https://www.openstreetmap.org/copyright) | — |
| Banderas | [flag-icons](https://github.com/lipis/flag-icons) | — |

> [!IMPORTANT]
> Las zonas de control siguen límites reales (provincias, distritos, barrios, el muro del Sáhara, las zonas de Oslo, la Línea Amarilla, el frente de Ucrania), pero **el reparto entre bandos es una valoración** a partir de las fuentes citadas: donde no hay líneas nítidas se marca la zona como disputada. Los eventos se recogen de forma automática: GDELT extrae lugares y actores de la prensa y comete errores de ubicación y de clasificación. Los filtros quitan buena parte del ruido, pero **cada evento no está verificado uno a uno**. Los titulares de los eventos salen de la dirección de la noticia, en su idioma original. Las noticias de prensa se sitúan por el lugar que nombra el titular: si solo nombra el país, van a su capital.

## Tecnología

```
oculus-mundi/
├── src/                        la web: mapa, marcadores, alertas, filtros y estilos
├── scripts/                    descarga de GDELT y de las noticias
├── herramientas/zonas/         generación de las zonas de control con geometría real
├── herramientas/paises/        datos de las fichas de país (regiones y gobiernos)
├── public/data/
│   ├── conflicts.json          conflictos: resumen, facciones, región y fuentes
│   ├── zones/*.geojson         zonas de control de cada conflicto
│   ├── detalle/*.json          zona por zona (Ucrania, Palestina y crimen)
│   ├── paises.json             fichas de país: regiones y gobiernos
│   ├── paises/*.geojson        regiones de cada país
│   ├── medios.json             medios de confianza y medios bloqueados
│   └── nombres-palestinos.json nombres palestinos de ciudades y pueblos
├── tests/                      pruebas, incluida la validación de los datos
└── .github/workflows/          actualización horaria y comprobación de secretos
```

| Pieza | Para qué |
|---|---|
| [MapLibre GL](https://maplibre.org/) | El globo 3D, las capas de zonas y eventos y los nombres palestinos |
| [Vite](https://vite.dev/) y TypeScript | La web, sin frameworks |
| Node y [fflate](https://github.com/101arrowz/fflate) | Descargar y descomprimir los ficheros de GDELT |
| [Vitest](https://vitest.dev/) | Las pruebas del procesado de datos, los filtros y los nombres |
| GitHub Actions y Pages | La actualización horaria y la publicación |

## Ejecutar en local

Hace falta Node 22.

```sh
git clone https://github.com/Youssef-Da/oculus-mundi.git
cd oculus-mundi
npm ci
npm run update-data   # descarga eventos y noticias en public/data/live
npm run dev
```

`npm test` ejecuta las pruebas, incluida la validación de los datos editoriales.

<details>
<summary><b>Añadir o actualizar un conflicto</b></summary>
<br>

1. Edite su registro en `public/data/conflicts.json`: resumen, región (`mediterraneo`, `europa`, `africa`, `asia` o `america`), tipo (`guerra` o `crimen`), facciones con su color, `zonas_actualizadas` y `fuentes_zonas`.
2. Genere `public/data/zones/<id>.geojson` con las herramientas de [`herramientas/zonas`](herramientas/zonas/README.md), que construyen cada zona con límites reales en vez de dibujarla a mano. Cada polígono lleva `faccion` y, si procede, `"estado": "disputada"`.
3. Ejecute `npm test` para validarlo.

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

---

<p align="center">
  <sub>Hecho por <a href="https://github.com/Youssef-Da">Youssef-Da</a>. Eventos: <a href="https://www.gdeltproject.org/">GDELT Project</a>. Noticias: los medios de confianza enlazados en cada una. Imagen satelital: Sentinel-2 cloudless de EOX. Mapa: <a href="https://openfreemap.org/">OpenFreeMap</a> y © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>.</sub>
</p>
