from admin import *
from shapely.geometry import box

# ---------- Sudán ----------
# Abyei: disputado con Sudán del Sur y administrado por la ONU (UNISFA); no es de ningún bando.
abyei = unidades('SDN', 'ADM1', ['Abyei PCA'])
sdn = pais('SDN').difference(abyei)
darfur = unidades('SDN', 'ADM1', ['Central Darfur', 'East Darfur', 'North Darfur', 'South Darfur', 'West Darfur', 'West Kordofan'])
sk = unidades('SDN', 'ADM1', ['South Kordofan'])
nk = lambda ns: unidades('SDN', 'ADM2', ns, dentro_de=unidades('SDN', 'ADM1', ['North Kordofan']).buffer(0.01))
rsf = unary_union([darfur, nk(['Soudari', 'Gharb Bara'])]).difference(abyei)
nuba = unidades('SDN', 'ADM2', ['Heiban', 'Um Durein', 'Al Buram'], dentro_de=sk.buffer(0.01))
nilo_azul = unidades('SDN', 'ADM2', ['Al Kurmuk', 'Geisan'])
kordofan = unary_union([sk.difference(nuba), nk(['Bara'])])
print('Sudán'); escribir(f'{REPO}/sudan.geojson', [
    (rsf, {'faccion': 'rsf', 'nota': 'Los cinco estados de Darfur, Kordofán Occidental y el oeste de Kordofán Norte'}),
    (sdn.difference(rsf).difference(kordofan).difference(nuba).difference(nilo_azul), {'faccion': 'saf', 'nota': 'Jartum, el centro, el este y el norte'}),
    (nuba, {'faccion': 'splmn', 'nota': 'Montes Nuba: Heiban, Um Durein y Al Buram'}),
    (kordofan, {'faccion': 'rsf', 'estado': 'disputada', 'nota': 'Kordofán Sur y Bara: frente activo, Kadugli y Dilling asediadas'}),
    (nilo_azul, {'faccion': 'splmn', 'estado': 'disputada', 'nota': 'Sur del Nilo Azul: Kurmuk y Geissan'}),
], tolerancia=0.006, minimo_km2=5)

# ---------- RD Congo ----------
kivus = unidades('COD', 'ADM1', ['North Kivu', 'South Kivu']).buffer(0.01)
m23 = unidades('COD', 'ADM2', ['Goma', 'Nyiragongo', 'Rutshuru', 'Masisi', 'Kalehe', 'Kabare', 'Bukavu', 'Walungu', 'Idjwi'], dentro_de=kivus)
print('RD Congo'); escribir(f'{REPO}/rdcongo.geojson', [
    (m23, {'faccion': 'm23', 'nota': 'Goma, Bukavu, Rutshuru, Masisi, Nyiragongo, Kalehe, Kabare, Walungu e Idjwi'}),
    (unidades('COD', 'ADM2', ['Uvira', 'Mwenga'], dentro_de=kivus).difference(m23), {'faccion': 'm23', 'estado': 'disputada', 'nota': 'Uvira y Mwenga: llanura del Ruzizi (Luvungi), frente de Sange'}),
    (unidades('COD', 'ADM2', ['Lubero'], dentro_de=kivus), {'faccion': 'm23', 'estado': 'disputada', 'nota': 'Lubero: orilla oeste del lago Eduardo y Bunyatenge'}),
    (unidades('COD', 'ADM2', ['Beni', 'Oïcha', 'Irumu', 'Mambasa']), {'faccion': 'adf', 'estado': 'disputada', 'nota': 'Beni, Irumu y Mambasa: masacres de las ADF'}),
    (unidades('COD', 'ADM2', ['Djugu']), {'faccion': 'codeco', 'estado': 'disputada', 'nota': 'Djugu, en Ituri'}),
], tolerancia=0.003)

# ---------- Somalia ----------
shabab = unidades('SOM', 'ADM2', ['BUAALE', 'SAKOW', 'SALAGLE', 'JILIB EAST', 'JILIB WEST', 'JAMAAME EAST', 'JAMAAME WEST', 'AFMADOW', 'BADHADHE', 'HAGAR',
    'BURHAKABA', 'DINSOOR', 'QANSAH DHEERE', 'BAIDOA', 'TIYEGLO', 'RABDURE', 'QORYOLEY', 'SABLALE', 'BRAVA', 'KURTUNWAAREY', 'MARKA', 'AFGOI',
    'WANLEWEYNE', 'AWDHEEGLE', 'ADALE', 'ADEN YABAL', 'MAHADAY', 'RUNINGOD', 'JALALAQSI', 'BULO BURTI', 'MATABAN', 'MAHAS', 'EL BUR', 'EL DHERE'])
print('Somalia'); escribir(f'{REPO}/somalia.geojson', [
    (shabab, {'faccion': 'shabab', 'estado': 'disputada', 'nota': 'Distritos rurales de Juba, Bay, Bakool, Shabelle, Hiran y Galgaduud'}),
], tolerancia=0.004)

# ---------- Nigeria ----------
borno = unidades('NGA', 'ADM1', ['Borno']).buffer(0.01)
L = lambda est, ns: unidades('NGA', 'ADM2', ns, dentro_de=unidades('NGA', 'ADM1', [est]).buffer(0.01))
bandidos = unary_union([unidades('NGA', 'ADM1', ['Zamfara']),
    L('Katsina', ['Faskari', 'Sabuwa', 'Dandume', 'Kankara', 'Dan Musa', 'Safana', 'Batsari', 'Jibia', 'Bakori', 'Funtua', 'Dutsin Ma', 'Matazu', 'Musawa']),
    L('Sokoto', ['Sabon Birni', 'Isa', 'Goronyo', 'Rabah', 'Wurno', 'Kebbe']),
    L('Kaduna', ['Birnin Gwari', 'Giwa', 'Kajuru', 'Chikun']),
    L('Niger', ['Shiroro', 'Rafi', 'Mariga', 'Munya', 'Mashegu', 'Rijau', 'Magama'])])
print('Nigeria'); escribir(f'{REPO}/nigeria.geojson', [
    (L('Borno', ['Abadam', 'Mobbar', 'Kukawa', 'Guzamala', 'Monguno', 'Marte']), {'faccion': 'iswap', 'estado': 'disputada', 'nota': 'Lago Chad y norte de Borno'}),
    (L('Borno', ['Gwoza', 'Bama', 'Konduga', 'Damboa']), {'faccion': 'jas', 'estado': 'disputada', 'nota': 'Bosque de Sambisa y montes Mandara'}),
    (bandidos, {'faccion': 'bandidos', 'estado': 'disputada', 'nota': 'Zamfara y zonas de Katsina, Sokoto, Kaduna y Níger'}),
    (unary_union([L('Sokoto', ['Tangaza', 'Gudu', 'Silame', 'Binji']), L('Kebbi', ['Arewa Dandi', 'Augie'])]), {'faccion': 'lakurawa', 'estado': 'disputada', 'nota': 'Frontera con Níger: Tangaza, Gudu, Silame, Binji, Arewa y Augie'}),
    (unary_union([L('Niger', ['Borgu', 'Agwara']), L('Kwara', ['Baruten', 'Kaiama']), L('Kebbi', ['Bagudu'])]), {'faccion': 'kainji', 'estado': 'disputada', 'nota': 'Corredor Borgu–Kainji: parque de Kainji y frontera con Benín'}),
], tolerancia=0.004)

# ---------- Haití ----------
print('Haití'); escribir(f'{REPO}/haiti.geojson', [
    (unidades('HTI', 'ADM3', ['Port au Prince', 'Delmas', 'Carrefour', 'Cite Soleil', 'Tabarre', 'Croix des Bouquets', 'Gressier', 'Kenscoff', 'Cabaret', 'Arcahaie', 'Thomazeau', 'Ganthier']),
     {'faccion': 'bandas', 'estado': 'disputada', 'nota': 'Puerto Príncipe y su área: Cité Soleil, Delmas, Carrefour, Croix-des-Bouquets, Cabaret…'}),
    (unidades('HTI', 'ADM3', ['Mirebalais', "Saut d'Eau"]), {'faccion': 'bandas', 'estado': 'disputada', 'nota': 'Mirebalais y Saut-d\'Eau, en el Centro'}),
    (unidades('HTI', 'ADM3', ["Petite Riviere de l'Artibonite", 'Verrettes']), {'faccion': 'bandas', 'estado': 'disputada', 'nota': 'Bajo Artibonito: Petite-Rivière y Verrettes'}),
], tolerancia=0.002, minimo_km2=0.2)

# ---------- Sahel ----------
mli = lambda ns: unidades('MLI', 'ADM2', ns)
jnim_mali = mli(['Bandiagara', 'Bankass', 'Djenne', 'Douentza', 'Koro', 'Mopti', 'Tenenkou', 'Youwarou', 'Macina', 'Niono', 'Niafunke', 'Dire', 'Gourma-Rharous'])
print('Sahel'); escribir(f'{REPO}/sahel.geojson', [
    (jnim_mali, {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Centro de Malí: Mopti, Macina, Niono y el delta interior'}),
    (mli(['Kidal', 'Abeibara', 'Tessalit', 'Tin-Essako']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Región de Kidal: el FLA y el JNIM en el campo'}),
    (unidades('BFA', 'ADM1', ['Sahel', 'Nord', 'Centre-Nord', 'Est', 'Boucle du Mouhoun']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Norte, este y oeste de Burkina Faso'}),
    (unidades('NER', 'ADM2', ['Téra', 'Torodi', 'Gothèye']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Oeste de Tillabéri, Níger'}),
    (mli(['Nioro', 'Diema', 'Nara']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Oeste de Malí: Nioro, Diéma y Nara, bloqueo de carreteras'}),
    (unidades('BEN', 'ADM2', ['Karimama', 'Malanville', 'Banikoara', 'Kerou', 'Tanguieta', 'Materi']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Norte de Benín: parques W y Pendjari'}),
    (unidades('TGO', 'ADM2', ['Kpendjal']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Kpendjal, en las Sabanas de Togo'}),
    (unary_union([mli(['Menaka', 'Ansongo']), unidades('NER', 'ADM2', ['Ayérou', 'Banibangou', 'Ouallam', 'Abala'])]), {'faccion': 'ei', 'estado': 'disputada', 'nota': 'Ménaka, Ansongo y norte de Tillabéri'}),
], tolerancia=0.005, minimo_km2=5)

# ---------- Myanmar ----------
T = lambda ns: unidades('MMR', 'ADM3', ns)
chin = ['Hakha', 'Falam', 'Tedim', 'Tonzang', 'Thantlang', 'Matupi', 'Mindat', 'Kanpetlet']
kayah = ['Loikaw', 'Demoso', 'Hpruso', 'Shadaw', 'Bawlake', 'Hpasawng', 'Mese']
rakhine_aa = ['Ramree', 'Toungup', 'Thandwe', 'Gwa', 'Buthidaung', 'Myebon', 'Ann', 'Pauktaw', 'Rathedaung', 'Minbya', 'Kyauktaw', 'Mrauk-U', 'Ponnagyun', 'Maungdaw', 'Paletwa']
sagaing = [n for n, g in capa('MMR', 'ADM3') if unidades('MMR', 'ADM1', ['Saigang']).contains(g.representative_point()) and n not in chin + ['Paletwa', 'Lahe', 'Nanyun']]
print('Myanmar'); escribir(f'{REPO}/myanmar.geojson', [
    (T(rakhine_aa), {'faccion': 'aa', 'nota': '14 de los 17 municipios de Rakáin y Paletwa; la junta conserva Sittwe, Kyaukphyu y Manaung'}),
    (unidades('MMR', 'ADM1', ['Kachin']), {'faccion': 'resistencia', 'estado': 'disputada', 'nota': 'Kachin (KIA)'}),
    (T(sagaing), {'faccion': 'resistencia', 'estado': 'disputada', 'nota': 'Sagaing (Fuerzas de Defensa del Pueblo)'}),
    (T(chin), {'faccion': 'resistencia', 'estado': 'disputada', 'nota': 'Estado Chin'}),
    (T(['Hpa-An', 'Hlaingbwe', 'Hpapun', 'Thandaunggyi', 'Myawaddy', 'Kawkareik', 'Kyainseikgyi'] + kayah), {'faccion': 'resistencia', 'estado': 'disputada', 'nota': 'Karen y Karenni'}),
], tolerancia=0.005, minimo_km2=5)
