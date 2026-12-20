from admin import *
yem = pais('YEM')
gob = lambda n: unidades('YEM', 'ADM1', [n])
def distritos(gobernacion, nombres):
    return unidades('YEM', 'ADM2', nombres, dentro_de=gob(gobernacion).buffer(0.01))
def resto_de(gobernacion, excepto):
    return distritos(gobernacion, [n for n in de_provincia('YEM', gobernacion) if n not in excepto])

# Diciembre de 2026: en septiembre los hutíes tomaron Hays y Al Khokha (toda Al Hudaydah), Moca y Dhubab;
# la contraofensiva «Amanecer de Yemen» del Gobierno (desde el 5 de octubre) reclama Moca, Dhubab y
# alturas de Hayfan y Al Wazi'iyah sin confirmación independiente (Al Jazeera, 6 y 20 oct y 9 nov 2026).
# La ciudad de Taiz sigue en manos del Gobierno, cercada desde principios de octubre; en diciembre los hutíes
# estrechan el cerco en el control de Al-Hunjar y se combate alrededor del Jabal Sabr (Al Jazeera, 17 dic 2026).
frente = {  # distritos disputados por gobernación
    'Hajjah Governorate': ['Harad', 'Hayran'],
    "Ta'izz Governorate": ['Al Makha', 'Dhubab', "Al Wazi'yah", 'Jabal Habashi', 'Hayfan', 'Sabir Al Mawadim'],
    'Lahij Governorate': ['Al Maqatirah', 'Al Madaribah Wa Al Aarah'],
    "Ad Dali' Governorate": ["Qa'tabah", 'Jahaf'],
    "Al Bayda' Governorate": ["As Sawma'ah", 'Az Zahir'],
    "Ma'rib Governorate": ['Sirwah', 'Raghwan', 'Al Jubah', 'Jabal Murad'],
    'Al Jawf Governorate': ["Khab wa Ash Sha'f"],
}
gobierno = {  # distritos en manos del Gobierno dentro de gobernaciones hutíes
    'Hajjah Governorate': ['Midi'],
    "Al Bayda' Governorate": ['Mukayras'],
    "Ma'rib Governorate": ["Ma'rib City", "Ma'rib", 'Harib'],
}
huties_enteras = ['Sanʿaʾ', 'Sanʿaʾ Governorate', 'Al Mahwit Governorate', "Sa'dah Governorate", "'Amran Governorate", 'Dhamar Governorate', 'Raymah Governorate', 'Ibb Governorate']
huties = [gob(g) for g in huties_enteras]
for g in ['Hajjah Governorate', 'Al Hudaydah Governorate', "Al Bayda' Governorate", "Ma'rib Governorate", 'Al Jawf Governorate']:
    huties.append(resto_de(g, frente.get(g, []) + gobierno.get(g, [])))
huties.append(distritos("Ta'izz Governorate", ["Shar'ab As Salam", "Shar'ab Ar Rawnah", "At Ta'iziyah", 'Mawiyah', 'Dimnat Khadir', "Mawza'", 'Maqbanah']))
huties.append(distritos("Ad Dali' Governorate", ['Juban', 'Damt', 'Al Husha']))
huties = unary_union(huties)
disputado = unary_union([distritos(g, ns) for g, ns in frente.items()]).difference(huties)
taiz = distritos("Ta'izz Governorate", ['Al Qahirah', 'Al Mudhaffar', 'Salah'])
print('Yemen'); escribir(f'{REPO}/yemen.geojson', [
    (huties, {'faccion': 'hutis', 'nota': 'Saná, el noroeste, toda Al Hudaydah, Ibb, Dhamar, Al Bayda, Al Jawf y el oeste de Taiz'}),
    (disputado, {'faccion': 'hutis', 'estado': 'disputada', 'nota': 'Distritos del frente: Moca, Dhubab y Bab el-Mandeb, el oeste de Taiz y el Jabal Sabr, el oeste de Lahij, Marib, Ad Dali, Al Bayda y Hajjah'}),
    (taiz, {'faccion': 'gobierno', 'nota': 'Ciudad de Taiz, en manos del Gobierno y cercada por los hutíes desde octubre de 2026 (control de Al-Hunjar)'}),
    (yem.difference(huties).difference(disputado).difference(taiz), {'faccion': 'gobierno', 'nota': 'Adén, el sur, Marib, Hadramaut, Mahra y Socotra'}),
], tolerancia=0.004, minimo_km2=2)
