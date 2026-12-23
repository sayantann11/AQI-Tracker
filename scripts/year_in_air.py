#!/usr/bin/env python3
"""Builds src/lib/fixtures/year-in-air-2026.json for /year-in-air-2026, station-year-2026.json for the Delhi NCR
station pages and city-hours-2026.json for /what-time-is-aqi-lowest and the city pages.

Source: PM2.5 readings of India's official CPCB-network stations for 2026, as archived by OpenAQ
(public bucket openaq-data-archive, no key needed).

  pip install aiohttp
  python3 scripts/year_in_air.py download /tmp/year   # about 7 minutes, 170k small files
  python3 scripts/year_in_air.py build /tmp/year 2026-12-31

`build` takes the last day to include. Rules:
  - an hour is the mean of the station's readings in it; impossible values and values frozen for 24 h or more are dropped
  - a station-day needs 16 hours; one-day jumps to over 5 times the usual level are dropped as faults, except at Diwali
  - a city-day is the mean of its station-days
  - a city needs 220 days and at least 8 days in every full month, or it is left out
  - the period average is the calendar-weighted mean of the monthly means, so days missing from the archive
    do not make winter count for less
"""
import asyncio, collections, csv, datetime as dt, gzip, io, json, os, re, statistics, sys, urllib.parse

BUCKET = "https://openaq-data-archive.s3.amazonaws.com"
YEAR = 2026
AGENCY = re.compile(r"-\s*(?:[A-Za-z .]*PCB|DPCC|CPCC|PPCC|IITM|IMD|BMC|MHUA|APPCB|Nexteng Enviro|NTPC\w*|[A-Za-z ]*Cements?|IPCA Lab|ISRO|SAFAR)\s*(?:-\d+)?$", re.I)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "lib", "fixtures")


async def fetch(s, url, raw=False):
    import aiohttp
    for attempt in range(5):
        try:
            async with s.get(url, timeout=aiohttp.ClientTimeout(total=40)) as r:
                if r.status == 404:
                    return None
                if r.status != 200:
                    raise RuntimeError(r.status)
                return await (r.read() if raw else r.text())
        except Exception:
            await asyncio.sleep(1 + attempt)
    raise RuntimeError(f"gave up on {url}")


def rows(blob):
    return csv.DictReader(io.StringIO(gzip.decompress(blob).decode("utf8", "replace")))


async def download(out):
    import aiohttp
    os.makedirs(out, exist_ok=True)
    async with aiohttp.ClientSession(trust_env=True, connector=aiohttp.TCPConnector(limit=200)) as s:
        sem = asyncio.Semaphore(200)

        async def get(url, raw=False):
            async with sem:
                return await fetch(s, url, raw)

        async def ids(prefix):
            found, token = [], None
            while True:
                url = f"{BUCKET}/?list-type=2&prefix=records/csv.gz/locationid={prefix}&delimiter=/"
                if token:
                    url += "&continuation-token=" + urllib.parse.quote(token, safe="")
                page = await get(url)
                found += re.findall(r"locationid=(\d+)/</Prefix>", page)
                m = re.search(r"<NextContinuationToken>([^<]+)", page)
                if not m:
                    return found
                token = m[1]

        locations = {}

        async def describe(i):
            page = await get(f"{BUCKET}/?list-type=2&prefix=records/csv.gz/locationid={i}/year={YEAR}/&max-keys=1")
            m = re.search(r"<Key>([^<]+)", page or "")
            if not m:
                return
            first = next(rows(await get(f"{BUCKET}/{m[1]}", True)), None)
            if first and first["datetime"].endswith("+05:30") and AGENCY.search(first["location"].strip()):
                locations[i] = dict(name=first["location"], lat=float(first["lat"]), lon=float(first["lon"]))

        every = sorted({i for part in await asyncio.gather(*[ids(d) for d in "123456789"]) for i in part}, key=int)
        await asyncio.gather(*[describe(i) for i in every])
        json.dump(locations, open(f"{out}/locs.json", "w"))
        print(len(every), "locations,", len(locations), "official Indian stations")
        hours = {}

        async def station(i):
            page = await get(f"{BUCKET}/?list-type=2&prefix=records/csv.gz/locationid={i}/year={YEAR}/&max-keys=1000")
            acc = collections.defaultdict(list)

            async def day(key):
                for r in rows(await get(f"{BUCKET}/{key}", True)):
                    if r["parameter"] != "pm25":
                        continue
                    # timestamps mark the end of the period, so 00:00 belongs to the day before
                    t = dt.datetime.fromisoformat(r["datetime"]) - dt.timedelta(seconds=1)
                    acc[t.strftime("%Y-%m-%dT%H")].append(float(r["value"]))

            await asyncio.gather(*[day(k) for k in re.findall(r"<Key>([^<]+)", page or "")])
            hours[i] = {k: round(sum(v) / len(v), 1) for k, v in acc.items()}

        todo = list(locations)
        for a in range(0, len(todo), 40):
            await asyncio.gather(*[station(i) for i in todo[a : a + 40]])
            print(min(a + 40, len(todo)), "stations", flush=True)
        json.dump(hours, open(f"{out}/hours.json", "w"))


def norm(s):
    return re.sub("[^a-z]", "", s.lower())


def registry():
    """[(key, feed name, display name, state, lat, lng)] from the site's own city files."""
    cities = []
    for key, name, state, lat, lng in re.findall(
        r"\['([^']+)', '([^']+)', '([^']+)', ([\d.]+), ([\d.]+)\]", open(f"{ROOT}/india-cities.ts").read()
    ):
        cities.append((key, name, name + (" (Bihar)" if key.endswith("-bihar") else ""), state, float(lat), float(lng)))
    other = open(f"{ROOT}/other-cities.ts").read()
    for key, name, state, lat, lng in re.findall(
        r"key: '([^']+)',\s*name: '([^']+)',\s*state: '([^']+)',\s*feedNames: [^\n]*\n\s*latitude: ([\d.]+),\s*longitude: ([\d.]+)", other
    ):
        cities.append((key, name, name, state, float(lat), float(lng)))
    cities += [
        ("delhi", "Delhi", "Delhi", "Delhi", 28.61, 77.21),
        ("noida", "Noida", "Noida", "Uttar Pradesh", 28.54, 77.39),
        ("gurugram", "Gurugram", "Gurugram", "Haryana", 28.46, 77.03),
        ("ghaziabad", "Ghaziabad", "Ghaziabad", "Uttar Pradesh", 28.67, 77.45),
        ("faridabad", "Faridabad", "Faridabad", "Haryana", 28.41, 77.32),
    ]
    return cities


# The archive spells some cities differently from the live feed
SPELLING = {"newdelhi": "delhi", "bangalore": "bengaluru", "kalaburgi": "kalaburagi", "tirupathi": "tirupati",
            "virar": "vasaivirar", "vasai": "vasaivirar", "sitamardhi": "sitamarhi"}


def city_of(loc, by_name):
    name = re.sub(r"-\d+$", "", loc["name"].strip()).strip()
    name = AGENCY.sub("", name).strip()
    parts = [p for p in name.split(",") if p.strip() and p.strip() not in ("UP",)]
    word = norm(parts[-1]) if len(parts) > 1 else norm(name)
    hits = by_name.get(SPELLING.get(word, word), [])
    if not hits:
        return None
    best = min(hits, key=lambda c: (c[4] - loc["lat"]) ** 2 + (c[5] - loc["lon"]) ** 2)
    return best if abs(best[4] - loc["lat"]) < 1 and abs(best[5] - loc["lon"]) < 1 else None


def clean(hours):
    """Drops impossible values and runs of 24 or more identical hours (a frozen sensor)."""
    out, run = {}, []

    def flush():
        if len(run) < 24:
            out.update({k: hours[k] for k in run})

    for k in sorted(hours):
        if not 0 < hours[k] < 900:
            continue
        if run and hours[run[-1]] != hours[k]:
            flush()
            run = []
        run.append(k)
    flush()
    return out


DIWALI = {f"{YEAR}-11-{d:02d}" for d in range(7, 12)}  # 8 Nov 2026; real one-day jumps


def plausible(day_means):
    """Drops station-days under 3 µg/m³ or more than five times that station's usual level that fortnight."""
    out = {}
    for d, v in day_means.items():
        t = dt.date.fromisoformat(d)
        around = [day_means[k] for n in range(-7, 8) if n and (k := (t + dt.timedelta(n)).isoformat()) in day_means]
        jump = len(around) >= 4 and v > 100 and v > 5 * statistics.median(around) and d not in DIWALI
        if v >= 3 and not jump:
            out[d] = v
    return out


def station_days(hours, last):
    """Daily means of one station's cleaned hours, or nothing if its monitor looks broken."""
    per = collections.defaultdict(list)
    for k, v in hours.items():
        per[k[:10]].append(v)
    day_means = plausible({d: statistics.fmean(v) for d, v in per.items() if len(v) >= 16 and d <= last})
    # a monitor that hardly moves all year is broken, however small its hourly wobble
    if len(day_means) < 2 or statistics.pstdev(day_means.values()) < 0.1 * statistics.fmean(day_means.values()):
        return {}
    return day_means


def month_means(day_values, span):
    """Mean of each month with enough days to trust."""
    months = collections.defaultdict(list)
    for k, v in day_values.items():
        months[int(k[5:7])].append(v)
    return {m: statistics.fmean(months[m]) for m, n in span.items() if len(months[m]) >= (8 if n > 20 else 5)}


def by_month(day_values, span):
    """Mean per month, or None when the year is not covered."""
    mean = month_means(day_values, span)
    return mean if len(day_values) >= 220 and len(mean) == len(span) else None


# Station pages on the site -> OpenAQ location. The archive has no 2026 readings for Faridabad Sector 16A, Dasna,
# New Tehsil in Loni, Gaur Yamuna City, Ghodi Bachheda and Noida Sector 143.
STATION_PAGES = {
    "delhi-anand-vihar": 235, "delhi-dwarka-sec8": 6931, "delhi-rohini-sec16": 10831, "delhi-ito": 5613,
    "delhi-ashok-vihar": 8917, "delhi-bawana": 8472, "delhi-mandir-marg": 6358, "delhi-punjabi-bagh": 50,
    "delhi-rk-puram": 17, "delhi-jahangirpuri": 8235, "delhi-okhla-ph2": 8239, "delhi-sonia-vihar": 8475,
    "delhi-patparganj": 6960, "delhi-vivek-vihar": 6938, "delhi-wazirpur": 8915, "delhi-jln-stadium": 6957,
    "delhi-dilshad-garden": 6359, "delhi-burari": 5541, "noida-sec62": 5616, "noida-sec125": 5598,
    "noida-sec1": 6980, "gr-noida-kp3": 6978, "gr-noida-kp5": 6986, "gurugram-vikas-sadan": 301,
    "gurugram-sec51": 10825, "gurugram-teri-gram": 10900, "gurugram-gwal-pahari": 10921,
    "faridabad-sec30": 10820, "faridabad-sec11": 10908, "ghaziabad-vasundhara": 5665,
    "ghaziabad-indirapuram": 6924, "ghaziabad-sanjay-nagar": 10919, "ghaziabad-loni": 7005,
    "station-delhi-alipur": 6932, "station-delhi-aya-nagar": 5570, "station-delhi-badarpur": 6551422,
    "station-delhi-burari": 6551430, "station-delhi-chandni-chowk": 11603, "station-delhi-chhawla": 6551457,
    "station-delhi-commonwealth-sports-complex": 6254665, "station-delhi-crri-mathura-road": 5627,
    "station-delhi-cantonment-area": 6257818, "station-delhi-dtu": 5626,
    "station-delhi-dr-karni-singh-shooting-range": 6934, "station-delhi-ghoga": 6551518,
    "station-delhi-ghummanhera": 6551494, "station-delhi-igi-airport-t3": 5650, "station-delhi-ignou-maidan-garhi": 6254666,
    "station-delhi-iit-delhi": 6148686, "station-delhi-imd-lodhi-road": 5634, "station-delhi-jharoda-kalan": 6551493,
    "station-delhi-jnu": 6254663, "station-delhi-karala": 6551495, "station-delhi-lodhi-road": 11607,
    "station-delhi-maidan-garhi": 6551492, "station-delhi-major-dhyan-chand-national-stadium": 6929,
    "station-delhi-mundka": 10486, "station-delhi-najafgarh": 10488, "station-delhi-nangloi": 6551496,
    "station-delhi-narela": 10485, "station-delhi-nehru-nagar": 8365, "station-delhi-nih-narela": 6551499,
    "station-delhi-north-campus": 5610, "station-delhi-nsit-dwarka": 5622, "station-delhi-nsut-jaffarpur": 6254664,
    "station-delhi-pusa": 6356, "station-delhi-pusa-iitm": 5404, "station-delhi-shadipur": 5630,
    "station-delhi-sirifort": 5586, "station-delhi-sri-aurobindo-marg": 10484, "station-delhi-talkatora-garden": 6254594,
    "station-delhi-tikri-kalan": 6551517, "station-delhi-uttam-nagar": 6551504, "station-delhi-vasundhara-enclave": 6551431,
    "station-noida-sector-39": 6551684, "station-noida-sector-110": 6551689, "station-noida-sector-116": 6988,
    "station-noida-sector-150": 6551690, "station-greater-noida-rauni": 6552141,
    "station-greater-noida-shiv-nadar-university": 6551866, "station-faridabad-new-industrial-town": 10920,
    "station-ghaziabad-govindpuram": 6311324, "station-ghaziabad-ved-vihar-loni": 6299678,
    "station-ghaziabad-wave-city": 6458520,
}
NCR = re.compile(r"Delhi|Noida|Gurugram|Faridabad|Ghaziabad")
WINTER = ("01", "02", "11", "12")
# Smog rises and falls together across the region (typical station: 0.94). Below this a monitor is telling another story.
IN_STEP = 0.75


def in_step(days, region):
    """Correlation of a station's daily PM2.5 with the median of all Delhi NCR stations."""
    shared = [d for d in days if d in region]
    return statistics.correlation([days[d] for d in shared], [region[d] for d in shared]) if len(shared) > 30 else 0


def build_stations(src, last):
    """Same rules as `build`, one station at a time.

    Stations out of step with the region get no rank. A monitor without a full year, most often because it is new,
    gets a shorter record: its own average with that of a typical Delhi NCR monitor on the same days, the months it
    covered, and the hours of a winter day once it has 20 winter days.
    """
    locs, hours = json.load(open(f"{src}/locs.json")), json.load(open(f"{src}/hours.json"))
    start, end = dt.date(YEAR, 1, 1), dt.date.fromisoformat(last)
    total = (end - start).days + 1
    span = collections.Counter((start + dt.timedelta(n)).month for n in range(total))
    page = {str(v): k for k, v in STATION_PAGES.items()}
    cleaned = {i: clean(h) for i, h in hours.items()
               if i in locs and NCR.search(locs[i]["name"]) and AGENCY.search(locs[i]["name"].strip())}
    daily = {i: station_days(h, last) for i, h in cleaned.items()}
    by_date = collections.defaultdict(list)
    for d in daily.values():
        for k, v in d.items():
            by_date[k].append(v)
    region = {k: statistics.median(v) for k, v in by_date.items() if len(v) >= 10}

    def record(i, d, mean):
        # winter hours only from days that count, so every hour rests on the same days
        clock = collections.defaultdict(list)
        for k, v in cleaned[i].items():
            if k[5:7] in WINTER and k[:10] in d:
                clock[int(k[11:])].append(v)
        worst, best = max(d, key=d.get), min(d, key=d.get)
        return dict(
            id=page.get(i), days=len(d), over=sum(v > 60 for v in d.values()),
            worst=[worst, round(d[worst])], best=[best, round(d[best])],
            months=[round(mean[m]) if m in mean else None for m in sorted(span)],
            winterHours=[round(statistics.fmean(clock[n])) for n in range(24)] if len(clock) == 24 else None,
        )

    full, part = [], []
    for i, d in daily.items():
        mean = by_month(d, span)
        if mean:
            avg = sum(mean[m] * n for m, n in span.items()) / total
            full.append((avg, in_step(d, region) >= IN_STEP, record(i, d, mean)))
        elif i in page and len(d) >= 14:
            r = record(i, d, month_means(d, span))
            winter = collections.Counter(k[5:7] for k in d if k[5:7] in WINTER)
            if sum(winter.values()) < 20:
                r["winterHours"] = None
            part.append(dict(
                r, avg=round(statistics.fmean(d.values()), 1), rank=None, since=min(d),
                typical=round(statistics.fmean(region[k] for k in d if k in region)),
                winterMonths=sorted(int(m) for m, n in winter.items() if n >= 5), steady=in_step(d, region) >= IN_STEP,
            ))
        elif i in page:
            print("too few readings:", page[i], len(d), "days")
    ranked = sorted((avg for avg, agrees, _ in full if agrees), reverse=True)
    out = [dict(f, avg=round(avg, 1), rank=ranked.index(avg) + 1 if agrees else None)
           for avg, agrees, f in sorted(full, key=lambda f: -f[0]) if f["id"]]
    out += sorted(part, key=lambda f: (f["since"], f["id"]))
    meta = dict(year=YEAR, start=start.isoformat(), end=last, totalDays=total, ranked=len(ranked))
    path = f"{ROOT}/station-year-{YEAR}.json"
    with open(path, "w") as f:
        f.write('{"meta":' + json.dumps(meta) + ',"stations":[\n' + ",\n".join(json.dumps(s, separators=(",", ":")) for s in out) + "\n]}\n")
    print(len(out), "station pages written,", len(part), "without a full year, ranked among", len(ranked))


SEASONS = {"winter": WINTER, "summer": ("03", "04", "05", "06"), "rain": ("07", "08", "09")}


def clock_shape(hours, days):
    """Mean PM2.5 at each hour of the day over `days`, or None when an hour has no readings."""
    clock = collections.defaultdict(list)
    for k, v in hours.items():
        if k[:10] in days:
            clock[int(k[11:])].append(v)
    return [statistics.fmean(clock[n]) for n in range(24)] if len(clock) == 24 else None


def build_hours(src, last):
    """PM2.5 by hour of the day in each season.

    One faulty monitor can bend a city's plain average, so each monitor is first compared only with its own mean.
    It counts if it has 40 days in the season and its odd and even days show the same daily pattern. The city's
    pattern is the median of its monitors, at the level of their average.
    """
    locs, hours = json.load(open(f"{src}/locs.json")), json.load(open(f"{src}/hours.json"))
    by_name = collections.defaultdict(list)
    for c in registry():
        by_name[norm(c[1])].append(c)
    city = collections.defaultdict(lambda: collections.defaultdict(list))
    used = set()
    for i, h in hours.items():
        c = city_of(locs[i], by_name) if i in locs and AGENCY.search(locs[i]["name"].strip()) else None
        if not c or not h:
            continue
        h = clean(h)
        valid = station_days(h, last)
        for season, months in SEASONS.items():
            days = sorted(d for d in valid if d[5:7] in months)
            if len(days) < 40:
                continue
            odd, even, every = (clock_shape(h, set(d)) for d in (days[::2], days[1::2], days))
            if not odd or not even or min(statistics.pstdev(odd), statistics.pstdev(even)) == 0:
                continue
            if statistics.correlation(odd, even) < 0.7:
                continue
            mean = statistics.fmean(every)
            city[c][season].append((mean, [v / mean for v in every]))
            if season == "winter":
                used.add(i)
    out = []
    for c, seasons in city.items():
        if not seasons["winter"]:
            continue
        row = dict(key=c[0], name=c[2], state=c[3], stations=len(seasons["winter"]))
        for season in SEASONS:
            if seasons[season]:
                level = statistics.fmean(m for m, _ in seasons[season])
                row[season] = [round(level * statistics.median(shape[n] for _, shape in seasons[season])) for n in range(24)]
        out.append(row)
    out.sort(key=lambda c: c["name"])
    meta = dict(year=YEAR, start=f"{YEAR}-01-01", end=last, stations=len(used))
    with open(f"{ROOT}/city-hours-{YEAR}.json", "w") as f:
        f.write('{"meta":' + json.dumps(meta) + ',"cities":[\n' + ",\n".join(json.dumps(c, ensure_ascii=False, separators=(",", ":")) for c in out) + "\n]}\n")
    print(len(out), "cities with hours of the day, from", len(used), "stations")


def build(src, last):
    locs, hours = json.load(open(f"{src}/locs.json")), json.load(open(f"{src}/hours.json"))
    by_name = collections.defaultdict(list)
    for c in registry():
        by_name[norm(c[1])].append(c)
    end = dt.date.fromisoformat(last)
    start = dt.date(YEAR, 1, 1)
    total = (end - start).days + 1
    span = collections.Counter((start + dt.timedelta(n)).month for n in range(total))

    days = collections.defaultdict(lambda: collections.defaultdict(list))
    stations = collections.defaultdict(set)
    for i, h in hours.items():
        c = city_of(locs[i], by_name) if i in locs and AGENCY.search(locs[i]["name"].strip()) else None
        if not c or not h:
            continue
        day_means = station_days(clean(h), last)
        if not day_means:
            continue
        for d, v in day_means.items():
            days[c][d].append(v)
            stations[c].add(i)

    cities = []
    for c, by_day in days.items():
        d = {k: statistics.fmean(v) for k, v in by_day.items()}
        mean = by_month(d, span)
        if not mean:
            continue
        avg = sum(mean[m] * n for m, n in span.items()) / total
        worst, best = max(d, key=d.get), min(d, key=d.get)
        cities.append(dict(
            key=c[0], name=c[2], state=c[3], stations=len(stations[c]), days=len(d), avg=round(avg, 1),
            over=sum(v > 60 for v in d.values()), who=sum(v > 15 for v in d.values()),
            worst=[worst, round(d[worst])], best=[best, round(d[best])],
            months=[round(mean[m]) for m in sorted(span)],
        ))
    cities.sort(key=lambda c: (-c["avg"], c["name"]))
    meta = dict(year=YEAR, start=start.isoformat(), end=last, totalDays=total, built=dt.date.today().isoformat())
    path = f"{ROOT}/year-in-air-{YEAR}.json"
    with open(path, "w") as f:
        f.write('{"meta":' + json.dumps(meta) + ',"cities":[\n' + ",\n".join(json.dumps(c, ensure_ascii=False, separators=(",", ":")) for c in cities) + "\n]}\n")
    print(len(cities), "cities written to", os.path.normpath(path))


if __name__ == "__main__":
    if sys.argv[1] == "download":
        asyncio.run(download(sys.argv[2]))
    else:
        build(sys.argv[2], sys.argv[3])
        build_stations(sys.argv[2], sys.argv[3])
        build_hours(sys.argv[2], sys.argv[3])
