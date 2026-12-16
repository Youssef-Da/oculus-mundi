from admin import *
yem = pais('YEM')
gob = lambda n: unidades('YEM', 'ADM1', [n])
def distritos(gobernacion, nombres):
    return unidades('YEM', 'ADM2', nombres, dentro_de=gob(gobernacion).buffer(0.01))
def resto_de(gobernacion, excepto):
    return distritos(gobernacion, [n for n in de_provincia('YEM', gobernacion) if n not in excepto])

frente = {  # distritos disputados por gobernación
    'Hajjah Governorate': ['Harad', 'Hayran'],
    'Al Hudaydah Governorate': ['At Tuhayta', 'Ad Durayhimi'],
    "Ta'izz Governorate": ['Maqbanah', 'Jabal Habashi', 'Hayfan'],
    "Ad Dali' Governorate": ["Qa'tabah", 'Jahaf'],
    "Al Bayda' Governorate": ["As Sawma'ah", 'Az Zahir'],
    "Ma'rib Governorate": ['Sirwah', 'Raghwan', 'Al Jubah', 'Jabal Murad'],
    'Al Jawf Governorate': ["Khab wa Ash Sha'f"],
}
gobierno = {  # distritos en manos del Gobierno dentro de gobernaciones hutíes
    'Hajjah Governorate': ['Midi'],
    'Al Hudaydah Governorate': ['Al Khukhah', 'Hays'],
    "Al Bayda' Governorate": ['Mukayras'],
    "Ma'rib Governorate": ["Ma'rib City", "Ma'rib", 'Harib'],
}
huties_enteras = ['Sanʿaʾ', 'Sanʿaʾ Governorate', 'Al Mahwit Governorate', "Sa'dah Governorate", "'Amran Governorate", 'Dhamar Governorate', 'Raymah Governorate', 'Ibb Governorate']
huties = [gob(g) for g in huties_enteras]
for g in ['Hajjah Governorate', 'Al Hudaydah Governorate', "Al Bayda' Governorate", "Ma'rib Governorate", 'Al Jawf Governorate']:
    huties.append(resto_de(g, frente.get(g, []) + gobierno.get(g, [])))
huties.append(distritos("Ta'izz Governorate", ["Shar'ab As Salam", "Shar'ab Ar Rawnah", "At Ta'iziyah", 'Mawiyah', 'Dimnat Khadir']))
huties.append(distritos("Ad Dali' Governorate", ['Juban', 'Damt', 'Al Husha']))
huties = unary_union(huties)
disputado = unary_union([distritos(g, ns) for g, ns in frente.items()]).difference(huties)
print('Yemen'); escribir(f'{REPO}/yemen.geojson', [
    (huties, {'faccion': 'hutis', 'nota': 'Saná, el noroeste, Al Hudaydah, Ibb, Dhamar, Al Bayda y Al Jawf'}),
    (disputado, {'faccion': 'hutis', 'estado': 'disputada', 'nota': 'Distritos del frente: Marib, Taiz, Ad Dali, Al Bayda, Hajjah y la costa oeste'}),
    (yem.difference(huties).difference(disputado), {'faccion': 'gobierno', 'nota': 'Adén, el sur, Marib, Hadramaut, Mahra y la costa de Moca'}),
], tolerancia=0.004, minimo_km2=2)
