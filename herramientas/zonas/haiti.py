"""Zonas de control: Haití (diciembre de 2026).

Fuentes: NCTC de EE. UU. (Viv Ansanm controla más del 90 % de Puerto Príncipe); Al Jazeera, 11 dic 2026 (ofensiva de la
Fuerza de Supresión de Bandas en Carrefour); Global Initiative, sep 2026 (Gran Grif y Kokorat San Ras en el Artibonito:
Petite-Rivière, Dessalines, L'Estère; Kenscoff); NPR, 30 mar 2026.
"""
from admin import *
from shapely.geometry import box

C = lambda ns: unidades('HTI', 'ADM3', ns)
print('Haití'); escribir(f'{REPO}/haiti.geojson', [
    (C(['Port au Prince', 'Cite Soleil', 'Croix des Bouquets', 'Cabaret']),
     {'faccion': 'bandas', 'nota': 'Centro de Puerto Príncipe, Cité Soleil, Croix-des-Bouquets y Cabaret: dominio de Viv Ansanm, que controla más del 90 % de la capital'}),
    (C(['Delmas', 'Tabarre', 'Carrefour', 'Gressier', 'Kenscoff', 'Arcahaie', 'Thomazeau', 'Ganthier']),
     {'faccion': 'bandas', 'estado': 'disputada', 'nota': 'Delmas, Tabarre, Carrefour (ofensiva de la Fuerza de Supresión de Bandas en diciembre de 2026), Gressier, Kenscoff, Arcahaie, Thomazeau y Ganthier'}),
    (C(['Mirebalais', "Saut d'Eau"]), {'faccion': 'bandas', 'estado': 'disputada', 'nota': 'Mirebalais y Saut-d\'Eau, en el Centro, atacadas por las bandas en 2025'}),
    (C(["Petite Riviere de l'Artibonite", 'Verrettes', 'Dessalines', "L'Estere"]),
     {'faccion': 'bandas', 'estado': 'disputada', 'nota': 'Bajo Artibonito: Petite-Rivière, Dessalines (atacadas por Gran Grif en marzo de 2026), Verrettes y L\'Estère; Gran Grif y Kokorat San Ras dominan arrozales y carreteras'}),
], tolerancia=0.002, minimo_km2=0.2)
