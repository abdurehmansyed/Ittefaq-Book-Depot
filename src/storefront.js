const get=s=>document.querySelector(s)
export const bookInterval=2500 // milliseconds between automatic book turns

// Store hours always use the shop's time zone, including for visitors abroad.
export function storeHours(){
  const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Karachi',hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
  const clock=get('.pakistan')
  const signs=document.querySelectorAll('.trading')
  let timer
  function refresh(){
    clearTimeout(timer)
    const now=new Date()
    const local=formatter.format(now)
    const hour=Number(local.slice(0,2))
    const open=hour>=6&&hour<21
    const change=open?'Closes at 9:00 PM':hour<6?'Opens at 6:00 AM':'Opens tomorrow at 6:00 AM'
    for(const sign of signs){
      const state=open?'Open now':'Closed'
      if(sign.querySelector('b').textContent!==state){
        sign.dataset.open=String(open)
        sign.querySelector('b').textContent=state
      }
      const info=sign.querySelector('span')
      if(info.textContent!==change)info.textContent=change
    }
    clock.dateTime=local
    clock.textContent=(hour%12||12)+local.slice(2)+(hour>=12?' PM':' AM')+' PKT'
    timer=setTimeout(refresh,60000-now.getTime()%60000+12)
  }
  refresh()
  window.addEventListener('pageshow',refresh)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
}

export function overlay(dialog){
  const active=document.querySelector('dialog[open]')
  if(active)active.close()
  dialog.showModal()
}
export function discovery(rail,library,courses,fiction,packs,rackets){
  const finder=get('#finder')
  const input=finder.querySelector('input')
  const list=finder.querySelector('.matches')
  const noResults=finder.querySelector('.no-results')

  for(const dialog of document.querySelectorAll('dialog')){
    dialog.querySelector('.dismiss').onclick=()=>dialog.close()
    dialog.addEventListener('click',e=>{
      if(e.target===dialog||e.target.closest('a[href^="#"]'))dialog.close()
    })
  }

  const catalog=[
    ['books','School books','textbooks class english school list punjab'],
    ['model-papers','Model papers','scholar model papers past papers solved exams punjab board practice physics english chemistry biology'],
    ['helping-books','Helping books','class college guides scholar punjab 2026 chemistry physics mathematics maths biology notes'],
    ['bs-books','BS books','university bachelor semester course degree books functional english'],
    ['novels','Urdu & English novels','fiction literature urdu english novel ناول'],
    ['university','University books','bachelor semester higher education course degree'],
    ['registers','Registers & copies','registers ittefaq copies school copy eagle'],
    ['notebooks','Ittefaq notebooks','notes copies writing journals'],
    ['stationery','Stationery','pencils erasers sharpeners pens rulers geometry stationary'],
    ['art','Paints & colours','colors painting art brushes colouring systems coloring systems drawing pencils'],
    ['bags','School & college bags','bags backpacks bookbags backpack rucksack school college laptop canvas flap pockets roll top black orange daisy navy blue red lilac pink varsity'],
    ['uniforms','School uniforms','government higher secondary school ghss djps district jinnah public school iqbal public school ips pinstripe checked shirts ties trousers'],
    ['coats','School coats','blue navy grey gray blazers winter uniforms district jinnah djps iqbal'],
    ['sweaters','Sweaters','blue navy grey gray pullovers winter school uniforms'],
    ['caps','School caps','school uniforms hats'],
    ['sports','Sports gear','football cricket balls bats sports'],
    ['badminton','Badminton rackets','sports badminton racket rackets racquet racquets power premium speed all round practice grip smash feather head light heavy match doubles'],
    ['shuttles','Nylon shuttles','gs tournament nylon badminton shuttlecock box sports'],
    ['printing','Printing & photocopies','printing photocopy print photocopier services documents assignments copies'],
    ['visit','Store hours & directions','address phone location google maps call open closed king road near ghss sohawa mandi bahauddin']
  ]
  const thumbs={
    bags:'#bags .pack img',badminton:'#badminton .racquet img',
    books:'#books .textbook img','model-papers':'[data-cover="paper11"] img',
    'helping-books':'#helping-books img',coats:'.clothes .blazer img',sweaters:'.clothes img:nth-child(4)'
  }
  const entries=catalog.map(([id,title,keywords])=>{
    const target=document.getElementById(id)
    const row=document.createElement('a')
    row.href='#'+id
    const photo=thumbs[id]?get(thumbs[id]):target.querySelector('.product video,.product img')
    row.innerHTML='<span></span><b></b><svg class="icon" aria-hidden="true"><use href="#move"/></svg>'
    if(photo){
      const thumb=new Image()
      thumb.loading='lazy'
      thumb.decoding='async'
      thumb.src=photo.dataset.poster||photo.poster||photo.src
      thumb.alt=''
      row.firstChild.append(thumb)
    }else if(id==='bs-books'||id==='novels'){
      const thumb=new Image()
      thumb.loading='lazy'
      thumb.alt=''
      thumb.src=(id==='novels'?fiction:courses).books[0].src
      row.firstChild.append(thumb)
    }else row.firstChild.innerHTML='<svg class="icon" aria-hidden="true"><use href="#pin"/></svg>'
    list.append(row)
    row.addEventListener('click',()=>{
      const {grade,subject}=parse()
      const search=input.value.toLowerCase()
      if(id==='bags')packs.pick(/roll/.test(search)?5:/black|laptop/.test(search)?4:/college|canvas|flap/.test(search)?3:/red|navy|varsity/.test(search)?2:/daisy|pink|lilac/.test(search)?1:0)
      if(id==='badminton')rackets.pick(/heavy|power|smash/.test(search)?2:/speed|light|doubles/.test(search)?1:/practice|all.round/.test(search)?3:0)
      if(id==='novels'){
        const lang=/english/i.test(input.value)?'en':'ur'
        fiction.pick(fiction.books.find(book=>book.lang===lang))
      }
      if(id==='bs-books')courses.pick(courses.books[0])
      if(id==='model-papers')rail.pick(grade>=4&&grade<=12?grade-4:7)
      if(id==='helping-books')library.pick((grade===12?4:0)+subject,grade)
      if(id==='uniforms'){
        const idx=/iqbal|ips|checked/.test(search)?1:/ghss|government|solid/.test(search)?2:0
        target.querySelectorAll('.choices button')[idx].click()
      }
    })
    return {id,title,row,keywords:title.toLowerCase()+' '+keywords}
  })
  const normalize=s=>s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
  const titles=[courses,fiction].flatMap(shelf=>shelf.books.map(book=>{
    const {title,author,lang,spine,src}=book
    const category=lang==='bs'?'BS books':lang==='en'?'English novels':'Urdu novels ناول'
    const row=document.createElement('a')
    row.className='library-result'
    row.href=lang==='bs'?'#bs-books':'#novels'
    row.innerHTML='<span><img alt="" loading="lazy"></span><b></b><svg class="icon" aria-hidden="true"><use href="#move"/></svg>'
    const caption=row.querySelector('b')
    caption.textContent=title+(lang==='ur'?' · '+spine:'')
    const subtitle=document.createElement('small')
    subtitle.textContent=author
    caption.append(subtitle)
    row.hidden=true
    row.onclick=()=>shelf.pick(book)
    list.append(row)
    return {row,src,keywords:normalize([title,author,spine,category].join(' '))}
  }))
  function parse(){
    const query=input.value.trim().toLowerCase().replace(/(\d+)(?:st|nd|rd|th)\b/g,'$1')
    const grade=Number(query.match(/(?:^|\D)(\d{1,2})(?!\d)/)?.[1])
    const words=query.replace(/\b(class|grade)\s*/g,'').replace(/\b\d{1,2}\b/g,'').split(/[\s\-]+/).filter(Boolean)
    const subject=/phys/.test(query)?1:/math/.test(query)?2:/bio/.test(query)?3:0
    return {grade,subject,words}
  }
  function filter(){
    const {grade,subject,words}=parse()
    let results=0
    const search=normalize(input.value).split(' ').filter(Boolean)
    for(const {keywords,row,src} of titles){
      row.hidden=!search.length||!search.every(word=>keywords.includes(word))
      if(row.hidden)continue
      const image=row.querySelector('img')
      if(!image.hasAttribute('src'))image.src=src
      results++
    }
    for(const {id,title,row,keywords} of entries){
      const byClass=grade>=1&&grade<=14
      const match=!Number.isFinite(grade)||byClass&&(id==='helping-books'||id==='model-papers'&&grade>=4&&grade<=12||id==='books'&&grade<=12)
      row.hidden=!match||!words.every(word=>keywords.includes(word))
      if(!row.hidden){
        row.querySelector('b').textContent=title+(byClass?' · Class '+grade:'')
        if(id==='model-papers')row.querySelector('img').src=get('[data-cover="paper'+(grade>=9&&grade<=12?grade:11)+'"] img').src
        if(id==='helping-books')row.querySelector('img').src=document.querySelectorAll('#helping-books img')[subject+(grade===12?4:0)].src
        results++
      }
    }
    noResults.hidden=results!==0
    list.scrollTop=0
  }
  function open(){
    input.value=''
    filter()
    overlay(finder)
    input.focus({preventScroll:true})
  }
  get('.find-store').onclick=open
  input.oninput=filter
  finder.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      e.preventDefault()
      e.stopPropagation()
      finder.close()
      return
    }
    if(e.key==='Enter'&&e.target===input){
      e.preventDefault()
      list.querySelector('a:not([hidden])')?.click()
    }
    if(['ArrowUp','ArrowDown'].includes(e.key)){
      const rows=Array.from(list.querySelectorAll('a:not([hidden])'))
      const i=rows.indexOf(document.activeElement)+(e.key==='ArrowUp'?-1:1)
      e.preventDefault()
      ;(rows[i]||input).focus()
    }
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!document.querySelector('dialog[open]')){
      e.preventDefault()
      open()
    }
  })
}
