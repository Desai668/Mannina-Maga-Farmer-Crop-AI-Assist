"""Karnataka price archive and an explicitly separate teaching series."""
import csv, math, os, random, sqlite3, sys
from datetime import date, datetime, timedelta, timezone
from statistics import median, mean
from pathlib import Path
import requests

PATH = Path(os.getenv('DATA_DIR', Path(__file__).parent)) / 'markets.sqlite'
API = 'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070'
DAY = timedelta(days=1)

def today():
    return datetime.now(timezone(timedelta(hours=5, minutes=30))).date()

from contextlib import contextmanager

@contextmanager
def db():
    con = sqlite3.connect(PATH, timeout=10)
    con.execute('CREATE TABLE IF NOT EXISTS prices(series TEXT, day TEXT, low REAL, modal REAL, high REAL, PRIMARY KEY(series,day))')
    try:
        with con:
            yield con
    finally:
        con.close()

def ingest(rows):
    batch = []
    for r in rows:
        r = {k.lower().strip():str(v).strip() for k,v in r.items() if k}
        if r.get('state','').lower() != 'karnataka': continue
        try:
            raw = r['arrival_date'].split(' ')[0]
            d = datetime.strptime(raw,'%d/%m/%Y').date() if '/' in raw else date.fromisoformat(raw)
            values = [float(r[k]) for k in ('min_price','modal_price','max_price')]
            if not 0 < values[0] <= values[1] <= values[2] < 1e8 or d>today(): continue
            key = ' · '.join(r.get(k) or '—' for k in ('commodity','district','market','variety','grade'))
            if r.get('commodity') and r.get('market'): batch.append((key,d.isoformat(),*values))
        except (KeyError,ValueError): continue
    with db() as con:
        con.executemany('INSERT OR REPLACE INTO prices VALUES(?,?,?,?,?)',batch)
    return len(batch)

def sync():
    key = os.getenv('DATA_GOV_IN_KEY')
    if not key: raise ValueError('Set DATA_GOV_IN_KEY or import a CSV.')
    total = 0
    for i in range(50):
        r = requests.get(API,params={'api-key':key,'format':'json','filters[state]':'Karnataka','limit':500,'offset':i*500},timeout=15)
        r.raise_for_status()
        payload = r.json()
        rows = payload['records']
        total += ingest(rows)
        if len(rows)<500 or (i+1)*500>=int(payload.get('total',999999)): break
    if not total: raise ValueError('No valid records. Check API access and field names.')
    return total

def choices():
    with db() as con:
        return [r[0] for r in con.execute('SELECT DISTINCT series FROM prices ORDER BY series')]

# Stable keys retain existing saved plans. All price differences are fictional.
DEMO_MARKETS = {
    'demo1':'Haveri', 'demo3':'Gadag', 'demo2':'Davangere',
    'demo4':'Hubballi', 'demo5':'Bijapur', 'demo6':'Bengaluru',
    'demo7':'Mandya', 'demo8':'Shivamogga', 'demo9':'Chikkamagalur',
}

def series(key,crop):
    if key not in DEMO_MARKETS:
        with db() as con:
            return [(date.fromisoformat(d),a,m,b) for d,a,m,b in con.execute('SELECT day,low,modal,high FROM prices WHERE series=? ORDER BY day',(key,))]
    rng = random.Random(key+crop)
    base = dict(Rice=2700,Wheat=2400,Maize=2100,Cotton=7100,Soybean=4300,Groundnut=5800,Sugarcane=340,Jowar=3200,Bajra=2400,Ragi=3900,Sunflower=5400,Onion=1600,Tomato=1400).get(crop,6200)
    phase = int(key[4:]) * 0.9
    records=[]
    for i in range(365*8,-1,-1):
        d = today()-i*DAY
        if d.weekday()==6: continue
        t=d.toordinal()
        local = 0 if key=='demo1' else .05 if key=='demo2' else .07*math.sin(t/37+phase)+.04*math.cos(t/93+phase)
        p=round(base*(1-.00005*i+.14*math.sin(t/58.13)+.046*math.sin(t/7)+rng.uniform(-.035,.035)+local))
        records.append((d,round(.91*p),p,round(1.08*p)))
    return records

def forecast(rows,start,end):
    # Recreate a forecast at past cutoffs, using only information available then.
    data={r[0]:r[2] for r in rows}
    horizon=(start-today()).days
    if not data or horizon<1 or horizon>730 or (today()-max(data)).days>30: return None
    def typical(a,b,minimum=3):
        vals=[data[x] for i in range((b-a).days+1) if (x:=a+i*DAY) in data]
        return median(vals) if len(vals)>=minimum else None
    def estimate(a,b):
        cutoff=a-horizon*DAY
        recent=typical(cutoff-29*DAY,cutoff,8)
        ratios=[]
        for years in range(1,8):
            shift=round(365.2425*years)*DAY
            if b-shift>=cutoff: continue
            past=typical(cutoff-shift-29*DAY,cutoff-shift,8)
            target=typical(a-shift,b-shift, min(3,(b-a).days+1))
            if past and target: ratios.append(target/past)
        if recent and len(ratios)>=2: return recent*median(ratios)
    point=estimate(start,end)
    if not point: return None
    errors=[]
    for yr in range(1,8):
        shift=round(365.2425*yr)*DAY
        a,b=start-shift,end-shift
        if b>=today(): continue
        pred=estimate(a,b)
        actual=typical(a,b,min(3,(b-a).days+1))
        if pred and actual: errors.append(abs(actual-pred))
    if len(errors)<2: return None
    width=max(errors)
    return dict(price=round(point),low=max(0,round(point-width)),high=round(point+width),mae=round(mean(errors)),tests=len(errors))

if __name__=='__main__':
    try:
        if len(sys.argv)>1:
            with open(sys.argv[1],encoding='utf-8-sig') as f: n=ingest(csv.DictReader(f))
        else: n=sync()
        print('Records accepted:',n)
    except (requests.RequestException,KeyError,ValueError,OSError):
        sys.exit('Import failed. Check the file, API key, network and resource schema. Existing data retained.')


def daily_worker():
    """Local app only. Recheck at most once each IST day after a good sync."""
    import time
    marker = PATH.with_suffix('.last_sync')
    while True:
        try:
            if not marker.exists() or marker.read_text().strip()!=str(today()):
                n=sync()
                marker.write_text(str(today()))
                print('Daily market rows accepted:',n,flush=True)
        except (requests.RequestException,ValueError,KeyError,OSError,sqlite3.Error):
            print('Daily price sync failed. Check API access. Showing archived records only.',flush=True)
        time.sleep(3600)
