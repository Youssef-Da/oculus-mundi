"""Añade a los términos de búsqueda de noticias los nombres de lugar y el vocabulario en los idiomas de la prensa europea.

Los canales de medios.json están en español, inglés, francés, italiano, alemán, portugués, neerlandés, sueco, danés
y noruego; para que un titular en esos idiomas caiga en su conflicto, el primer grupo (el lugar) tiene que nombrar
el sitio como lo escribe esa prensa y el último grupo (el vocabulario) sus palabras. Es idempotente: solo añade lo que falta.

    python3 herramientas/noticias/idiomas.py
"""
import json, re
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
CONFLICTOS = RAIZ / 'public' / 'data' / 'conflicts.json'
CRIMEN = RAIZ / 'herramientas' / 'zonas' / 'crimen'

# Nombres del lugar (primer grupo) en otros idiomas.
LUGARES = {
    'ucrania': ['Ukraine', 'Ucraina', 'Ucrânia', 'Oekraïne', 'Ukraina'],
    'iran': ['Irã', 'Iranian', 'iranien', 'iranienne', 'iraniano'],
    'palestina': ['Cisjordanie', 'Palästina', 'Palestine', 'palestinien', 'palestinienne', 'palästinensisch', 'Westjordanland', 'Cisgiordania',
                  'palestinese', 'Palestinesi', 'Cisjordânia', 'Jénine', 'Naplouse', 'Ramallah'],
    'sudan': ['Soudan', 'Sudão'],
    'myanmar': ['Birmanie'],
    'sahel': ['Burkina', 'Bénin', 'Mali', 'Niger', 'Sahel'],
    'rdcongo': ['RDCongo', 'Kongo', 'Goma', 'Kivu', 'Ituri'],
    'yemen': ['Yémen', 'Jemen', 'Iémen'],
    'siria': ['Syrie', 'Syrien', 'Siria', 'Síria'],
    'haiti': ['Haïti', 'Port-au-Prince'],
    'somalia': ['Somalie', 'Somália'],
    'nigeria': ['Nigéria'],
    'libano': ['Liban', 'Libanon', 'Libano', 'Líbano'],
    'libia': ['Libye', 'Libyen', 'Líbia'],
    'irak': ['Irak', 'Iraque'],
    'sahara': ['Sahara occidental', 'Westsahara', 'Sahara Occidentale', 'Saara Ocidental'],
    'etiopia': ['Éthiopie', 'Äthiopien', 'Etiopia', 'Etiópia', 'Tigré'],
    'sursudan': ['Soudan du Sud', 'Südsudan', 'Sud Sudan', 'Sudão do Sul'],
    'mozambique': ['Cabo Delgado', 'Mosambik', 'Mozambico'],
    'camerun': ['Kamerun', 'Camerun', 'Camarões'],
    'centroafrica': ['Centrafrique', 'centrafricain', 'centrafricaine', 'Zentralafrikanische'],
    'suecia': ['Sverige', 'svensk', 'Göteborg', 'Schweden'],
    'belgica': ['Bruxelles', 'Brussel', 'Anvers', 'Antwerpen', 'Belgique', 'België', 'Molenbeek', 'Anderlecht'],
    'paisesbajos': ['Nederland', 'Pays-Bas', 'Niederlande'],
    'napoles': ['Napoli', 'Naples'],
    'balcanes': ['Crna Gora'],
    'berlin': ['Berlin', 'Moabit'],  # «Wedding» no: en inglés es «boda»
    'albania': ['Albanie', 'Albanien', 'Shqipëri', 'Tirana'],
    'estambul': ['Istanbul'],
    'rif': ['Maroc', 'Marokko', 'Marocco', 'Tanger'],
    'copenhague': ['Danmark', 'Dänemark', 'Kopenhagen'],
    'oslo': ['Norge', 'Norvège', 'Norwegen'],
    'renania': ['Köln', 'Koeln', 'Nordrhein-Westfalen', 'NRW'],
    'lisboa': ['Lisboa'],
    'paris': ['Seine-Saint-Denis'],
    'viena': ['Wien'],
    'francfort': ['Frankfurt'],
    'hamburgo': ['Hamburg'],
    'turin': ['Torino'],
    'milan': ['Milano'],
    'roma': ['Roma'],
    'bulgaria': ['Bulgarie', 'Bulgarien'],
    'chipre': ['Chypre', 'Zypern', 'Cipro'],
    'kosovo': ['Kosovo'],
}
# Rusia, el segundo grupo de Ucrania.
RUSIA = ['Russie', 'Russland', 'Rússia', 'Rusland', 'Ryssland', 'russe', 'russo']

GUERRA = [
    # francés
    'armée', 'attaque', 'attaques', 'combats', 'jihadistes', 'djihadistes', 'terroristes', 'rebelles', 'frappe', 'frappes', 'bombardement',
    'tués', 'massacre', 'enlèvement', 'otages', 'soldats', 'militaires', 'milice', 'milices', '"groupe armé"', '"groupes armés"', '"État islamique"',
    '"cessez-le-feu"', 'trêve', 'négociations', '"accord de paix"', 'ambassade', 'sanctions', 'réfugiés', 'déplacés', 'colons', 'colonisation',
    'occupation', 'blocus', 'famine', 'gangs',
    # alemán
    'Armee', 'Angriff', 'Angriffe', 'Kämpfe', 'Dschihadisten', 'Rebellen', 'Luftangriff', 'Waffenruhe', 'Waffenstillstand', 'Getötete', 'Tote',
    'Soldaten', 'Miliz', 'Siedler', 'Besatzung', 'Flüchtlinge', 'Verhandlungen',
    # italiano
    'esercito', 'attacco', 'jihadisti', 'ribelli', 'raid', 'bombardamenti', 'morti', 'uccisi', 'soldati', 'milizie', 'tregua', 'coloni',
    'occupazione', 'profughi', 'negoziati',
    # portugués
    'exército', 'ataque', 'ataques', 'jihadistas', 'rebeldes', 'bombardeio', 'mortos', 'soldados', 'milícia', 'cessar-fogo', 'colonos',
    'ocupação', 'refugiados', 'insurgentes', 'deslocados',
    # neerlandés y escandinavo
    'leger', 'aanval', 'doden', 'bestand', 'kolonisten', 'angrep', 'anfall', 'drepte', 'dödade', 'dræbt',
]
CRIMEN_VOC = [
    # francés
    'narcotrafic', 'narcotrafiquant', 'narcotrafiquants', 'narchomicide', '"point de deal"', '"points de deal"', 'fusillade', 'fusillades',
    '"règlement de comptes"', '"tué par balle"', '"tuée par balle"', '"blessé par balle"', '"tirs"', 'stupéfiants', 'cocaïne', 'trafiquants',
    'dealer', 'dealers', 'kalachnikov', '"crime organisé"', '"criminalité organisée"', 'gang', 'gangs', 'mafia', 'mafieux', 'clan', 'clans',
    'explosif', 'grenade',
    # italiano
    'camorristi', 'cosca', 'cosche', 'clan', 'spaccio', '"piazza di spaccio"', 'cocaina', 'sparatoria', 'spari', '"colpi di pistola"',
    'estorsione', 'estorsioni', 'pizzo', 'boss', 'latitante', 'narcotraffico', '"criminalità organizzata"', '"baby gang"', 'stesa', 'stese',
    'affiliati', 'blitz', 'mafiosi', 'ndranghetisti', 'antimafia', 'Dda',
    # alemán
    'Clankriminalität', 'Clans', 'Kokain', 'Drogen', 'Drogenhandel', 'Rauschgift', 'Schüsse', 'Schießerei', 'erschossen',
    '"organisierte Kriminalität"', 'Bande', 'Banden', 'Razzia', 'Erpressung', 'Sprengung', 'Sprengsatz', 'Handgranate', 'Mafia',
    # portugués
    'tráfico', 'traficante', 'traficantes', 'tiroteio', 'baleado', 'baleada', 'facção', 'facções', 'milícia', 'milicianos', 'chacina',
    '"crime organizado"', '"operação policial"', 'apreensão',
    # neerlandés
    'drugs', 'cocaïne', 'schietpartij', 'beschoten', 'explosie', 'explosies', 'aanslag', 'drugsbende', 'liquidatie', 'handgranaat',
    'afpersing', '"georganiseerde misdaad"', 'drugscriminelen', 'mocromaffia', 'drugshandel',
    # sueco, danés y noruego
    'skjutning', 'skottlossning', 'sprängning', 'detonation', 'gäng', 'gängkriminalitet', 'gängkonflikt', 'narkotika', 'kokain', 'knark',
    '"organiserad brottslighet"', 'skyderi', 'banderne', 'bandekonflikt', '"organiseret kriminalitet"', 'skyting', 'skutt', 'gjeng',
    'gjengkriminalitet', '"organisert kriminalitet"', 'eksplosjon', 'eksplosion',
]

TOKEN = re.compile(r'"[^"]+"|\S+')
GRUPO = re.compile(r'\(([^()]*)\)|("[^"]+"|\S+)')


def grupos(t):
    return [[p for p in TOKEN.findall(m.group(1)) if p != 'OR'] if m.group(1) is not None else [m.group(2)] for m in GRUPO.finditer(t)]


def texto(gs):
    return ' '.join('(' + ' OR '.join(g) + ')' for g in gs)


def cita(p):
    return f'"{p}"' if ' ' in p and not p.startswith('"') else p


def ampliar(id_, tipo, t):
    gs = grupos(t)
    norm = lambda g: {x.strip('"').lower() for x in g}
    def poner(i, palabras):
        ya = norm(gs[i])
        for p in palabras:
            p = cita(p)
            if p.strip('"').lower() not in ya:
                gs[i].append(p)
                ya.add(p.strip('"').lower())
    poner(0, LUGARES.get(id_, []))
    if id_ == 'ucrania':
        poner(1, RUSIA)
    if len(gs) > 1:
        poner(len(gs) - 1, GUERRA if tipo == 'guerra' else CRIMEN_VOC)
    return texto(gs)


def main():
    cs = json.loads(CONFLICTOS.read_text())
    for c in cs:
        nuevo = ampliar(c['id'], c['tipo'], c['terminos'])
        if nuevo != c['terminos']:
            print(f"{c['id']}: {len(c['terminos'])} -> {len(nuevo)}")
            c['terminos'] = nuevo
        f = CRIMEN / f"{c['id']}.json"
        if c['tipo'] == 'crimen' and f.exists() and 'terminos' in json.loads(f.read_text()):
            foco = json.loads(f.read_text())
            foco['terminos'] = ampliar(c['id'], 'crimen', foco['terminos'])
            f.write_text(json.dumps(foco, ensure_ascii=False, indent=1))
    CONFLICTOS.write_text(json.dumps(cs, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
