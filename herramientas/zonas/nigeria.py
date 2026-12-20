"""Zonas de control: Nigeria (por áreas de gobierno local, ADM2)."""
from admin import *
from shapely.geometry import box

L = lambda est, ns: unidades('NGA', 'ADM2', ns, dentro_de=unidades('NGA', 'ADM1', [est]).buffer(0.01))
bandidos = unary_union([unidades('NGA', 'ADM1', ['Zamfara']),
    L('Katsina', ['Faskari', 'Sabuwa', 'Dandume', 'Kankara', 'Dan Musa', 'Safana', 'Batsari', 'Jibia', 'Bakori', 'Funtua', 'Dutsin Ma', 'Matazu', 'Musawa']),
    L('Sokoto', ['Sabon Birni', 'Isa', 'Goronyo', 'Rabah', 'Wurno']),
    L('Kaduna', ['Birnin Gwari', 'Giwa', 'Kajuru', 'Chikun']),
    L('Niger', ['Shiroro', 'Rafi', 'Mariga', 'Munya', 'Mashegu', 'Rijau', 'Magama'])])
print('Nigeria'); escribir(f'{REPO}/nigeria.geojson', [
    (L('Borno', ['Abadam', 'Mobbar', 'Kukawa', 'Guzamala', 'Monguno', 'Marte']), {'faccion': 'iswap', 'estado': 'disputada', 'nota': 'Lago Chad y norte de Borno: Abadam, Mobbar, Kukawa, Guzamala, Monguno y Marte; las islas del lago son del ISWAP y de la facción de Bakura (JAS)'}),
    (L('Borno', ['Ngala', 'Kala Balge']), {'faccion': 'iswap', 'estado': 'disputada', 'nota': 'Ngala y Kala-Balge: ataque a la base de Wulgo, 7 dic 2026'}),
    (unary_union([L('Borno', ['Damboa', 'Magumeri']), L('Yobe', ['Gujba', 'Gulani'])]), {'faccion': 'iswap', 'estado': 'disputada', 'nota': 'Damboa, Magumeri (Gajiganna), Gujba y Gulani: triángulo de Timbuktu y bosque de Alagarno; ataques del ISWAP el 30 nov–1 dic 2026'}),
    (L('Borno', ['Gwoza', 'Bama', 'Konduga', 'Askira Uba']), {'faccion': 'jas', 'estado': 'disputada', 'nota': 'Bosque de Sambisa y montes Mandara: Gwoza, Bama, Konduga y Askira-Uba (ataque a Payadana, dic 2026)'}),
    (bandidos, {'faccion': 'bandidos', 'estado': 'disputada', 'nota': 'Zamfara y zonas de Katsina, Sokoto, Kaduna y Níger'}),
    (unary_union([L('Sokoto', ['Tangaza', 'Gudu', 'Silame', 'Binji', 'Kebbe']), L('Kebbi', ['Arewa Dandi', 'Augie', 'Shanga'])]), {'faccion': 'lakurawa', 'estado': 'disputada', 'nota': 'Frontera con Níger: Tangaza, Gudu, Silame, Binji y Kebbe (operación del Ejército, ago 2026) en Sokoto; Arewa, Augie y Shanga (emboscada a soldados, mar 2026) en Kebbi'}),
    (unary_union([L('Niger', ['Borgu', 'Agwara']), L('Kwara', ['Baruten', 'Kaiama', 'Edu', 'Pategi']), L('Kebbi', ['Bagudu'])]), {'faccion': 'kainji', 'estado': 'disputada', 'nota': 'Corredor Borgu–Kainji: Borgu y Agwara (Níger), Kaiama (matanza de Woro, feb 2026), Baruten, Edu y Patigi (Kwara)'}),
], tolerancia=0.004)
