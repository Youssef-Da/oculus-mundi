from admin import *

# ---------- Etiopía ----------
tigray = unidades('ETH', 'ADM1', ['Tigray'])
W = lambda ns, en=tigray: unidades('ETH', 'ADM3', ns, dentro_de=en.buffer(0.01))
z = lambda ns: unidades('ETH', 'ADM2', ns)
tigray_occ = W(['Kafta Humera', 'Welkait', 'Tsegede'], z(['Western']))
irob = W(['Erob'])
tdf = W(['Kola Temben', 'Tanqua Abergele', 'Werei Leke', 'Mereb Leke', 'Atsbi Wenberta', 'Gulomekeda'])
raya = W(['Alamata', 'Raya Azebo', 'Ofla'])
fano = z(['North Gonder', 'South Gonder', 'East Gojam', 'West Gojam', 'North Wollo', 'Wag Himra', 'South Wollo', 'North Shewa(R3)']).difference(tigray)
print('Etiopía'); escribir(f'{REPO}/etiopia.geojson', [
    (tigray.difference(tigray_occ).difference(irob).difference(tdf).difference(raya), {'faccion': 'endf', 'nota': 'Mekelle, Shire, Axum, Adwa, Adigrat y Sheraro, retomadas entre octubre y noviembre de 2026'}),
    (raya, {'faccion': 'endf', 'estado': 'disputada', 'nota': 'Raya y Ofla: Alamata y Korem, frente sur de octubre'}),
    (tdf, {'faccion': 'tdf', 'estado': 'disputada', 'nota': 'Reductos montañosos: Tembien, Abergele, Rama, Atsbi y Zalambessa'}),
    (tigray_occ, {'faccion': 'amhara', 'nota': 'Tigray Occidental (Welkait, Tsegede, Humera), bajo administración amhara desde 2020'}),
    (irob, {'faccion': 'eritrea', 'estado': 'disputada', 'nota': 'Irob, en la frontera: tropas eritreas'}),
    (fano, {'faccion': 'fano', 'estado': 'disputada', 'nota': 'Campo de Gondar, Gojam, Wollo, Wag Hemra y Shewa Norte; el Ejército conserva las ciudades y las carreteras'}),
    (z(['West Wellega', 'Kelem Wellega', 'East Wellega', 'Horo Guduru']), {'faccion': 'ola', 'estado': 'disputada', 'nota': 'Las Wellega y Horo Guduru, en el oeste de Oromía'}),
    (z(['Guji']), {'faccion': 'ola', 'estado': 'disputada', 'nota': 'Guji, en el sur de Oromía'}),
], tolerancia=0.005, minimo_km2=5)

# ---------- Sudán del Sur ----------
S = lambda ns: unidades('SSD', 'ADM2', ns)
print('Sudán del Sur'); escribir(f'{REPO}/sursudan.geojson', [
    (S(['Akobo', 'Nyirol', 'Uror', 'Ayod', 'Fangak', 'Canal/Pigi']), {'faccion': 'io', 'estado': 'disputada', 'nota': 'Norte y centro de Jonglei: Akobo, Nyirol, Uror, Ayod y Fangak'}),
    (S(['Luakpiny/Nasir', 'Ulang', 'Longochuk', 'Maiwut']), {'faccion': 'io', 'estado': 'disputada', 'nota': 'Este del Alto Nilo: Nasir, Ulang, Longochuk y Maiwut'}),
    (S(['Morobo', 'Kajo-keji']), {'faccion': 'io', 'estado': 'disputada', 'nota': 'Morobo y Kajo-Keji, en la frontera con Uganda'}),
    (S(['Yei', 'Lainya']), {'faccion': 'nas', 'estado': 'disputada', 'nota': 'Yei y Lainya, en Ecuatoria Central'}),
], tolerancia=0.004, minimo_km2=5)

# ---------- Mozambique ----------
M = lambda ns: unidades('MOZ', 'ADM2', ns)
print('Mozambique'); escribir(f'{REPO}/mozambique.geojson', [
    (M(['Macomia', 'Mocimboa Da Praia', 'Muidumbe', 'Nangade', 'Quissanga', 'Meluco']), {'faccion': 'ism', 'estado': 'disputada', 'nota': 'Macomia y su costa, Mocímboa da Praia, Muidumbe, Nangade, Quissanga y Meluco'}),
    (M(['Chiure', 'Ancuabe']), {'faccion': 'ism', 'estado': 'disputada', 'nota': 'Chiúre y Ancuabe: incursiones hacia el sur'}),
], tolerancia=0.003, minimo_km2=2)

# ---------- Camerún ----------
C = lambda ns: unidades('CMR', 'ADM2', ns)
print('Camerún'); escribir(f'{REPO}/camerun.geojson', [
    (unidades('CMR', 'ADM1', ['North-West']), {'faccion': 'ambazonia', 'estado': 'disputada', 'nota': 'Región del Noroeste: Bamenda, Bui, Boyo, Momo…'}),
    (unidades('CMR', 'ADM1', ['South-West']), {'faccion': 'ambazonia', 'estado': 'disputada', 'nota': 'Región del Suroeste: Meme, Manyu, Lebialem, Ndian, Fako…'}),
    (C(['Logone-Et-Chari']), {'faccion': 'iswap', 'estado': 'disputada', 'nota': 'Logone y Chari: orillas del lago Chad'}),
    (C(['Mayo-Sava', 'Mayo-Tsanaga']), {'faccion': 'jas', 'estado': 'disputada', 'nota': 'Mayo-Sava y Mayo-Tsanaga: montes Mandara y frontera con Borno'}),
], tolerancia=0.003, minimo_km2=2)

# ---------- República Centroafricana ----------
A = lambda ns: unidades('CAF', 'ADM2', ns)
print('Centroáfrica'); escribir(f'{REPO}/centroafrica.geojson', [
    (A(['Zémio', 'Rafaï']), {'faccion': 'aakg', 'estado': 'disputada', 'nota': 'Zémio y Rafaï: la milicia azande contra el Ejército'}),
    (A(['Obo', 'Djéma', 'Bambouti']), {'faccion': 'lra', 'estado': 'disputada', 'nota': 'Obo, Djéma y Bambouti: ataques del LRA y de la milicia azande'}),
    (A(['Birao', 'Ouanda-Djallé']), {'faccion': 'noreste', 'estado': 'disputada', 'nota': 'Vakaga: Birao y Am-Dafock, en la frontera con Darfur'}),
], tolerancia=0.004, minimo_km2=5)
