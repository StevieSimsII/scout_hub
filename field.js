const $=id=>document.getElementById(id), keys=[...'ABCDE']
let ride=false
const current=id=>unit.routes[id+(ride?'ride':'')]
const rideText={
 A:'Take the west diagonal to its end. Walk left along the south bank, stopping before the bend.',
 B:'Follow the west diagonal to the short spur on the left. Walk the curved spur northwest.',
 C:'The ride is very short here. Walk from the first northbound spur to the winding timber loop. Walking from P may be simpler.',
 D:'Follow the main 465 corridor northeast to the diagonal junction. Walk northwest, then take the north branch toward the bend.',
 E:'Continue beyond the D junction. Walk southeast off the main corridor and take the northeast fork.'
}
function splitRoute(r){
 const trail=r.lines.find(a=>a[0]==='atv')[1]
 const miles=trail.slice(1).reduce((n,x,i)=>n+map.distance(trail[i],x),0)/1609.344
 return {start:trail[0],end:trail.at(-1),miles,walk:r.miles-miles}
}
const zones={
 A:['Bayou elbow','Follow the west diagonal northeast to its end. Turn left on the foot trail along the south bank. Stop before the north bend.','The bayou curls against a dark linear opening. Check the timber south of the path for fresh tracks skirting the bend. Reject a flooded strip or tracks only on the road.','SE','south of the foot trail'],
 B:['West spur','Take the west diagonal northeast. Look left for the short curved foot spur about halfway up. Confirm the junction before leaving the main track.','Compare the narrow clearing with the darker timber west of the spur. Look for repeated crossings into cover. Boot prints without fresh deer sign make this a pass.','W','west of the spur'],
 C:['South timber loop','From the signed 465 lot find the northeast foot trail. Take the winding left branch at the fork, following it north to its first west bulge.','A change in canopy texture sits inside this loop. Check the interior for fresh doe tracks, feeding sign and a second trail. Keep this short option if the other approaches are wet.','E','east inside the loop'],
 D:['Inner bend','Stay on the diagonal foot trail past the loop. At the bend before the main ATV line, take the left branch north. Stop short of the east–west path.','A dark curved strip parallels the bayou. Look for tracks squeezed along the dry west shoulder. Drop this option if the swale cuts off the return.','W','west of the northbound trail'],
 E:['East fork','Verify the signed ATV entrance east of the lot. Follow the main corridor northeast past the first bend. Take the southeast foot spur and turn northeast at the fork. Confirm every junction.','Multiple curved bands of timber meet here. Compare fresh crossings on the southeast side with the traffic on the main trail. Use only after a full daylight walk.','SE','southeast of the fork']
}
const plan=[
 ['BA','Scout · West approach','Start together at the west station after morning activity eases. Confirm staging, then check B before continuing to A on the same corridor. After rain, mark fresh tracks and turn back at water.'],
 ['CD','Scout · South approach','Start at the 465 lot. Inspect C on the way to D. Compare dry footing, repeated doe tracks and recent rubs. Record the return time to the lot.'],
 ['EC','Scout · Set the backup','If A–D lack sign, walk E together early enough to return in daylight. Otherwise skip the long loop. Recheck only the entrances and agree on two separate areas and a meeting time.'],
 ['CA','Hunt · Opening day','Try C first for a west wind if Tuesday confirmed doe use. A is an alternate with northwest flow. At calm dawn check drift in person. Reassess at midday before changing areas.'],
 ['BD','Hunt · East wind options','With an east wind compare B and D on separate approaches. Favor the one with repeated crossings. If pressure builds, stay out of occupied areas and regroup first.'],
 ['CA','Hunt · Rain contingency','Rain is possible. Start with the shorter C route if the wind fits. Recheck water and look for new tracks after showers. Skip the bayou bend if access has changed.'],
 ['DB','Hunt · Return to fresh sign','Use D or B only with suitable wind. Otherwise revisit the best verified route from your log. Allow extra daylight for the walk out and required checkout.']
]
const localDate=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
let day=localDate.match(/^2026-12-(1[4-9]|20)$/)?Number(localDate.slice(-2))-14:0
let key=plan[day][0][0],log={},wx=unit.wx,stamp='Dec 12 · 4:15 pm CT',gps,timer
try{log=JSON.parse(localStorage.getItem('ten26.log'))||{};const cache=JSON.parse(localStorage.getItem('ten26.weather'));if(cache){wx=cache.wx;stamp=cache.stamp}}catch{}
const map=L.map('map',{zoomControl:false,zoomSnap:.25,maxZoom:19,minZoom:10,attributionControl:true})
map.attributionControl.setPrefix(false).addAttribution('MDWFP')
L.control.zoom({position:'topright'}).addTo(map)
L.control.scale({position:'bottomright',metric:false}).addTo(map)
const satellite=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{attribution:'Esri, Maxar, Earthstar Geographics',maxZoom:19}).addTo(map)
const border=L.polygon(unit.border,{color:'#eef5b3',weight:2,fillOpacity:.045,interactive:false}).addTo(map)
function line(coords,color,weight,opacity=1,dashArray=null){
 return L.polyline(coords,{color,weight,opacity,dashArray,interactive:false}).addTo(map)
}
line(unit.levee,'#c6c9bf',5,.8,'10 6').bindTooltip('Levee · context only')
L.marker(unit.levee[1],{interactive:false,icon:L.divIcon({className:'roadLabel',html:'LEVEE',iconSize:[60,15]})}).addTo(map)
line(unit.road,'#acb5ae',4)
const footpaths=line(unit.trails,'#fff',1.3,.64)
const tracks=line(unit.atv,'#abef78',3,.9)
const active=L.layerGroup().addTo(map)
function pin(point,label,style,action,title){
 const size=style==='chosen'?38:30
 return L.marker(point,{title,alt:title,zIndexOffset:style==='chosen'?900:0,icon:L.divIcon({className:'pin '+style,html:label,iconSize:[size,size]})}).on('click',action).addTo(active)
}
function message(s){clearTimeout(timer);$('status').textContent=s;$('status').hidden=false;timer=setTimeout(()=>$('status').hidden=true,5500)}
function fit(all=false){
 const pts=(all?keys.map(current):[current(key)]).flatMap(r=>[r.zone,...r.lines.flatMap(a=>a[1])])
 map.fitBounds(pts,{paddingTopLeft:[40,63],paddingBottomRight:[42,62],animate:false,maxZoom:16})
}
let overview=true
function draw(all){
 overview=all
 active.clearLayers()
 for(const id of keys){
  const r=current(id),on=id===key
  if(on||all) for(const [type,path] of r.lines){
   const color={gap:'#ff87ae',foot:'#60e4ef',atv:ride?'#ffba54':'#60e4ef'}[type]
   if(type!=='gap')line(path,'#0c201e',on?8:5,.64).addTo(active)
   line(path,color,on?4.5:3,on?1:.8,type==='gap'?'2 7':null).addTo(active)
  }
  if($('areas').checked)L.circle(r.zone,{radius:95,color:'#ffca69',weight:2,dashArray:'5 4',fillOpacity:.2}).bindTooltip(id+' · Potential hunt area, verify on foot').addTo(active)
  pin(r.stop,id,on?'chosen':'',()=>select(id,true),zones[id][0])
 }
 unit.access.forEach((p,i)=>{if(ride&&i===('AB'.includes(key)?0:1))return;pin(p,i?'P':'W','start',()=>message((i?'Hwy 465 parking':'West station · verify parking')+' · '+p.join(', ')),i?'Hwy 465 lot':'West permit station')})
 if(ride){
  const x=splitRoute(current(key))
  pin(x.start,'T','start',()=>message('Trail start · confirm unloading locally'),'Trail start')
  pin(x.end,'X','drop',()=>message('Walk from here if signed and clear'),'Leave ATV if allowed')
 }
 fit(all)
}
function forecast(){
 const hours=['07','15'].map(h=>wx[(day+14)+'T'+h])
 $('weather').innerHTML=hours.map((v,i)=>'<div>'+(i?'3 PM':'7 AM')+' CT<strong>'+(v?icons[/rain|shower/i.test(v[3])?'rain':/sun/i.test(v[3])?'sun':'cloud']+v[0]+'°F':'Pending')+'</strong>'+(v?'<em>'+(v[1]||'Calm')+' '+v[2]+'</em>':'')+(v?v[3]:'Check NWS before entry')+'</div>').join('')
 $('stamp').textContent='NWS · '+stamp
 const wind=zones[key][3],dirs=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW']
 $('wind').textContent='If the crossing is '+dirs[(dirs.indexOf(wind)+8)%16]+' of your position, favor wind from '+dirs[(dirs.indexOf(wind)+8)%16]+'. '+hours.map((v,i)=>{
 const gap=v?Math.abs(dirs.indexOf(v[1])-dirs.indexOf(wind)):0
 return (i?'PM ':'AM ')+(!v?'pending':!v[1]||parseInt(v[2])<3?'check drift':Math.min(gap,16-gap)>=6?'possible fit':'reassess')}).join(' · ')+'. Confirm locally.'
}
function select(id,scroll=false,all=false){
 key=id
 const [name,route,sign,wind,area]=zones[id],r=current(id),west='AB'.includes(id),idx=west?0:1
 $('ride').classList.toggle('active',ride)
 $('walk').classList.toggle('active',!ride)
 $('permission').textContent=ride?(day<3?'Preview only · confirm scouting use with MDWFP before riding.':'Designated routes only · verify signs and unloading.'):'Walk the highlighted route. Confirm gaps on site.'
 $('legend').firstChild.style.setProperty('--c',ride?'#ffba54':'#abef78')
 $('list').previousElementSibling.lastChild.textContent=ride?'Walk after ATV · one way':'One way · estimated'
 const x=ride?splitRoute(r):null
 const instructions=ride?'<b>'+x.miles.toFixed(2)+' mi ATV + '+x.walk.toFixed(2)+' mi walk</b> one way from T. '+(west?'Use the west levee-side trailhead near the station.':'Find the designated trailhead east of P.')+' Verify legal staging. No public-road riding. '+rideText[id]+'<br><b>T · Trail start</b> '+x.start.join(', ')+'<br><b>X · Walk from</b> '+x.end.join(', ')+'<br>Stop earlier if posted or if parking would block the trail.':'<b>Verify the first '+(west?'140':'160')+' m.</b> Pink dots show a gap. Find the signed entrance on site. '+(west?'Take the short southeast foot link to the diagonal. ':'')+route
 $('list').innerHTML=keys.map(k=>'<button class="'+(id===k?'active':'')+'" data-id="'+k+'">'+k+(log[k]?.checks?.[0]?' ✓':'')+'<span>'+(ride?splitRoute(current(k)).walk.toFixed(2):current(k).miles)+' mi</span></button>').join('')
 $('detail').innerHTML='<h2>'+id+' · '+name+'</h2><a target="_blank" href="https://maps.google.com/?q='+unit.access[idx].join(',')+'">'+(west?'West station · MS 465':'MS 465 parking')+' ↗</a> &nbsp; <small>~'+(2*r.miles).toFixed(1)+' mi return</small><p>'+instructions+' Retrace to exit.</p><p><b>Scout</b> · '+sign+'</p><p><b>Hunt candidate</b> · Check the amber circle '+area+' only after confirming access and sign. Stay off travel routes.</p><p class="wind" id="wind"></p><small>Scout pin · '+r.stop.join(', ')+'</small> <button id="focus">Zoom to pin</button>'
 $('focus').onclick=()=>map.setView(r.stop,16)
 $('checks').innerHTML=['Access walked and clear','Fresh deer sign','Water or pressure concern'].map((s,i)=>'<label><input type="checkbox" '+(log[id]?.checks?.[i]?'checked':'')+'> '+s+'</label>').join('')
 $('note').value=log[id]?.note||'';$('saved').textContent='Zone '+id+' · local only'
 $('zone').value=id;stopCards();forecast();draw(all)
 if(scroll){openTab('routes');fit(false)}
}
function showDay(i,all=false){
 day=i;ride=i>=3
 $('days').innerHTML='Mon Tue Wed Thu Fri Sat Sun'.split(' ').map((d,j)=>'<button data-day="'+j+'" class="'+(i===j?'active':'')+'">'+d+'<strong>'+(14+j)+'</strong></button>').join('')
 const [order,title,task]=plan[i]
 $('brief').innerHTML='<div class=phase>'+title.split(' · ')[0]+' day '+(i<3?i+1:i-2)+'</div><h2>'+title.split(' · ')[1]+'</h2><p>'+task+'</p><small>'+(i<3?'Walk only · ':'Verify sign first · ')+order.split('').map(k=>k+' '+zones[k][0]).join(' / ')+'</small>'
 select(order[0],false,true)
}
$('days').onclick=e=>{const b=e.target.closest('button');if(b)showDay(+b.dataset.day)}
$('list').onclick=e=>{const b=e.target.closest('button');if(b)select(b.dataset.id)}
$('walk').onclick=()=>{ride=false;select(key)}
$('ride').onclick=()=>{ride=true;select(key)}
$('fit').onclick=()=>draw(true)
$('rules').onclick=()=>$('info').showModal()
$('base').onclick=()=>{if(map.hasLayer(satellite)){map.removeLayer(satellite);$('base').textContent='Satellite'}else{satellite.addTo(map);$('base').textContent='Trail map'}}
$('gps').onclick=()=>{map.locate({enableHighAccuracy:true,timeout:12000});message('Locating…')}
map.on('locationfound',e=>{if(gps)gps.remove();gps=L.circle(e.latlng,{radius:Math.max(10,e.accuracy),color:'#65afff',fillOpacity:.5}).addTo(map);map.setView(e.latlng,16);message('GPS accuracy ±'+Math.round(e.accuracy)+' m')}).on('locationerror',()=>message('GPS unavailable. Check location permissions.'))
function save(){
 log[key]={checks:[...$('checks').querySelectorAll('input')].map(x=>x.checked),note:$('note').value,time:new Date().toISOString()}
 try{localStorage.setItem('ten26.log',JSON.stringify(log));$('saved').textContent='Saved on device · '+key}catch{$('saved').textContent='Export now · storage unavailable'}
}
$('checks').onchange=()=>{save();$('list').querySelector('.active').firstChild.textContent=key+(log[key].checks[0]?' ✓':'')}
$('note').oninput=save
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({checkOrder:['access','fresh sign','hazard'],log},null,2)],{type:'application/json'}));a.download='Ten-Point-log.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
async function refresh(){
 $('refresh').textContent='Updating…'
 try{
 const res=await fetch('https://api.weather.gov/gridpoints/JAN/47,69/forecast/hourly',{signal:AbortSignal.timeout(9500)})
 const data=(await res.json()).properties
 const next={...wx}
 for(const p of data.periods)if(/^2026-12-(1[4-9]|20)T(07|15):/.test(p.startTime))next[p.startTime.slice(8,13)]=[p.temperature,p.windDirection,p.windSpeed,p.shortForecast]
 wx=next;stamp=new Date(data.updateTime).toLocaleString('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' CT'
 forecast()
 try{localStorage.setItem('ten26.weather',JSON.stringify({wx,stamp}))}catch{}
 }catch{message('NWS unavailable · showing saved forecast')}finally{$('refresh').textContent='Refresh NWS'}
}
$('refresh').onclick=refresh
const icons={'arrow': '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>', 'rain': '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 14A4 4 0 0 1 6 6a6 6 0 0 1 12 1 4 4 0 0 1 0 7M9 16l-2 5m7-5-2 5m7-5-2 5"/></svg>', 'sun': '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 17a5 5 0 1 0 0-10 5 5 0 1 0 0 10M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></svg>', 'cloud': '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 18a5 5 0 1 1 0-10 6 6 0 0 1 11 2 4 4 0 1 1 0 8z"/></svg>'}
function openTab(name){
 document.body.classList.remove('full')
 for(const b of $('tabs').children){
  const selected=b.dataset.tab===name
  b.setAttribute('aria-pressed',selected)
  $(b.dataset.tab).hidden=!selected
 }
 $('scroll').scrollTop=0
 map.invalidateSize()
 if(name==='journal')entries()
}
function entries(){
 $('entries').replaceChildren()
 for(const k of keys){
  if(!log[k])continue
  const b=document.createElement('button')
  b.textContent=k+' · '+zones[k][0]+' — '+(log[k].note||'Checklist updated')
  b.onclick=()=>{select(k);openTab('journal')}
  $('entries').append(b)
 }
}
function stopCards(){
 $('stops').innerHTML=[...plan[day][0]].map(k=>{
  const r=current(k),x=ride?splitRoute(r):null
  return '<button data-key="'+k+'"><b>'+k+'</b><span>'+zones[k][0]+'<small>'+(x?x.miles.toFixed(2)+' mi ATV + '+x.walk.toFixed(2):r.miles)+' mi walk · one way</small></span>'+icons.arrow+'</button>'
 }).join('')
}
$('zone').innerHTML=keys.map(k=>'<option value="'+k+'">'+k+' · '+zones[k][0]+'</option>').join('')
$('zone').onchange=()=>select($('zone').value)
$('note').addEventListener('input',entries)
$('checks').addEventListener('change',entries)
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)openTab(b.dataset.tab)}
$('browse').onclick=()=>{openTab('routes');draw(true)}
$('add').onclick=()=>openTab('journal')
$('stops').onclick=e=>{const b=e.target.closest('button');if(b)select(b.dataset.key,true)}
$('toggle').onclick=()=>{document.body.classList.toggle('full');map.invalidateSize()}
$('layers').onclick=()=>{$('menu').hidden=!$('menu').hidden}
map.on('click',()=>$('menu').hidden=true)
for(const [id,layer] of Object.entries({footpaths,tracks,boundary:border})){
 $(id).onchange=e=>e.target.checked?layer.addTo(map):layer.remove()
}
$('areas').onchange=()=>draw(overview)
openTab('plan')
showDay(day,true)
if(navigator.onLine)refresh()
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js')
$('gpx').onclick=()=>{
 const route=current(key),mode=ride?'ATV':'walk'
 function point(p,label){return '<wpt lat="'+p[0]+'" lon="'+p[1]+'"><name>'+label+'</name></wpt>'}
 let body=point(route.stop,key+' scout')+point(route.zone,key+' habitat - verify')
 if(ride){
  const x=splitRoute(route)
  body+=point(x.start,'Verify signed trailhead')+point(x.end,'Walk transition - verify')
 }else body+=point(route.lines[0][1][0],'Check access on site')
 for(const [type,pts] of route.lines){
  if(type==='gap')continue
  body+='<trk><name>'+key+' '+(ride&&type==='atv'?'ATV if open':'Walk')+'</name><trkseg>'+pts.map(p=>'<trkpt lat="'+p[0]+'" lon="'+p[1]+'"/>').join('')+'</trkseg></trk>'
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Scout Hub" xmlns="http://www.topografix.com/GPX/1/1">'+body+'</gpx>'],{type:'application/gpx+xml'}))
 a.download='Ten-Point-'+key+'-'+mode+'.gpx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
