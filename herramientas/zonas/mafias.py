import sys; sys.path.insert(0, '.')
from shapely.ops import unary_union
from osm import nominatim
from zonas_lib import escribir
from zonas_lib import REPO
U = lambda *qs: unary_union([nominatim(q)[1] for q in qs])
B = {'faccion': 'bandas', 'estado': 'disputada'}
z = lambda g, nota: (g, {**B, 'nota': nota})
zonas = {
    'marsella': [z(U(*[f'Marseille {n} Arrondissement' for n in ['3e', '13e', '14e', '15e', '16e']]), 'Barrios del norte: distritos 13.º a 16.º y Belle de Mai (3.º)')],
    'napoles': [z(U('Municipalità 7, Napoli', 'Municipalità 8, Napoli'), 'Norte: Secondigliano, Miano, Scampia, Piscinola y Chiaiano'),
                z(U('Municipalità 6, Napoli'), 'Este: Ponticelli, Barra y San Giovanni a Teduccio'),
                z(U('Municipalità 4, Napoli'), 'San Lorenzo, Vicaria y Poggioreale')],
    'suecia': [z(U('Rinkeby-Kista stadsdelsområde', 'Spånga-Tensta stadsdelsområde'), 'Estocolmo: Järva (Rinkeby, Tensta, Husby)'),
               z(U('Skärholmen stadsdelsområde'), 'Estocolmo: Skärholmen'),
               z(U('Nordost, Göteborg'), 'Gotemburgo: Nordost (Angered, Bergsjön)'),
               z(U('Öster, Malmö'), 'Malmö: Öster (Rosengård)')],
    'belgica': [z(U('Anderlecht', 'Molenbeek-Saint-Jean', 'Saint-Gilles, Bruxelles'), 'Bruselas: Anderlecht, Molenbeek y Saint-Gilles'),
                z(U('Borgerhout, Antwerpen', 'Deurne, Antwerpen'), 'Amberes: Borgerhout y Deurne')],
    'paisesbajos': [z(U('Nieuw-West, Amsterdam', 'Zuidoost, Amsterdam'), 'Ámsterdam: Nieuw-West y Zuidoost'),
                    z(U('Feijenoord, Rotterdam', 'Charlois, Rotterdam', 'Delfshaven, Rotterdam'), 'Róterdam: Feijenoord, Charlois y Delfshaven')],
    'costadelsol': [z(U('Marbella, Málaga', 'Estepona, Málaga', 'Mijas, Málaga', 'Fuengirola, Málaga', 'Benahavís, Málaga'), 'Costa del Sol: Marbella, Estepona, Benahavís, Mijas y Fuengirola'),
                    z(U('La Línea de la Concepción', 'Algeciras', 'San Roque, Cádiz', 'Los Barrios, Cádiz'), 'Campo de Gibraltar: La Línea, Algeciras, San Roque y Los Barrios'),
                    z(U('Sanlúcar de Barrameda', 'Barbate'), 'Narcolanchas: Sanlúcar (Guadalquivir) y Barbate')],
    'berlin': [z(U('Neukölln, Berlin', 'Kreuzberg, Berlin'), 'Neukölln y Kreuzberg'),
               z(U('Wedding, Berlin', 'Gesundbrunnen, Berlin', 'Moabit, Berlin'), 'Wedding, Gesundbrunnen y Moabit')],
    'dublin': [z(U('Dublin 1'), 'Dublín 1: centro norte, territorio de los Hutch'),
               z(U('Dublin 8', 'Dublin 12'), 'Dublín 8 y 12: Crumlin y Drimnagh, origen de los Kinahan')],
    'balcanes': [z(U('Opština Kotor', 'Opština Tivat', 'Budva, Crna Gora'), 'Montenegro: bahía de Kotor y Budva, cuna de los clanes Škaljari y Kavač'),
                 z(U('Novi Beograd', 'Zemun'), 'Belgrado: Novi Beograd y Zemun')],
}
for cid, zs in zonas.items():
    print(cid); escribir(f'{REPO}/{cid}.geojson', zs, tolerancia=0.0004, minimo_km2=0.05)
