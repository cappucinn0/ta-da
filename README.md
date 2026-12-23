# Ta-da!

Run from the repository root with Python 3.9–3.12.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn main:app --port 8123
```

Open http://127.0.0.1:8123 and press Space to hear the first example. Choose **Find My Song** or clear the grid and type ASDAASDA to enter the opening of Frère Jacques. Use **Song library** to add MIDI. Run tests with `.venv/bin/python -m unittest -v`.

## Catalog

The 12 MIDI files are original, simplified, single-line encodings of public-domain compositions. The MIDI encodings in midi/ are dedicated to the public domain under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Run catalog.py to regenerate them. Twinkle and Baa, Baa share a tune and intentionally tie. See the [ABC notation reference for the opening of Twinkle](https://abcnotation.com/tunePage?a=trillian.mit.edu%2F~jc%2Fmusic%2Fabc%2Fmirror%2Fmusicaviva.com%2Ffrance%2Fah-vous-c%2Fah-vous-c-1%2F0000).

Times refer to the indexed MIDI excerpt. Known dates identify the composition's publication or premiere. There are no associated recordings. The app uses generic cover tiles and YouTube searches when artwork and listening URLs are absent. Imports accept optional recording metadata. Supply a clean melody track since simultaneous notes reduce to the highest pitch and staggered accompaniment can distort the result.

## Architecture

Browser JavaScript, CSS and Web Audio run without a build step. FastAPI serves web/ and exposes API documentation at /docs. SQLite stores metadata, note events, normalized features and an inverted interval index in music.sqlite. Seeding on startup preserves imports and skips existing seed IDs. Back up the database before replacing it to rebuild seeds.

POST /api/search takes JSON such as `{"notes":[[60,0,0.25],[62,0.25,0.25],[64,0.5,0.25],[60,0.75,0.25]]}`. Each row gives MIDI pitch, onset seconds and duration seconds. The same format can carry future pitch detection, Web MIDI or saved melody input. Use 4–128 strictly increasing onsets.

engine.py compares signed pitch intervals, contour, normalized onset gaps, normalized duration and repeated interval pairs. Local alignment finds a region anywhere in the target. DTW compares that region to the query. The score combines length-normalized alignment (65%) and DTW similarity (35%). A heuristic cutoff of 62 suppresses weak results. Scores are not probabilities. Up to 100 songs are searched exhaustively. Larger collections shortlist 100 candidates using interval unigrams, bigrams and trigrams, which may miss some matches.

This is a local app. Anyone with server access can import songs. Before public hosting, add authentication, request and resource limits, isolated upload processing and catalog moderation. Load testing and score calibration on larger collections remain outstanding.
