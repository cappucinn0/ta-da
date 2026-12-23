import io,json,sqlite3
from urllib.parse import quote
from fastapi import FastAPI,HTTPException,Body,Query
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel,Field,FiniteFloat
import mido
from catalog import themes,read
from engine import features,grams,match

app = FastAPI()

def connect():
    db = sqlite3.connect('music.sqlite')
    db.row_factory = sqlite3.Row
    return db

def insert(db,title,artist,year,genre,notes,album='',art='',link='',seed=None):
    if not 4<=len(notes)<=20000:
        raise HTTPException(422,'Use a MIDI melody with 4 to 20,000 pitched onsets.')
    f = features(notes)
    link = link or 'https://www.youtube.com/results?search_query='+quote(title+' '+artist)
    key = db.execute('insert into songs values(null,?,?,?,?,?,?,?,?,?,?)',
                     (title,artist,year,genre,album,art,link,json.dumps(notes),json.dumps(f),seed)).lastrowid
    db.executemany('insert into grams values(?,?)',[(g,key) for g in grams(f)])
    return key

with connect() as db:
    db.executescript("""
    create table if not exists songs(id integer primary key,title,artist,year integer,genre,album,art,link,notes,f,seed unique);
    create table if not exists grams(g text,id integer,primary key(g,id));
    """)
    for i,(title,artist,year,genre,_) in enumerate(themes):
        if not db.execute('select id from songs where seed=?',(i,)).fetchone():
            insert(db,title,artist,year,genre,read(mido.MidiFile(f'midi/{i}.mid')),seed=i)
db.close()

@app.get('/api/songs')
def songs():
    with connect() as db:
        return [dict(r) for r in db.execute('select id,title,artist,year,genre,seed from songs order by id')]

@app.post('/api/upload')
def upload(title:str=Query(min_length=1,max_length=150),artist:str='Unknown',genre:str='Other',
           year:int=Query(None,ge=1,le=2100),album:str='',art:str='',link:str='',
           data:bytes=Body(media_type='application/octet-stream')):
    if len(data)>2000000 or any(x and not x.startswith('https://') for x in (art,link)):
        raise HTTPException(422,'Use HTTPS links and a file under 2 MB.')
    try:
        notes = read(mido.MidiFile(file=io.BytesIO(data)))
    except Exception:
        raise HTTPException(422,'Cannot read this MIDI file.')
    with connect() as db:
        return insert(db,title,artist,year,genre,notes,album,art,link)

class Melody(BaseModel):
    notes:list[tuple[int,FiniteFloat,FiniteFloat]] = Field(min_length=4,max_length=128)

@app.post('/api/search')
def search(m:Melody):
    if any(not 0<=p<=127 or not 0<=t<=3600 or not 0<d<=3600 or (i and t<=m.notes[i-1][1])
           for i,(p,t,d) in enumerate(m.notes)):
        raise HTTPException(422,'Expected increasing onsets.')
    q = features(m.notes)
    keys = list(grams(q))
    results = []
    with connect() as db:
        sql = 'select id from grams where g in ('+','.join('?'*len(keys))+') group by id order by sum(length(g)+1) desc limit 100'
        ids = [r[0] for r in db.execute(sql,keys)]
        if db.execute('select count(*) from songs').fetchone()[0]<=100:
            ids = [r[0] for r in db.execute('select id from songs')]
        for key in ids:
            song = dict(db.execute('select * from songs where id=?',(key,)).fetchone())
            score,a,b = match(q,json.loads(song.pop('f')))
            notes = json.loads(song.pop('notes'))
            if score>=62:
                results.append(dict(song,score=score,fragment=notes[a:b+1],offset=a))
    return sorted(results,key=lambda r:-r['score'])

app.mount('/',StaticFiles(directory='web',html=True),name='web')
