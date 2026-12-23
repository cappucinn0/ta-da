"""Each event is (MIDI pitch, onset seconds, duration seconds)."""
import numpy as np
from collections import Counter


def features(notes):
    p,t,d = np.array(notes, dtype=float).T
    gap = np.diff(t)
    interval = np.diff(p).astype(int)
    scale = max(np.median(gap), .00001)
    pairs = list(zip(interval, interval[1:]))
    counts = Counter(pairs)
    return np.column_stack((interval, np.sign(interval), gap/scale,
                            d[:-1]/scale, [counts[x]>1 for x in pairs]+[False])).tolist()


def grams(f):
    values = [int(x[0]) for x in f]
    return {','.join(map(str,values[i:i+n])) for n in (1,2,3)
            for i in range(len(values)-n+1)}


def dtw(cost):
    row = [0]+[float('inf')]*len(cost[0])
    for line in cost:
        new = [float('inf')]
        for j,c in enumerate(line):
            new.append(c+min(row[j],row[j+1]+.24,new[-1]+.24))
        row = new
    return row[-1]/max(cost.shape)


def match(query, target):
    q, s = np.asarray(query), np.asarray(target)
    delta = abs(q[:,None,:]-s[None,:,:])
    pitch = .73*np.minimum(delta[:,:,0]/4,1)+.27*(delta[:,:,1]!=0)
    timing = np.minimum(delta[:,:,2:4],1)
    cost = .79*pitch+.13*timing[:,:,0]+.05*timing[:,:,1]+.03*delta[:,:,4]
    # Smith-Waterman with a rolling row of scores and traceback origins.
    width = len(s)+1
    prev = np.zeros(width)
    origins = np.arange(width)
    best = start = end = 0
    for line in cost:
        diag = prev[:-1]+1-2.1*line
        up = prev[1:]-.58
        base = np.maximum(np.maximum(diag,up),0)
        source = np.where(
            base==0,np.arange(1,width),np.where(diag>=up,origins[:-1],origins[1:]))
        # Horizontal gap propagation by prefix maximum.
        idx = np.arange(len(s))
        v = base+.58*idx
        peaks = np.maximum.accumulate(v)
        last = np.maximum.accumulate(np.where(peaks==v,idx,0))
        prev = np.r_[0,peaks-.58*idx]
        origins = np.r_[0,source[last]]
        k = prev.argmax()
        if prev[k]>best:
            best,start,end = prev[k],int(origins[k]),int(k)
    if not end:
        return 0,0,0
    score = .65*best/len(q)+.35*(1-dtw(cost[:,start:end]))
    return round(100*score),start,end
