const by=id=>document.getElementById(id), form=by('farm'), f=form.elements
const t=(a,b,c)=>({en:a,kn:b,hi:c})[cfg.lang]
const money=v=>(v<0?"−":"")+"₹"+Math.round(Math.abs(v)).toLocaleString("en-IN")
const durations={Rice:120,Wheat:115,Maize:115,Cotton:150,Soybean:95,Groundnut:105,Sugarcane:330,Jowar:100,Bajra:80,Ragi:105,'Pigeon Pea':150,Chickpea:105,Sunflower:90,Onion:110,Tomato:75}
const aliases={Rice:'paddy',Soybean:'soyabean','Pigeon Pea':'arhar',Chickpea:'bengal gram'}
const storage='farm-plan-'+cfg.uid
let data, ticket=0
function setup(){
 const c=f.crop.value
 f.a.value=durations[c];f.b.value=durations[c]+(c==='Maize'?5:15)
 for(const o of f.key.options){
  const name=o.value.split(' · ')[0].toLowerCase()
  o.disabled=o.hidden=!(name.startsWith('demo')||name.startsWith(c.toLowerCase())||name.startsWith(aliases[c]||'$'))
 }
 f.key.value=Array.from(f.key.options).find(o=>!o.disabled&&!o.value.startsWith('demo'))?.value||'demo1'
 by('duration').textContent=(c==='Maize'?'MAH-14-138 example · UAS Bengaluru, 115–120 days. ':'Illustrative duration. ')+'Check maturity with your seed supplier. Adjust for your variety. Other market series appear after CSV or daily imports.'
}
setup()
try{
 const prev=JSON.parse(localStorage.getItem(storage))
 if(prev){f.crop.value=prev.crop;setup();for(const [k,v] of Object.entries(prev))if(k!=='key'||Array.from(f.key.options).some(o=>o.value===v&&!o.disabled))f[k].value=v
 if(f.sow.value<cfg.today)f.sow.value=cfg.today}
}catch{}
function clearPlan(){
 ticket++;by('output').hidden=true;by('msg').textContent=t('Calculate to refresh results.','ಫಲಿತಾಂಶಕ್ಕಾಗಿ ಲೆಕ್ಕ ಹಾಕಿ.','परिणाम के लिए गणना करें।')
 by('origin').textContent=f.key.value.startsWith('demo')?t('Demo market • Simulated prices only','ಮಾದರಿ ಮಾರುಕಟ್ಟೆ • ಕೃತಕ ಬೆಲೆಗಳು','डेमो बाज़ार • काल्पनिक मूल्य'):t('Local archive • Check last trade date','ಸ್ಥಳೀಯ ದಾಖಲೆ • ದಿನಾಂಕ ಪರಿಶೀಲಿಸಿ','स्थानीय रिकॉर्ड • तारीख देखें')
}
form.oninput=clearPlan
f.crop.onchange=()=>{setup();clearPlan()}
if(by('use'))by('use').onclick=()=>{f.crop.value=cfg.last.form.crop;setup();f.qty.value=(cfg.last.result.yield_per_ha*4.04686).toFixed(2);clearPlan()}
by('save').onclick=()=>by('output').hidden?form.requestSubmit():window.print()
function trend(){
 const n=+by('range').value, delta=d=>Math.round((Date.parse(cfg.today)-Date.parse(d))/86400000)
 const rows=data.history.filter(r=>delta(r[0])<n)
 const last=data.history.at(-1)
 by('rate').textContent=last?last[0]+'   ·   Min '+money(last[1])+'   /   Modal '+money(last[2])+'   /   Max '+money(last[3]):'No trades within 90 days. Last record: '+(data.latest||'—')
 const vals=rows.map(r=>r[2]),low=Math.min(...vals),high=Math.max(...vals)
 let svg='',prev
 for(const [d,,m] of rows){
  const x=85+(n-1-delta(d))*695/(n-1),y=155-127*(m-low)/(high-low||1)
  if(prev&&prev.day-delta(d)===1)svg+='<line stroke="#32725b" stroke-width="3" x1="'+prev.x+'" y1="'+prev.y+'" x2="'+x+'" y2="'+y+'"/>'
  svg+='<circle cx="'+x+'" cy="'+y+'" r="4" fill="#267251"><title>'+d+' · '+money(m)+'</title></circle>'
  prev={day:delta(d),x,y}
 }
 by('chart').innerHTML=rows.length?'<svg viewBox="0 0 800 180" width="100%"><text y="32">'+money(high)+'</text><text y="158">'+money(low)+'</text>'+svg+'</svg>':'No observations for this interval.'
 by('dates').textContent=rows.length?rows[0][0]+'    —    '+rows.at(-1)[0]:''
}
by('range').onchange=trend
async function calculate(){
 clearPlan()
 const id=ticket, v=Object.fromEntries(new FormData(form))
 by('msg').textContent='…'
 try{
 const res=await fetch('/prices?'+new URLSearchParams({crop:v.crop,key:v.key,sow:v.sow,a:v.a,b:v.b}))
 const next=await res.json()
 if(id!==ticket)return
 if(!res.ok){by('msg').textContent=next.error;return}
 data=next
 const qty=v.qty*v.area*(1-v.loss/100),cost=+v.cost + +v.freight,even=cost/qty
 by('plans').innerHTML=data.plans.map(({start,end,forecast:p},i)=>{
 const price=+v.manual||p?.price
 return `<article class="panel"><b>${i?t('Sow 30 days later','30 ದಿನಗಳ ನಂತರ','30 दिन बाद'):t('Selected date','ಆಯ್ದ ದಿನ','चुनी तारीख')}</b><h3>${start} – ${end}</h3>
 <small>${t('Saleable','ಮಾರಾಟ','बिक्री')} ${qty.toFixed(2)} q · ${t('Break-even','ವೆಚ್ಚ ಸಮ','लागत वसूली')} ${money(even)}/q</small>
 <p>${p?t('Estimate','ಅಂದಾಜು','अनुमान')+' '+money(p.price)+'/q · '+money(p.low)+' – '+money(p.high)+'<br><small>MAE '+money(p.mae)+'/q · '+p.tests+' seasons</small>':t('Insufficient recent or seasonal records','ಸಾಕಷ್ಟು ದಾಖಲೆಗಳಿಲ್ಲ','पर्याप्त आँकड़े नहीं')}</p>
 ${price?'<div>'+(v.manual?'Test '+money(price)+'/q · ':'')+t('Gross','ಒಟ್ಟು','सकल')+' '+money(qty*price)+'</div><strong class="'+(qty*price<cost?'loss':'')+'">'+t('Net','ನಿವ್ವಳ','शुद्ध')+' '+money(qty*price-cost)+'</strong>':''}</article>`
 }).join('')
 const profile=cfg.profiles[v.crop]
 const flag=(label,value,[lo,hi])=>label+' · '+(value===''?t('Unknown','ಮಾಹಿತಿ ಇಲ್ಲ','अज्ञात'):(value<lo||value>hi?t('Outside range','ವ್ಯಾಪ್ತಿಯ ಹೊರಗೆ','सीमा से बाहर'):t('Within range','ವ್ಯಾಪ್ತಿಯಲ್ಲಿ','सीमा में')))+' ('+lo+'–'+hi+')'
 const floor=+v.manual||data.plans[0].forecast?.low
 by('risks').innerHTML=[flag(t('Soil pH','ಮಣ್ಣಿನ pH','मिट्टी pH'),v.ph,profile.ph),flag(t('Season rain (mm)','ಮಳೆ (ಮಿಮೀ)','वर्षा (मिमी)'),v.rain,profile.rain),
 t('Market downside','ಮಾರುಕಟ್ಟೆ ಅಪಾಯ','बाज़ार जोखिम')+' · '+(floor==null?'—':money(qty*floor-cost)),
 t('20% less yield · break-even','20% ಕಡಿಮೆ ಇಳುವರಿ · ವೆಚ್ಚ ಸಮ','20% कम उपज · लागत वसूली')+' '+money(even/.8)+'/q'].map(x=>'<p>'+x+'</p>').join('')
 showTools(v,qty,cost);compareMarkets();trend();by('output').hidden=false;by('msg').textContent=f.key.selectedOptions[0].textContent+' · '+v.crop+' · '+v.sow+' · '+qty.toFixed(2)+' q · '+money(cost)
 try{localStorage.setItem(storage,JSON.stringify(v))}catch{}
 }catch{by('msg').textContent='Could not load prices. Refresh or sign in again.'}
}
form.onsubmit=e=>{e.preventDefault();calculate()}
by('weather').textContent='Checking near-term weather…'
fetch('/api/weather').then(r=>r.json()).then(d=>{
 const max=Math.max(...d.days.map(x=>x.rain_chance))
 by('weather').textContent=d.location+' · '+d.days.length+' days · '+max+'% peak rain probability. '+(max>=70?'Check field access before sowing. ':'')+'Open-Meteo · Current outlook only.'
}).catch(()=>by('weather').textContent='Near-term weather unknown. Check connectivity and location.')
let comparison=0
function compareMarkets(){
 const other=by('other')
 other.replaceChildren()
 for(const o of f.key.options){
  if(o.disabled||o.value===f.key.value||o.value.startsWith('demo')!==f.key.value.startsWith('demo'))continue
  other.add(new Option(o.textContent,o.value))
 }
 other.onchange=compareOffers
 by('truck').oninput=compareOffers
 compareOffers()
}
async function compareOffers(){
 const token=++comparison,other=by('other').value,node=by('choices')
 node.textContent='Select a second available market and enter its transport cost.'
 if(!other||!by('truck').value||+by('truck').value<0)return
 try{
 const params=new URLSearchParams({key:other,crop:f.crop.value,sow:f.sow.value,a:f.a.value,b:f.b.value})
 const reply=await (await fetch('/prices?'+params)).json()
 if(token!==comparison)return
 const left=data.history.at(-1),right=reply.history.at(-1)
 if(!left||!right){node.textContent='No comparable recent prices.';return}
 const q=f.qty.value*f.area.value*(1-f.loss.value/100)
 const x=q*left[2]-f.freight.value,y=q*right[2]-by('truck').value
 node.textContent='Selected market ('+left[0]+') '+money(x)+' · Second market ('+right[0]+') '+money(y)+' · Difference '+money(Math.abs(x-y))
 }catch{node.textContent='Comparison unavailable.'}
}
function grid(table,headers,rows){
 table.replaceChildren()
 const head=table.createTHead().insertRow()
 for(const h of headers){const th=document.createElement('th');th.textContent=h;head.append(th)}
 const body=table.createTBody()
 for(const row of rows){
  const tr=body.insertRow()
  for(const val of row){
   const cell=tr.insertCell()
   cell.textContent=val
   if(String(val).startsWith('−₹'))cell.className='negative'
  }
 }
}
function showTools(v,qty,cost){
 const offers=data.offers, demo=v.key.startsWith('demo')
 by('basis').textContent=(demo?'Simulated markets':'Imported prices, matching variety and grade')+' · '+(data.latest||'No date')+' · '+v.crop+' · '+qty.toFixed(2)+' q. Uses latest modal prices. Each trip starts at the same transport cost. Adjust the amounts below for each route.'
 const rates=by('rates')
 rates.replaceChildren()
 const inputs=offers.map(o=>{
  const label=document.createElement('label'), input=document.createElement('input')
  label.textContent=o.name+' · ₹'
  input.type='number';input.min='0';input.value=v.freight;input.step='any'
  input.oninput=rank
  label.append(input);rates.append(label)
  return input
 })
 let sorted=[]
 function rank(){
  const goal=by('target').value
  const netGoal=by('profit').value
  by('needed').textContent=netGoal!==''&&+netGoal>=0?'Selected plan needs ₹'+(Math.ceil((cost+Number(netGoal))/qty*100)/100).toFixed(2)+'/q to earn '+money(+netGoal)+' after all costs.':''
  const valid=inputs.every(i=>i.value!==''&&i.validity.valid)&&(!goal||+goal>=0)
  sorted=valid?offers.map((o,i)=>({...o,trip:+inputs[i].value,net:o.price*qty-v.cost-inputs[i].value})).sort((a,b)=>b.net-a.net):[]
  by('exportOffers').disabled=!sorted.length
  by('winner').textContent=!valid?'Enter a non-negative cost for each trip and a valid price.':!sorted.length?'No matching quotes.':'Highest net · '+sorted[0].name+' · '+money(sorted[0].net)+(goal?'   |   '+sorted.filter(o=>o.price>=+goal).length+' of '+sorted.length+' meet the target price.':'')
  grid(by('board'),['Market','Price / q','Transport','Net result','Target'],sorted.map(o=>[o.name,money(o.price),money(o.trip),money(o.net),goal?(o.price>=+goal?'Met':'Below'):'—']))
 }
 by('target').oninput=by('profit').oninput=rank
 rank()
 by('exportOffers').onclick=()=>{
  const csv=[['Source','Date','Crop','Market','Quintals','INR/q','Transport INR','Farm cost INR','Net INR'],...sorted.map(o=>[demo?'Simulated':'Archive',o.date,v.crop,o.name,qty.toFixed(3),o.price,o.trip,v.cost,o.net.toFixed(2)])]
  const escape=x=>'"'+(typeof x==='string'&&/^[\s]*[=+@-]/.test(x)&&!Number.isFinite(+x)?"'":"")+String(x).replaceAll('"','""')+'"'
  const blob=new Blob(['\ufeff'+csv.map(row=>row.map(escape).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download=v.crop+'-market-ranking.csv';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 const p=+v.manual||data.plans[0].forecast?.price
 by('stress').replaceChildren()
 by('stressInfo').textContent=p?'Net income with fixed costs of '+money(cost)+'. Columns vary the '+(v.manual?'test':'estimated harvest')+' price by 15%. Rows vary saleable yield by 20%.':'Enter a test price to compare scenarios without a forecast.'
 if(p){
  const prices=[.85,1,1.15].map(m=>p*m)
  grid(by('stress'),['Saleable yield',...prices.map(x=>'₹'+x.toFixed(2)+'/q')],[.8,1,1.2].map(m=>[(qty*m).toFixed(2)+' q',...prices.map(x=>money(x*qty*m-cost))]))
 }
}
calculate()
