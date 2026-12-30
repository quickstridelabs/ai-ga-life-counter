const $ = s => document.querySelector(s)
const key='quickstride.ga.v1'
const fresh=()=>[1,2].map(i=>({name:'Player '+i,damage:0,life:null}))
let state={players:fresh(),log:[],table:false}
try { state=JSON.parse(localStorage.getItem(key))||state } catch {}
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
function scene(side){
  let seed=side+45
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647
  let art=''
  for(let i=0;i<170;i++){
    const x=rnd()*800,y=rnd()*680,r=rnd()*1.6
    art+='<circle fill="var(--accent)" opacity="'+rnd()+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>'
    if(i%10===0)art+='<path fill="var(--accent)" d="M'+x+' '+y+'l2 6 4 1-4 1-2 6-1-6-5-1 5-1Z"/>'
  }
  for(let layer=0;layer<5;layer++){
    let path='M0 1000',noise=0
    for(let i=0;i<=200;i++){
      noise=noise*.89+(rnd()-.5)*24
      const x=i*4,y=700+layer*64-260*Math.pow(Math.abs(x-400)/400,1.8)+noise+Math.sin(i*.11+layer*2)*38
      path+='L'+x+' '+y
      if(layer>=3 && rnd()>.4){
        let h=(25+rnd()**3*120)*(Math.abs(x-400)/400+.2)
        art+='<path fill="var(--ink)" opacity=".85" transform="translate('+x+' '+(y+12)+') scale('+h/100+')" d="M0 -100 -8 -67 -4 -70 -14 -42 -8 -46 -20 -16 -12 -20 -24 0H24L12 -20 20 -16 8 -46 14 -42 4 -70 8 -67Z"/>'
      }
    }
    art+='<path fill="var(--ink)" opacity="'+(.22+layer*.18)+'" d="'+path+'L800 1000Z"/>'
  }
  return '<svg aria-hidden="true" class="scene" viewBox="0 0 800 1000" preserveAspectRatio="none">'+art+'</svg>'
}
function emblem(i){
  let rays=''
  for(let a=0;a<360;a+=15)rays+='<path transform="rotate('+a+' 50 50)" d="M50 20V'+(a%45?14:3)+'"/>'
  return '<svg class="emblem" aria-hidden="true" viewBox="0 0 100 100" stroke="currentColor" fill="none" stroke-width="1.6">'+(i?'<path fill="currentColor" d="M54 18A33 33 0 1 0 82 59 29 29 0 0 1 54 18Z"/><path fill="currentColor" d="M67 15 70 30 81 33 70 36 67 50 64 36 53 33 64 30Z M89 42l1 5 5 1-5 1-1 5-1-5-5-1 5-1Z"/>':rays+'<circle cx="50" cy="50" r="25"/><circle fill="currentColor" cx="50" cy="50" r="20"/>')+'</svg>'
}
const panels=state.players.map((_,i)=>{
  const section=document.createElement('section')
  section.innerHTML=scene(i)+'<div class="panel"><div class="identity">'+emblem(i)+'<button class="name"><span></span>'+icon('M4 16 16 4a3 3 0 0 1 4 4L8 20l-5 1Z M14 6l4 4')+'</button></div><div class="score"><output aria-live="polite"></output><div class="caption">Damage</div></div><div class="controls"></div><button class="limit">'+icon('M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z')+'<span></span></button></div>'
  $('main').append(section)
  for(const n of [-5,-1,1,5]){
    const b=document.createElement('button')
    b.textContent=({'-5':'−5','-1':'−',1:'+',5:'+5'})[n]
    b.setAttribute('aria-label',(n<0?'Remove ':'Add ')+Math.abs(n)+' damage')
    b.onclick=()=>adjust(i,n)
    section.querySelector('.controls').append(b)
  }
  section.querySelectorAll('.name,.limit').forEach(b=>b.onclick=()=>edit(i))
  return section
})
function render(){
  document.body.classList.toggle('table',state.table)
  $('#flip').setAttribute('aria-pressed',state.table)
  $('#undo').disabled=!state.log.length
  panels.forEach((s,i)=>{
    const p=state.players[i]
    s.setAttribute('aria-label',p.name)
    s.querySelector('.name span').textContent=p.name
    s.querySelector('output').textContent=p.damage
    s.querySelector('.limit span').textContent=p.life===null?'Set life':Math.max(0,p.life-p.damage)+' / '+p.life+' life'
    s.querySelector('.limit').classList.toggle('warn',p.life!==null && p.damage>=p.life)
    s.querySelectorAll('.controls button').forEach((b,j)=>b.disabled=j<2?!p.damage:p.damage===999)
  })
  try{localStorage.setItem(key,JSON.stringify(state))}catch{}
}
function commit(label,next){
  state.log.unshift({label,previous:state.players})
  state.log.length=Math.min(200,state.log.length)
  state.players=next
  render()
}
function adjust(i,n){
  const next=structuredClone(state.players),p=next[i],old=p.damage
  p.damage=Math.min(999,Math.max(0,old+n))
  if(old!==p.damage)commit(p.name+' · '+old+' → '+p.damage+' damage',next)
}
const dialog=$('dialog'),body=$('#body')
function openDialog(title,html,action,submit){
  $('h2').textContent=title
  body.innerHTML=html
  $('#cancel').textContent=action?'Cancel':'Close'
  $('#ok').hidden=!action
  $('#ok').textContent=action||''
  $('form').onsubmit=e=>{e.preventDefault();if(submit)submit();dialog.close()}
  dialog.showModal()
}
function edit(i){
  const p=state.players[i]
  openDialog('Player settings','<label>Name<input id="nickname" required maxlength="22"></label><label>Champion life (optional)<input id="life" type="number" inputmode="numeric" min="1" max="999" placeholder="Enter life stat"></label><label>Damage<input id="damage" type="number" inputmode="numeric" min="0" max="999" required></label>','Save',()=>{
    const next=structuredClone(state.players)
    next[i]={name:$('#nickname').value.trim()||p.name,life:Number($('#life').value)||null,damage:Number($('#damage').value)}
    if(JSON.stringify(next)!==JSON.stringify(state.players))commit(p.name+' · settings updated',next)
  })
  $('#nickname').value=p.name
  $('#life').value=p.life??''
  $('#damage').value=p.damage
}
$('#cancel').onclick=()=>dialog.close()
$('#undo').onclick=()=>{if(state.log.length){state.players=state.log.shift().previous;render()}}
$('#history').onclick=()=>{
  openDialog('Match history',state.log.length?'':'No changes yet.')
  for(const event of state.log){
    const line=document.createElement('div')
    line.className='event'
    line.textContent=event.label
    body.append(line)
  }
}
$('#roll').onclick=()=>openDialog('Die roll','<div class="die">'+(1+Math.floor(Math.random()*6))+'</div>')
$('#flip').onclick=()=>{state.table=!state.table;render()}
$('#reset').onclick=()=>openDialog('Reset damage?','Both players return to zero damage. Names and life settings stay the same.','Reset',()=>commit('Damage reset',state.players.map(p=>({...p,damage:0}))))
$('#full').hidden=!document.fullscreenEnabled
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
document.addEventListener('keydown',e=>{
  if(dialog.open||e.metaKey||e.ctrlKey||e.altKey)return
  const k=e.key.toLowerCase()
  if(k==='z')$('#undo').click()
  if(['a','d','arrowleft','arrowright'].includes(k)){
    e.preventDefault()
    adjust(k.length===1?0:1,(k==='a'||k==='arrowleft'?-1:1)*(e.shiftKey?5:1))
  }
})
render()
