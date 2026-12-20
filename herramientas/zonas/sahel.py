"""Zonas de control: Sahel central (Malí, Burkina Faso, Níger, norte de Benín y Togo).

Malí por cercles (ADM2) y, donde la fuente nombra la localidad, por comunas (ADM3).
"""
from admin import *
from shapely.geometry import box

mli = lambda ns: unidades('MLI', 'ADM2', ns)
def com(cercle, ns):
    """Comunas de Malí (ADM3) dentro de un cercle: hay nombres repetidos entre cercles."""
    return unidades('MLI', 'ADM3', ns, dentro_de=mli([cercle]).buffer(0.01))

# Comunas que el JNIM o el FLA ocupan desde la ofensiva de abril de 2026.
tessit = com('Ansongo', ['Tessit'])
ber = com('Tombouctou', ['Ber'])
lere = com('Niafunke', ['Lere'])
anefif = com('Kidal', ['Anefif'])

centro = mli(['Bandiagara', 'Bankass', 'Djenne', 'Douentza', 'Koro', 'Mopti', 'Tenenkou', 'Youwarou'])
segou = mli(['Macina', 'Niono', 'San'])
tombuctu = mli(['Niafunke', 'Dire', 'Gourma-Rharous', 'Goundam']).difference(lere)
oeste = mli(['Nioro', 'Diema', 'Nara', 'Kolokani'])
bamako = mli(['Kati'])
sur = mli(['Bougouni'])

bfa = lambda ns: unidades('BFA', 'ADM2', ns)
ner = lambda ns: unidades('NER', 'ADM2', ns)

print('Sahel'); escribir(f'{REPO}/sahel.geojson', [
    # Malí: el norte
    (unary_union([mli(['Tessalit', 'Abeibara', 'Tin-Essako']), anefif]), {'faccion': 'fla', 'estado': 'disputada', 'nota': 'Tessalit, Aguelhok, Abeibara, Tin-Essako y Anéfis: el Ejército y el Africa Corps se retiraron en abril de 2026 y el FLA y el JNIM dominan el campo'}),
    (com('Kidal', ['Kidal']), {'faccion': 'fla', 'estado': 'disputada', 'nota': 'Kidal: el FLA la tomó en abril de 2026 y el Ejército volvió a entrar el 6 de octubre de 2026, sin combate; el FLA habla de retirada temporal'}),
    (unary_union([tessit, ber, lere]), {'faccion': 'jnim', 'nota': 'Tessit, Ber y Léré: el Ejército las dejó en abril de 2026 tras retiradas negociadas'}),
    (tombuctu, {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Tombuctú: Goundam (bloqueo del mercado de Tonka a finales de noviembre de 2026), Niafunké, Diré y Gourma-Rharous'}),
    # Malí: centro y oeste
    (centro, {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Centro de Malí: Mopti, Bandiagara, Douentza, Ténenkou (ataque de Dioura, sep 2026) y el delta interior'}),
    (segou, {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Ségou: Macina, Niono y San (ataques a campamentos en agosto de 2026)'}),
    (oeste, {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Oeste de Malí: Nioro, Diéma, Nara y Kolokani; bloqueo del combustible y de la carretera Bamako–Kayes'}),
    (bamako, {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Kati, alrededor de Bamako: el JNIM declaró el asedio de la capital en abril de 2026 y pone controles en las salidas (ataques a Kati y a la prisión de Kenieroba)'}),
    (sur, {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Bougouni: carretera Bamako–Sikasso, bajo bloqueo del JNIM en 2026'}),
    # Burkina Faso
    (bfa(['Soum', 'Oudalan', 'Seno', 'Yagha', 'Loroum']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Norte de Burkina: Djibo (Soum), cercada y bloqueada, y la región del Sahel'}),
    (bfa(['Gnagna', 'Gourma', 'Komonjdjari', 'Kompienga', 'Tapoa']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': "Este de Burkina: Diapaga (Tapoa), tomada unos días en 2025, y bloqueo del mercado de ganado de Fada N'Gourma"}),
    (bfa(['Bam', 'Sanmatenga', 'Namentenga']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Centro-Norte de Burkina: Bam, Sanmatenga y Namentenga'}),
    (bfa(['Kossi', 'Sourou', 'Mouhoun', 'Banwa', 'Nayala', 'Bale']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Oeste de Burkina: la Boucle du Mouhoun, junto a la frontera de Malí'}),
    # Níger
    (ner(['Téra', 'Torodi', 'Gothèye', 'Say']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Oeste de Tillabéri: Téra, Torodi, Gothèye y Say, en las fronteras de Burkina y Benín'}),
    (ner(['Ayérou', 'Banibangou', 'Ouallam', 'Abala', 'Bankilaré']), {'faccion': 'ei', 'estado': 'disputada', 'nota': 'Norte de Tillabéri: Banibangou e Inates (bases asaltadas en junio de 2026), Ouallam, Ayérou, Abala y Bankilaré'}),
    (ner(['Tillia', 'Tassara']), {'faccion': 'ei', 'estado': 'disputada', 'nota': 'Noroeste de Tahoua: Tillia y Tassara'}),
    # Malí: Ménaka y Gao
    (mli(['Menaka', 'Ansongo']).difference(tessit), {'faccion': 'ei', 'estado': 'disputada', 'nota': 'Ménaka y Ansongo: el Ejército conserva Ménaka; el EI ocupó Labbezanga, en la frontera de Níger, en abril de 2026'}),
    # Golfo de Guinea
    (unidades('BEN', 'ADM2', ['Karimama', 'Malanville', 'Banikoara']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Alibori (Benín): parque W, el departamento más golpeado (Kofouno, marzo de 2026)'}),
    (unidades('BEN', 'ADM2', ['Kerou', 'Tanguieta', 'Materi']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Atacora (Benín): parque de Pendjari (ataque al antiguo Pendjari Lodge, marzo de 2026)'}),
    (unidades('TGO', 'ADM2', ['Kpendjal']), {'faccion': 'jnim', 'estado': 'disputada', 'nota': 'Kpendjal, en las Sabanas de Togo'}),
], tolerancia=0.005, minimo_km2=5)
