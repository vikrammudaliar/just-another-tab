# Builds src/places.js from the GeoNames dumps (cities15000.zip, countryInfo.txt) in the folder given:
# python3 tools/places.py <folder> src/places.js
import sys, zipfile, io
src, out = sys.argv[1], sys.argv[2]
countries = {}
for line in open(src + '/countryInfo.txt', encoding='utf-8'):
    if line.startswith('#'): continue
    f = line.rstrip('\n').split('\t')
    if len(f) > 4: countries[f[0]] = f[4]
rows = []
with zipfile.ZipFile(src + '/cities15000.zip') as z:
    for line in io.TextIOWrapper(z.open('cities15000.txt'), encoding='utf-8'):
        f = line.rstrip('\n').split('\t')
        name, lat, lon, cc, pop = f[1], float(f[4]), float(f[5]), f[8], int(f[14] or 0)
        name = name.replace('|', ' ').replace('\\', ' ').replace('`', ' ').replace('$', ' ')
        rows.append((round(lat, 2), round(lon, 2), name, cc, pop))
rows.sort(key=lambda r: -r[4])
body = '\n'.join(f'{r[0]}|{r[1]}|{r[2]}|{r[3]}|{r[4] // 1000}' for r in rows)
cs = '\n'.join(f'{k}|{v}' for k, v in sorted(countries.items()))
with open(out, 'w', encoding='utf-8') as o:
    o.write('// Places for naming the spot "Use my location" finds, without asking any service: every town and city of 15,000 people\n')
    o.write('// or more, as lat|lon|name|country|thousands of people, largest first. From GeoNames (geonames.org), CC BY 4.0.\n')
    o.write('// Built by tools/places.py; loaded only when a location is named.\n')
    o.write('export const PLACES = `' + body + '`;\n')
    o.write('export const COUNTRIES = `' + cs + '`;\n')
print(len(rows), 'places')
