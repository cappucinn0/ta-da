"""Original monophonic MIDI transcriptions of public domain themes. CC0."""
from pathlib import Path
import mido

# Digits are diatonic scale degrees. A dash sustains for one more pulse.
themes = [
 ("Frère Jacques","Traditional",None,"Folk","12311231345-345-565431565431101-101-"),
 ("Twinkle, Twinkle, Little Star","Traditional",None,"Folk","1155665-4433221-5544332-5544332-1155665-4433221-"),
 ("Ode to Joy","Ludwig van Beethoven",1824,"Classical","3345543211233-223345543211232-11"),
 ("Mary Had a Little Lamb","Traditional",None,"Folk","3212333-222-355-3212333322321---"),
 ("Jingle Bells","James Lord Pierpont",1857,"Holiday","333-333-35123---4444433332232-5-"),
 ("London Bridge","Traditional",None,"Folk","5654345-234-345-5654345-2-5-1---"),
 ("Hot Cross Buns","Traditional",None,"Folk","3-2-1---3-2-1---111122223-2-1---"),
 ("Row, Row, Row Your Boat","Traditional",None,"Folk","1--1--1-23--3-23-45--8885553331115-43-21--"),
 ("Old MacDonald Had a Farm","Traditional",None,"Folk","1110aa0-33221---1110aa0-33221---"),
 ("Baa, Baa, Black Sheep","Traditional",None,"Folk","1155665-4433221-5544332-5544332-1155665-4433221-"),
 ("Joy to the World","Traditional",None,"Holiday","8---7--65---4---3--21---5---6---6---7---7---8-------"),
 ("When the Saints Go Marching In","Traditional",None,"Gospel","1345----1345----13453-1-3-2-----3332-1--13455-4-3-4-5---"),
]
scale = [55,60,62,64,65,67,69,71,72]

def build(path, pattern):
    song = mido.MidiFile(ticks_per_beat=480)
    track = song.add_track()
    for i,char in enumerate(pattern):
        if char=='-':
            continue
        length = 1+len(pattern[i+1:])-len(pattern[i+1:].lstrip('-'))
        track.append(mido.Message('note_on',note=57 if char=="a" else scale[int(char)]))
        track.append(mido.Message('note_off',note=57 if char=="a" else scale[int(char)],time=240*length))
    song.save(path)


def read(song):
    if song.type==2 or song.ticks_per_beat<=0:
        raise ValueError()
    now = 0
    active,events = {},{}
    for msg in song:
        now += msg.time
        if msg.type not in ('note_on','note_off') or msg.channel==9:
            continue
        key = msg.channel,msg.note
        if msg.type=='note_on' and msg.velocity:
            active[key] = now
        elif key in active:
            t = active.pop(key)
            if now>t and (t not in events or msg.note>events[t][0]):
                events[t] = [msg.note,t,now-t]
    return [events[t] for t in sorted(events)]

if __name__=='__main__':
    for i,(*_,pattern) in enumerate(themes):
        build(Path('midi')/f'{i}.mid',pattern)
