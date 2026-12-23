const $=id=>document.getElementById(id)
const icons={
 books:'M4 4v16M9 4v16M14 5l5 15',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3l-1 2m0 3h.01',
 dice:'M3 6q0-3 3-3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3ZM8 8h.2M16 8h.2M12 12h.2M8 16h.2M16 16h.2',
 play:'M7 4L20 12 7 20Z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',
 loop:'M17 2l4 4-4 4M21 6H7q-4 0-4 5M7 22l-4-4 4-4M3 18h14q4 0 4-5',
 piano:'M2 5h20v14H2zM7 5v9M12 5v9M17 5v9M9 14v5m6-5v5',
 note:'M10 17V5l10-2v12M10 17a4 3 0 1 1-8 0 4 3 0 1 1 8 0M20 15a4 3 0 1 1-8 0 4 3 0 1 1 8 0',
 bars:'M4 6v12M9 3v18M14 7v10M19 4v16',
 undo:'M9 5L3 11l6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 keyboard:'M1 5h22v14H1zM5 9h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M5 12h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M8 15h8',
 octave:'M3 8l4-4 4 4M7 4v16M13 16l4 4 4-4M17 20V4',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l6 6'
}
function icon(i){
 return `<svg width="18" height="18" viewBox="0 0 24 24" fill="${['play','pause'].includes(i)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[i]}"/></svg>`
}
document.querySelectorAll('[data-i]').forEach(el=>{
 el.insertAdjacentHTML('afterbegin',icon(el.dataset.i))
 if(el.title)el.setAttribute('aria-label',el.title)
})
const colors=['#fc788e','#ff9867','#ffbd59','#f5dc61','#b7e969','#6fe398','#48dbbb','#48d6eb','#58afff','#808ffa','#a987ff','#d681f5','#f074c2','#fa7499','#ff896d','#ffd275','#a48aff']
const names=['G','F','E','D','C','B','A','G','F','E','D','C','B','A','G','Hi-hat','Kick']
const pitches=[19,17,16,14,12,11,9,7,5,4,2,0,-1,-3,-5]
const pitch=r=>12*(1+Number($('octave').value))+pitches[r]
const label=r=>names[r]+(r<15?Math.floor(pitch(r)/12)-1:'')
const size=()=>Number($('length').value)
const tempo=()=>Math.min(240,Math.max(40,Number($('bpm').value)||120))
let entry=0,notes=new Set(),past=[],future=[],cursor=0,timer=null,audio,drag=null,version=0
const snapshot=()=>[...notes]
function changed(){
 version++
 $('results').replaceChildren()
 $('undo').disabled=!past.length
 $('redo').disabled=!future.length
}
function save(){
 past.push(snapshot())
 if(past.length>100)past.shift()
 future=[]
 changed()
}
function restore(src,dest){
 if(!src.length)return
 dest.push(snapshot())
 notes=new Set(src.pop())
 draw()
}
$('undo').onclick=()=>restore(past,future)
$('redo').onclick=()=>restore(future,past)
$('clear').onclick=()=>{save();notes.clear();draw()}
function paint(el,on){
 el.classList.toggle('on',on)
 el.setAttribute('aria-pressed',on)
}
function draw(){
 stop()
 cursor=0;entry=0
 const board=$('board')
 board.style.setProperty('--n',size())
 board.style.minWidth=(size()*(innerWidth<800?24:21)+92)+'px'
 board.replaceChildren()
 for(let r=-1;r<17;r++){
  const row=document.createElement('div')
  row.className='row '+(r<0?'ruler':r===15?'drum first':r===16?'drum':'')
  row.style.setProperty('--c',colors[r]||'#888')
  row.innerHTML='<div>'+(r<0?'':label(r))+'</div>'
  for(let c=0;c<size();c++){
   const el=document.createElement('div')
   el.className='col'+c
   if(r<0)el.textContent=c%2?'·':c/2+1
   else{
    el.id=r+'-'+c
    el.className+=' cell'+(c%8>=4?' alt':'')+(c%4===0&&c?' beat':'')
    el.setAttribute('role','button')
    el.setAttribute('aria-label',label(r)+' step '+(c+1))
    el.tabIndex=r===0&&c===0?0:-1
    paint(el,notes.has(el.id))
   }
   row.append(el)
  }
  board.append(row)
 }
 changed()
}
function apply(el){
 if(!el?.classList.contains('cell')||notes.has(el.id)===drag)return
 if(drag){notes.add(el.id);sound(+el.id.split('-')[0])}
 else notes.delete(el.id)
 paint(el,drag)
}
$('board').onpointerdown=e=>{
 if(!e.target.matches('.cell')||e.button!==0)return
 e.preventDefault()
 save()
 drag=!notes.has(e.target.id)
 apply(e.target)
}
window.onpointermove=e=>{
 if(drag===null)return
 for(const point of e.getCoalescedEvents?.()||[e])apply(document.elementFromPoint(point.clientX,point.clientY))
 apply(document.elementFromPoint(e.clientX,e.clientY))
}
window.onpointerup=window.onpointercancel=()=>drag=null
for(const id of ['octave','length'])$(id).onchange=draw
$('duration').onchange=changed
$('bpm').onchange=()=>$('bpm').value=tempo()
for(const [id,n] of [['plus',1],['minus',-1]])$(id).onclick=()=>$('bpm').value=Math.min(240,Math.max(40,tempo()+n))
$('loop').onclick=()=>$('loop').ariaPressed=String($('loop').ariaPressed!=='true')

function sound(r){
 audio??=new AudioContext()
 if(audio.state==='suspended')audio.resume()
 const t=audio.currentTime,d=30/tempo()*Number($('duration').value)
 function voice(freq,type,gain,length,end){
  const osc=audio.createOscillator(),env=audio.createGain()
  osc.type=type
  osc.frequency.value=freq
  if(end)osc.frequency.exponentialRampToValueAtTime(end,t+length)
  env.gain.setValueAtTime(0,t)
  env.gain.linearRampToValueAtTime(gain,t+.005)
  env.gain.exponentialRampToValueAtTime(.0001,t+length+.06)
  osc.connect(env).connect(audio.destination)
  osc.start(t);osc.stop(t+length+.07)
 }
 if(r===16)return voice(155,'sine',.35,.22,35)
 if(r===15)return [4201,5670,7243,9133].forEach(f=>voice(f,'square',.014,.045))
 const f=440*2**((pitch(r)-69)/12)
 const [type,harmonic,decay]={Piano:['sine',2,1.5],Guitar:['triangle',3,1.1],Synth:['sawtooth',1.005,1.8],Marimba:['sine',4,.7]}[$('instrument').value]
 voice(f,type,type==='sawtooth'?.09:.27,d*decay)
 voice(f*harmonic,'sine',.09,d*.55)
}
function unlight(){document.querySelectorAll('.current').forEach(el=>el.classList.remove('current'))}
function stop(){
 clearTimeout(timer);timer=null;unlight()
 $('play').innerHTML=icon('play')
 $('play').setAttribute('aria-label','Play')
}
function tick(){
 unlight()
 if(cursor>=size()){
  cursor=0
  if($('loop').ariaPressed!=='true')return stop()
 }
 const els=document.querySelectorAll('.col'+cursor)
 els.forEach((el,i)=>{
  el.classList.add('current')
  if(i&&notes.has(el.id))sound(i-1)
 })
 const box=$('scroll').getBoundingClientRect(),pos=els[0].getBoundingClientRect()
 if(pos.right>box.right||pos.left<box.left+44)$('scroll').scrollLeft+=pos.left-box.left-70
 cursor++
 timer=setTimeout(tick,30000/tempo())
}
$('play').onclick=()=>{
 if(timer)return stop()
 if(!cursor){audio??=new AudioContext();audio.resume()}
 $('play').innerHTML=icon('pause')
 $('play').setAttribute('aria-label','Pause')
 tick()
}
window.onkeydown=e=>{
 if(document.querySelector('dialog').open||e.target.matches('input,select')||e.repeat)return
 if(e.metaKey||e.ctrlKey){
  if(e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
  return
 }
 if(e.target.matches('.cell')){
  const [r,c]=e.target.id.split('-').map(Number)
  if(e.key.startsWith('Arrow')){
   e.preventDefault()
   $( (r+(e.key==='ArrowDown')-(e.key==='ArrowUp'))+'-'+(c+(e.key==='ArrowRight')-(e.key==='ArrowLeft')) )?.focus()
   return
  }
  if(e.key==='Enter'){save();drag=!notes.has(e.target.id);apply(e.target);drag=null;return}
 }
 if(e.code==='Space'){e.preventDefault();$('play').click();return}
 const i='asdfghjk'.indexOf(e.key.toLowerCase())
 if(i>=0){
  const r=11-i
  sound(r)
  save()
  const id=r+'-'+(timer?Math.max(0,cursor-1):entry%size())
  notes.add(id);paint($(id),true)
  if(!timer)entry=(entry+1)%size()
 }
}
let example=0
function demo(){
 const pattern=['12311231345-345-565431565431101-','1155665-4433221-5544332-5544332-','3345543211233-223345543211232-11'][example++%3]
 notes.clear();$('length').value=32;$('octave').value=4
 ;[...pattern].forEach((n,c)=>{
  if(n!=='-')notes.add((n==='0'?14:12-n)+'-'+c)
  if(c%4===0)notes.add('16-'+c)
  if(c%4===2)notes.add('15-'+c)
 })
 draw()
}
$('example').onclick=()=>{save();demo()}
demo()
const dialog=document.querySelector('dialog')
function modal(html){
 $('modal').innerHTML=html
 dialog.showModal()
}
$('close').onclick=()=>dialog.close()
$('help').onclick=()=>modal(`<h2>How to play</h2>
<p>Press Space to play or pause the example. Clear it to start fresh. Time moves to the right and higher pitches sit at the top. Each column lasts half a beat.</p>
<p>Click a cell to hear it. Drag from an empty cell to draw or from a filled cell to erase. The two bottom rows play drums. Use the arrow keys and Enter inside the grid for precise edits.</p>
<p>Type A S D F G H J K to enter notes from C to the next C. During playback, keys add notes at the current step.</p>
<p>Set the speed in BPM, choose an instrument and change the note length or octave. Shortening the grid hides later steps until you expand it again.</p>
<p>Find My Song compares the highest pitch in each column with the song library. Use at least four notes. Drums are for playback only. Longer phrases give better matches.</p>`)
const escapeHTML=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
async function request(path,init){
 const response=await fetch('/api/'+path,init)
 const body=await response.json()
 if(!response.ok)throw Error(typeof body.detail==='string'?body.detail:'Check your input and try again.')
 return body
}
$('library').onclick=async()=>{
 modal('<p>Loading library…</p>')
 try{
  const songs=await request('songs')
  modal(`<h2>Song library · ${songs.length}</h2>
  <p>Includes public-domain themes and any MIDI files added to this server.</p>
  <button id="add">＋ Add a MIDI file</button>`+songs.map(s=>`<hr><b>${escapeHTML(s.title)}</b><p>${escapeHTML(s.artist)} · ${escapeHTML(s.genre)}</p>`).join(''))
  $('add').onclick=upload
 }catch(e){$('modal').textContent=e.message}
}
function upload(){
 modal(`<h2>Add to song library</h2><p>Choose a melody track you have rights to use. Files are processed on this server. The extracted melody and details will be searchable by everyone using it.</p>
 <form><input type="file" required accept=".mid,.midi" aria-label="MIDI file">
 ${['title','artist','album','year','genre','art','link'].map((name,i)=>`<input name="${name}" aria-label="${name}" placeholder="${['Title *','Artist','Album','Release year','Genre','Artwork URL (HTTPS)','Listening URL (HTTPS)'][i]}" ${i===0?'required':i===3?'type="number"':i>4?'type="url"':''}>`).join('')}
 <button>Add MIDI</button><p id="status"></p></form>`)
 $('modal').querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  const form=e.target,file=form.elements[0].files[0]
  const params=new URLSearchParams([...new FormData(form)].filter(([,v])=>v.trim()))
  form.querySelector('button').disabled=true
  try{
   await request('upload?'+params,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:file})
   $('library').click()
  }catch(err){$('status').textContent=err.message;form.querySelector('button').disabled=false}
 }
}
function comparison(a,b){
 function path(notes,color){
  const pitches=notes.map(n=>n[0]),low=Math.min(...pitches),range=Math.max(1,Math.max(...pitches)-low)
  return `<polyline fill="none" stroke="${color}" stroke-width="2" points="${notes.map(([p,t])=>[2+180*(t-notes[0][1])/(notes.at(-1)[1]-notes[0][1]),43-38*(p-low)/range].join(',')).join(' ')}"/>`
 }
 return `<svg width="185" height="48" aria-label="Pitch comparison">${path(b,'#b494ff')}${path(a,'#c2fa65')}</svg>`
}
const results=$('results')
function render(list,q){
 if(!list.length){
  results.textContent='No close match in the current library. Try a different phrase or add a MIDI file.'
  return
 }
 results.innerHTML=`<h2>Song matches</h2><div class="filters">
 <select id="genre" aria-label="Genre"><option value="">All genres</option>${[...new Set(list.map(s=>s.genre))].map(g=>'<option>'+escapeHTML(g)+'</option>').join('')}</select>
 <select id="year" aria-label="Year"><option value="">All years</option>${[...new Set(list.map(s=>s.year||'Unknown'))].map(y=>'<option>'+y+'</option>').join('')}</select>
 <select id="sort" aria-label="Sort"><option>Similarity</option><option>Newest</option><option>Oldest</option><option>Genre</option></select>
 <select id="min" aria-label="Minimum similarity"><option value="0">All scores</option><option value="75">75%+</option><option value="90">90%+</option></select>
 </div><br><p><span style="color:var(--lime)">━ Your melody</span>　<span style="color:#b494ff">━ Library fragment</span> · Scores measure similarity, not certainty.</p><div id="matches"></div>`
 function update(){
  const filtered=list.filter(s=>(!$('genre').value||s.genre===$('genre').value)&&(!$('year').value||String(s.year||'Unknown')===$('year').value)&&s.score>=+$('min').value)
  filtered.sort([(a,b)=>b.score-a.score,(a,b)=>b.year-a.year,(a,b)=>(a.year||9999)-(b.year||9999),(a,b)=>a.genre.localeCompare(b.genre)][$('sort').selectedIndex])
  $('matches').innerHTML=filtered.map(s=>`<div class="result">
   ${s.art?`<img src="${escapeHTML(s.art)}" alt="Album cover" referrerpolicy="no-referrer">`:`<div class="cover" style="background:linear-gradient(135deg,${colors[s.id%15]},${colors[(s.id+5)%15]})">♫</div>`}
   <div><b>${escapeHTML(s.title)}</b><p>${escapeHTML([s.artist,s.album,s.genre,s.year||'Year unknown'].filter(Boolean).join(' · '))}</p>
   <small>${s.seed===null?'MIDI':'Theme excerpt'} · ${s.fragment[0][1].toFixed(1)}s · notes ${s.offset+1}–${s.offset+s.fragment.length}</small></div>
   <em>${s.score}%${s.score<80||q.length<7||list.filter(x=>x.score===s.score).length>1?' · Uncertain':''}</em>
   ${comparison(q,s.fragment)}
   <a target="_blank" rel="noopener noreferrer" href="${escapeHTML(s.link)}">${s.link.includes('youtube.com/results')?'Search YouTube':'Listen'} ↗</a></div>`).join('')||'<p>No matches with these filters.</p>'
 }
 results.onchange=update
 update()
}
$('find').onclick=async()=>{
 const q=[],step=30/tempo()
 for(let c=0;c<size();c++){
  const r=pitches.findIndex((_,r)=>notes.has(r+'-'+c))
  if(r>=0)q.push([pitch(r),step*c,step*Number($('duration').value)])
 }
 const id=++version
 results.textContent='Searching the song library…'
 results.scrollIntoView({behavior:'smooth',block:'nearest'})
 if(q.length<4){results.textContent='Draw at least four melody notes in different columns to search.';return}
 $('find').disabled=true
 try{
  const list=await request('search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({notes:q})})
  if(id===version){render(list,q);results.scrollIntoView({behavior:'smooth',block:'start'})}
 }catch(e){results.textContent=e.message}
 finally{$('find').disabled=false}
}
