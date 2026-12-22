#!/usr/bin/env python3
"""Builds src/lib/fixtures/year-in-air-2026.json for /year-in-air-2026.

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
        per = collections.defaultdict(list)
        for k, v in clean(h).items():
            per[k[:10]].append(v)
        day_means = plausible({d: statistics.fmean(v) for d, v in per.items() if len(v) >= 16 and d <= last})
        # a monitor that hardly moves all year is broken, however small its hourly wobble
        if len(day_means) < 2 or statistics.pstdev(day_means.values()) < 0.1 * statistics.fmean(day_means.values()):
            continue
        for d, v in day_means.items():
            days[c][d].append(v)
            stations[c].add(i)

    cities = []
    for c, by_day in days.items():
        d = {k: statistics.fmean(v) for k, v in by_day.items()}
        months = collections.defaultdict(list)
        for k, v in d.items():
            months[int(k[5:7])].append(v)
        if len(d) < 220 or any(len(months[m]) < (8 if n > 20 else 5) for m, n in span.items()):
            continue
        mean = {m: statistics.fmean(months[m]) for m in span}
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
