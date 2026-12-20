"""Términos de búsqueda de las noticias de cada ficha de país (public/data/paises-terminos.json).

Por cada país de herramientas/paises/lista.json: su nombre en español y en los idiomas de la prensa que se lee
(Natural Earth: inglés, francés, alemán, italiano, portugués, neerlandés y sueco), más gentilicios, partidos y
nombres propios que la prensa usa sin nombrar el país (ALIAS). El nombre tiene que salir en el titular, o venir
del «contexto» de un canal de prensa nacional (p. ej. la sección de España de El País).

    python3 herramientas/noticias/paises.py
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
LISTA = RAIZ / 'herramientas' / 'paises' / 'lista.json'
NE = RAIZ / 'herramientas' / 'zonas' / 'z' / 'ne10.geojson'
SALIDA = RAIZ / 'public' / 'data' / 'paises-terminos.json'
CAMPOS = ['NAME_EN', 'NAME_ES', 'NAME_FR', 'NAME_DE', 'NAME_IT', 'NAME_PT', 'NAME_NL', 'NAME_SV', 'NAME_LONG']

# Nombres que confunden: el estado de Georgia, nombres de pila (Jordan, Chad), «USA» suelto vale pero «US» no.
FUERA = {'Georgia', 'Jordan', 'Chad', 'United States of America', 'Verenigde Staten van Amerika', "Stati Uniti d'America"}

ALIAS = {
    'es': ['Spain', 'Spanish', 'español', 'española', 'Moncloa', 'Puigdemont', 'PSOE', 'Vox', 'Feijóo', 'Junts', 'Cataluña', 'Catalunya', 'Generalitat'],
    'fr': ['French', 'français', 'française', 'Élysée', 'Macron', 'Matignon', 'Assemblée nationale'],
    'it': ['Italian', 'italiano', 'italiana', 'Meloni', 'Palazzo Chigi'],
    'de': ['German', 'alemán', 'alemana', 'Bundestag', 'Merz', 'AfD'],
    'gb': ['UK', 'Britain', 'British', 'británico', 'británica', 'Downing Street', 'Starmer', 'Westminster', 'Escocia', 'Scotland', 'Wales'],
    'us': ['United States', 'Estados Unidos', 'EEUU', 'EE.UU.', 'U.S.', 'USA', 'White House', 'Casa Blanca', 'Trump', 'Pentagon', 'Pentágono'],
    'pt': ['Portuguese', 'portugués', 'portuguesa', 'português'],
    'ma': ['Moroccan', 'marroquí', 'marocain', 'marocaine'],
    'dz': ['Algerian', 'argelino', 'argelina', 'algérien', 'algérienne'],
    'tn': ['Tunisian', 'tunecino', 'tunecina', 'tunisien'],
    'eg': ['Egyptian', 'egipcio', 'egipcia', 'Sisi'],
    'il': ['Israeli', 'israelí', 'israelíes', 'israélien', 'Eisenkot', 'Netanyahu', 'Knesset'],
    'ps': ['Palestine', 'Palestinian', 'palestino', 'palestina', 'palestinos', 'Gaza', 'Cisjordania', 'West Bank', 'Cisjordanie'],
    'lb': ['Lebanese', 'libanés', 'libanesa', 'Hezbollah', 'Hezbolá'],
    'sy': ['Syrian', 'sirio', 'siria', 'Sharaa', 'Damascus', 'Damasco'],
    'iq': ['Iraqi', 'iraquí', 'Bagdad', 'Baghdad'],
    'ir': ['Iranian', 'iraní', 'Teherán', 'Tehran'],
    'sa': ['Saudi', 'saudí', 'saudita', 'Riad', 'Riyadh'],
    'tr': ['Türkiye', 'Turkish', 'turco', 'turca', 'Erdogan', 'Erdoğan'],
    'ru': ['Russian', 'ruso', 'rusa', 'Kremlin', 'Putin', 'Moscú', 'Moscow'],
    'ua': ['Ukrainian', 'ucraniano', 'ucraniana', 'Zelensky', 'Kyiv', 'Kiev'],
    'pl': ['Polish', 'polaco', 'polaca'],
    'nl': ['Dutch', 'neerlandés', 'Holanda', 'Holland'],
    'be': ['Belgian', 'belga'],
    'se': ['Swedish', 'sueco', 'sueca', 'Sverige'],
    'gr': ['Greek', 'griego', 'griega'],
    'ge': ['Georgian', 'georgiano', 'georgiana', 'Tbilisi', 'Tiflis'],
    'jo': ['Jordania', 'Jordanian', 'jordano', 'Amman', 'Ammán'],
    'td': ['Chadian', 'chadiano', 'Yamena', "N'Djamena"],
    'cn': ['Chinese', 'chino', 'china', 'Beijing', 'Pekín', 'Xi Jinping'],
    'jp': ['Japanese', 'japonés', 'japonesa', 'Tokio', 'Tokyo'],
    'kr': ['South Korea', 'Corea del Sur', 'South Korean', 'surcoreano', 'Seoul', 'Seúl'],
    'kp': ['North Korea', 'Corea del Norte', 'North Korean', 'norcoreano', 'Pyongyang', 'Kim Jong Un'],
    'in': ['Modi', 'Delhi', 'New Delhi', 'Nueva Delhi'],
    'pk': ['Pakistani', 'pakistaní', 'Islamabad'],
    'mx': ['Mexican', 'mexicano', 'mexicana', 'Sheinbaum'],
    've': ['Venezuelan', 'venezolano', 'venezolana', 'Caracas', 'Maduro'],
    'co': ['Colombian', 'colombiano', 'colombiana', 'Petro'],
    'ar': ['Argentine', 'Argentinian', 'argentino', 'argentina', 'Milei'],
    'br': ['Brazilian', 'brasileño', 'brasileña', 'Brasil', 'Lula'],
    'cl': ['Chilean', 'chileno', 'chilena'],
    'pe': ['Peruvian', 'peruano', 'peruana'],
    'cu': ['Cuban', 'cubano', 'cubana', 'La Habana', 'Havana'],
    'ca': ['Canadian', 'canadiense', 'Ottawa'],
    'au': ['Australian', 'australiano', 'australiana'],
    'sd': ['Sudanese', 'sudanés', 'Jartum', 'Khartoum'],
    'ng': ['Nigerian', 'nigeriano', 'nigeriana', 'Abuja'],
    'za': ['South African', 'sudafricano', 'sudafricana'],
    'cd': ['RDC', 'DRC', 'Congolese', 'congoleño', 'Kinshasa'],
    'ht': ['Haitian', 'haitiano', 'haitiana'],
    'af': ['Afghan', 'afgano', 'afgana', 'Taliban', 'talibán', 'Kabul'],
    'mm': ['Burma', 'Birmania', 'Burmese'],
    'ye': ['Yemeni', 'yemení', 'Houthi', 'hutíes', 'Sanaa', 'Saná'],
    'ly': ['Libyan', 'libio', 'libia'],
    'so': ['Somali', 'somalí'],
    'et': ['Ethiopian', 'etíope'],
    'ie': ['Irish', 'irlandés', 'irlandesa'],
    'ch': ['Swiss', 'suizo', 'suiza'],
    'at': ['Austrian', 'austriaco', 'austriaca'],
    'hu': ['Hungarian', 'húngaro', 'húngara', 'Orbán'],
    'rs': ['Serbian', 'serbio', 'serbia', 'Vučić', 'Belgrado', 'Belgrade'],
    'xk': ['Kosovo', 'Pristina'],
    'md': ['Moldovan', 'moldavo', 'moldava', 'Chisinau', 'Chisináu'],
    'am': ['Armenian', 'armenio', 'armenia'],
    'az': ['Azerbaijani', 'azerbaiyano', 'Bakú', 'Baku'],
}


def main():
    ne = {}
    for f in json.loads(NE.read_text())['features']:
        p = f['properties']
        for k in (p['ADM0_A3'], p.get('ISO_A3'), p.get('ISO_A3_EH')):
            if k and k != '-99': ne.setdefault(k, p)
    out = {}
    for pais in json.loads(LISTA.read_text()):
        p = ne.get(pais['iso3']) or ne.get({'KOS': 'KOS', 'PSE': 'PSX'}.get(pais['iso3'], ''))
        nombres = [pais['nombre']] + ([p[c] for c in CAMPOS if p.get(c)] if p else []) + ALIAS.get(pais['iso'], [])
        vistos, lista = set(), []
        for n in nombres:
            n = n.strip()
            if not n or n in FUERA or '.' in n.replace('U.S.', '').replace('EE.UU.', '') or n.lower() in vistos: continue
            vistos.add(n.lower())
            lista.append(f'"{n}"' if ' ' in n or '-' in n or "'" in n else n)
        if not p: print('sin Natural Earth:', pais['iso'], pais['nombre'])
        out[pais['iso']] = '(' + ' OR '.join(lista) + ')'
    SALIDA.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
    print(len(out), 'países ->', SALIDA)


if __name__ == '__main__':
    main()
