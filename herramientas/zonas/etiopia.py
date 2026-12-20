"""Zonas de control: Etiopía."""
from admin import *
from shapely.geometry import box

tigray = unidades('ETH', 'ADM1', ['Tigray'])
W = lambda ns, en=tigray: unidades('ETH', 'ADM3', ns, dentro_de=en.buffer(0.01))
z = lambda ns: unidades('ETH', 'ADM2', ns)
tigray_occ = W(['Kafta Humera', 'Welkait', 'Tsegede'], z(['Western']))
irob = W(['Erob'])
tdf = W(['Kola Temben', 'Tanqua Abergele', 'Werei Leke', 'Mereb Leke', 'Atsbi Wenberta', 'Gulomekeda'])
raya = W(['Alamata', 'Raya Azebo', 'Ofla'])
badme = W(['Tahtay Adiyabo'])
fano = z(['North Gonder', 'South Gonder', 'East Gojam', 'West Gojam', 'North Wollo', 'Wag Himra', 'South Wollo', 'North Shewa(R3)']).difference(tigray)
print('Etiopía'); escribir(f'{REPO}/etiopia.geojson', [
    (tigray.difference(tigray_occ).difference(irob).difference(tdf).difference(raya).difference(badme), {'faccion': 'endf', 'nota': 'Mekelle, Shire, Axum, Adwa, Adigrat y Sheraro, retomadas entre octubre y noviembre de 2026'}),
    (raya, {'faccion': 'endf', 'estado': 'disputada', 'nota': 'Raya y Ofla: Alamata y Korem, frente sur de octubre'}),
    (badme, {'faccion': 'endf', 'estado': 'disputada', 'nota': 'Tahtay Adiyabo: choques en Badme y en la frontera eritrea a finales de noviembre; el Ejército avanza hacia la frontera y las TDF lo disputan'}),
    (tdf, {'faccion': 'tdf', 'estado': 'disputada', 'nota': 'Reductos montañosos: Kola Tembien, Abergele, Rama, Atsbi y las montañas de Zalambessa, donde el Ejército renovó su ofensiva en diciembre'}),
    (tigray_occ, {'faccion': 'amhara', 'nota': 'Tigray Occidental (Welkait, Tsegede, Humera), bajo administración amhara desde 2020'}),
    (irob, {'faccion': 'eritrea', 'estado': 'disputada', 'nota': 'Irob, en la frontera: tropas eritreas'}),
    (fano, {'faccion': 'fano', 'estado': 'disputada', 'nota': 'Campo de Gondar, Gojam, Wollo, Wag Hemra y Shewa Norte; combates en diciembre en torno a Mersa (Wollo Norte) y cerca de la frontera sudanesa; el Ejército conserva las ciudades y las carreteras'}),
    (z(['West Wellega', 'Kelem Wellega', 'East Wellega', 'Horo Guduru']), {'faccion': 'ola', 'estado': 'disputada', 'nota': 'Las Wellega y Horo Guduru, en el oeste de Oromía'}),
    (z(['Guji']), {'faccion': 'ola', 'estado': 'disputada', 'nota': 'Guji, en el sur de Oromía'}),
], tolerancia=0.005, minimo_km2=5)
