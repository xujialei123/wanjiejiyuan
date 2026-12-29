"""Offline mastering and per-utterance jaw/rounding cues for the Chinese cast."""
from pathlib import Path
import numpy as np
import subprocess as sp, imageio_ffmpeg as ff, sys, json, hashlib, wave
src=Path(sys.argv[1])
ffmpeg=ff.get_ffmpeg_exe()
words=json.loads(sp.check_output(['node','--input-type=module','-e',"import {cast} from './config/cast.js';console.log(JSON.stringify(cast))"]))
cues={}
records=[]
for key,entry in words.items():
    path=src/(key+'.wav')
    meta=json.loads(Path(str(path)+'.json').read_text())
    assert meta['sha256']==hashlib.sha256(path.read_bytes()).hexdigest()
    with wave.open(str(path)) as f:
        assert (f.getnchannels(),f.getsampwidth(),f.getframerate())==(1,2,24000)
        data=np.frombuffer(f.readframes(f.getnframes()),'<i2').astype(float)
    if meta['sha256']=='820e8b837e957912ccae5ddccb32d6678d2007415821a92cd6d1764db6a9c5cd': data=data[:int(12.4*24000)]
    if meta['sha256']=='e050f35777aacabf034756f2ecb49dd1a94674d253fd02ccf0bc5f370c04276e': data=data[:int(7.5*24000)]
    # Retain short breaths and room tone, squeeze very long digital pauses.
    d=np.pad(data,(0,-len(data)%240)).reshape(-1,240)
    active=np.where(np.max(np.abs(d),axis=1)>max(64,np.max(abs(data))*.005))[0]
    keep=np.ones(len(d),bool)
    keep[:max(0,active[0]-5)]=False
    keep[active[-1]+12:]=False
    space=47 if key.startswith(('line','part','end')) else 29
    for a,b in zip(active[:-1],active[1:]):
        if b-a>space+3: keep[a+space//2:b-space//2]=False
    data=d[keep].flatten()
    data[:100]*=np.linspace(0,1,100)
    data[-140:]*=np.linspace(1,0,140)
    speed=1.04 if key.startswith(('part','line','end')) else 1.07
    chain='highpass=f=72,equalizer=f=3150:t=q:w=1.4:g=1.35,atempo='+str(speed)
    if key=='start':chain+=',aecho=0.86:0.85:67|137|223:0.17|0.11|0.06'
    chain+=',loudnorm=I=-16.5:TP=-1.9:LRA=8,aresample=24000'
    dest=Path('client/media/'+key+'.mp3')
    cmd=[ffmpeg,'-nostdin','-v','error','-y']
    sp.run(cmd+['-f','s16le','-ar','24000','-ac','1','-i','pipe:0','-af',chain,'-b:a','96k',str(dest)],input=data.astype('<i2').tobytes(),check=True)
    y=np.frombuffer(sp.check_output(cmd+['-i',str(dest),'-f','s16le','pipe:1']),'<i2').astype(float)
    # 25 Hz. Energy controls opening; high-frequency unvoiced sounds close the jaw.
    frames=np.pad(y,(0,-len(y)%960)).reshape(-1,960)
    band=np.abs(np.fft.rfft(frames*np.hanning(960),axis=1))**2
    low=band[:,4:39].sum(axis=1)
    mid=band[:,39:120].sum(axis=1)
    high=band[:,120:].sum(axis=1)
    voiced=(low+mid)/(low+mid+high*1.6+1)
    energy=np.sqrt(np.mean(frames**2,axis=1))
    level=np.clip((20*np.log10((energy+1)/np.percentile(energy,96))+26)/26,0,1)
    opening=np.rint(15*np.clip((level**1.3)*np.sqrt(voiced),0,1)).astype(int)
    width=np.rint(3*np.clip(np.log10((mid+1)/(low+1))*.55+1.05,0,1)).astype(int)
    cues[key]=''.join('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[i*4+j] for i,j in zip(opening,width))
    records.append({**meta,'mp3':hashlib.sha256(dest.read_bytes()).hexdigest(),'seconds':round(len(y)/24000,3)})
Path('config/speech.js').write_text('// 25Hz articulation. See tools/mix.py.\nexport const speech='+json.dumps(cues,indent=1)+'\n',encoding='utf-8')
Path('docs/voice-manifest.json').write_text(json.dumps(records,indent=1)+'\n',encoding='utf-8')
print(len(cues),sum(x['seconds'] for x in records))
