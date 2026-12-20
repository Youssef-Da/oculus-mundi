"""Zonas de control: Haití."""
from admin import *
from shapely.geometry import box

print('Haití'); escribir(f'{REPO}/haiti.geojson', [
    (unidades('HTI', 'ADM3', ['Port au Prince', 'Delmas', 'Carrefour', 'Cite Soleil', 'Tabarre', 'Croix des Bouquets', 'Gressier', 'Kenscoff', 'Cabaret', 'Arcahaie', 'Thomazeau', 'Ganthier']),
     {'faccion': 'bandas', 'estado': 'disputada', 'nota': 'Puerto Príncipe y su área: Cité Soleil, Delmas, Carrefour, Croix-des-Bouquets, Cabaret…'}),
    (unidades('HTI', 'ADM3', ['Mirebalais', "Saut d'Eau"]), {'faccion': 'bandas', 'estado': 'disputada', 'nota': 'Mirebalais y Saut-d\'Eau, en el Centro'}),
    (unidades('HTI', 'ADM3', ["Petite Riviere de l'Artibonite", 'Verrettes']), {'faccion': 'bandas', 'estado': 'disputada', 'nota': 'Bajo Artibonito: Petite-Rivière y Verrettes'}),
], tolerancia=0.002, minimo_km2=0.2)
