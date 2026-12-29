
const COLORS={base:'#1f4e79',etape:'#b03a2e',excursion:'#2e7d32',journee:'#b03a2e',transfert:'#6a4c93',depart:'#546e7a'};
const map=L.map('map',{scrollWheelZoom:true});
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
const allBounds=[];
const layersEl=document.getElementById('layers-list');
let seq=0;
DATA.layers.forEach((layer,li)=>{
  const group=L.layerGroup().addTo(map);
  const markers={};
  (layer.routes||[]).forEach(r=>{
    const line=L.polyline(r.coords,{color:COLORS[r.kind]||'#b03a2e',weight:r.kind==='transfert'?3:4,opacity:.85,dashArray:r.kind==='transfert'?'7 7':null}).addTo(group);
    if(r.label)line.bindPopup('<b>'+r.label+'</b>'+(r.desc?'<br>'+r.desc:''));
    r.coords.forEach(c=>allBounds.push(c));
  });
  const div=document.createElement('div');div.className='layer';
  const head=document.createElement('label');head.className='layer-head';
  head.innerHTML='<input type="checkbox" checked> '+layer.name+'<span class="count">'+layer.points.length+' points</span>';
  head.querySelector('input').addEventListener('change',e=>{e.target.checked?group.addTo(map):map.removeLayer(group);});
  div.appendChild(head);
  layer.points.forEach((p,pi)=>{seq++;const n=seq;
    const color=COLORS[p.role]||'#b03a2e';
    const icon=L.divIcon({className:'',html:'<div class="pin" style="background:'+color+'"><span>'+n+'</span></div>',iconSize:[28,28],iconAnchor:[14,26],popupAnchor:[0,-24]});
    const m=L.marker(p.coords,{icon}).addTo(group);
    m.bindPopup((p.when?'<span class="when">'+p.when+'</span><br>':'')+'<b>'+p.name+'</b><br>'+p.desc);
    markers[pi]=m;allBounds.push(p.coords);
    const item=document.createElement('div');item.className='item';
    item.innerHTML='<div class="num" style="background:'+color+'">'+n+'</div><div>'+(p.when?'<div class="when">'+p.when+'</div>':'')+'<div class="t">'+p.name+'</div><div class="d">'+p.desc+'</div></div>';
    item.addEventListener('click',()=>{if(!map.hasLayer(group)){group.addTo(map);head.querySelector('input').checked=true;}map.flyTo(p.coords,Math.max(map.getZoom(),13),{duration:.7});setTimeout(()=>m.openPopup(),750);});
    div.appendChild(item);
  });
  layersEl.appendChild(div);
});
if(allBounds.length)map.fitBounds(allBounds,{padding:[36,36]});
