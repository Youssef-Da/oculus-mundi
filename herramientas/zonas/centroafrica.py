"""Zonas de control: República Centroafricana (por subprefecturas, ADM2)."""
from admin import *
from shapely.geometry import box

A = lambda ns: unidades('CAF', 'ADM2', ns)
print('Centroáfrica'); escribir(f'{REPO}/centroafrica.geojson', [
    (A(['Zémio', 'Rafaï']), {'faccion': 'aakg', 'estado': 'disputada', 'nota': 'Zémio y Rafaï: combates con el Ejército en Zémio en enero de 2026 y ataque a Dembia en febrero; ataques a musulmanes peul'}),
    (A(['Obo', 'Djéma', 'Bambouti']), {'faccion': 'aakg', 'estado': 'disputada', 'nota': 'Obo, Mboki, Djéma y Bambouti: la AAKG tomó una posición del Ejército en Bambouti en diciembre de 2025 y embosca patrullas en los ejes de Obo'}),
    (A(['Birao', 'Ouanda-Djallé']), {'faccion': 'noreste', 'estado': 'disputada', 'nota': 'Vakaga: Birao y Am-Dafock, base logística de las RSF sudanesas, y ataques en el eje Bili-Bili–Am-Dafock'}),
    (A(['Ouadda']), {'faccion': 'noreste', 'estado': 'disputada', 'nota': 'Sam-Ouandja (Alto Kotto): FPRC, PRNC, RSF y restos del LRA; armas pesadas incautadas a un grupo del LRA en octubre de 2025'}),
    (A(['Koui', 'Bocaranga', 'Ngaoundaye', 'Paoua']), {'faccion': '3r', 'estado': 'disputada', 'nota': 'Lim-Pendé y zona de Yadé: elementos del 3R que no se han desarmado, con controles ilegales y secuestros'}),
], tolerancia=0.004, minimo_km2=5)
