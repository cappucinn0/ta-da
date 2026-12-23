import asyncio
import json
from pathlib import Path
import sqlite3
import tempfile
import unittest
from unittest.mock import patch
import mido
import main
from catalog import read,themes
from engine import match,features


async def call(path,body=None,params='',mime='application/json'):
    messages=[]
    async def send(message):
        messages.append(message)
    async def receive():
        return dict(type='http.request',body=body or b'',more_body=False)
    await main.app(dict(type='http',method='POST' if body else 'GET',path=path,
                       query_string=params.encode(),headers=[(b'content-type',mime.encode())]),
                   receive,send)
    return messages[0]['status'],b''.join(m.get('body',b'') for m in messages)


class Tests(unittest.TestCase):
    def setUp(self):
        self.notes=read(mido.MidiFile('midi/0.mid'))

    def query(self,notes):
        status,data=asyncio.run(call('/api/search',json.dumps({'notes':notes}).encode()))
        self.assertEqual(status,200)
        return json.loads(data)

    def test_catalog(self):
        for i,theme in enumerate(themes):
            notes=read(mido.MidiFile(f'midi/{i}.mid'))
            self.assertEqual(len(notes),len(theme[-1].replace('-','')))
            f=features(notes)
            self.assertEqual(match(f,f),(100,0,len(notes)-1))

    def test_fragment(self):
        q=[[p+5,t*1.6,d*1.6] for p,t,d in self.notes[9:21]]
        result=self.query(q)[0]
        self.assertEqual((result['title'],result['offset']),('Frère Jacques',9))
        q[3][0]+=1
        q[5][1]+=.08
        del q[7]
        self.assertEqual(self.query(q)[0]['title'],'Frère Jacques')

    def test_negative(self):
        self.assertFalse(self.query([[60+i*4,i,1] for i in range(9)]))

    def test_http(self):
        for path in ['/','/app.js','/style.css','/api/songs']:
            self.assertEqual(asyncio.run(call(path))[0],200)

    def test_upload(self):
        with tempfile.TemporaryDirectory() as tmp:
            db=sqlite3.connect(tmp+'/test.sqlite',check_same_thread=False)
            db.row_factory=sqlite3.Row
            with main.connect() as original:
                original.backup(db)
            with patch.object(main,'connect',return_value=db):
                status,data=asyncio.run(call('/api/upload',Path('midi/0.mid').read_bytes(),
                                             'title=Test','application/octet-stream'))
                self.assertEqual(status,200,data)
                self.assertIn('Test',[s['title'] for s in self.query(self.notes)])
            db.close()
