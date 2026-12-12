import re,sys,os
D=os.path.dirname(os.path.abspath(__file__))
rd=lambda p:open(os.path.join(D,p),encoding='utf-8').read()
s=rd('src/app.html')
def rep(old,new,cnt=1):
    global s
    if s.count(old)!=cnt: sys.exit(f'PATCH FAIL ({s.count(old)}x): {old[:90]}')
    s=s.replace(old,new)
# head
s=re.sub(r'<meta name="claude:search"[^>]*>\n','',s)
rep('<title>Atlas −80 °C</title>','''<title>Crioteca · Lab. de Biotecnologia · CCSM-IAC</title>
<meta name="description" content="Mapa 3D das amostras, reagentes e soluções do Laboratório de Biotecnologia do Centro de Citricultura Sylvio Moreira (IAC).">
<meta name="theme-color" content="#123629">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icons/icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Crioteca">''')
rep('family=IBM+Plex+Mono:wght@500;600&','family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;1,9..144,400&family=IBM+Plex+Mono:wght@500;600&')
rep('</style>\n</head>',rd('src/gate.css')+rd('src/scan.css')+rd('src/theme.css')+rd('src/estufa.css')+'</style>\n</head>')
rep('<body>\n','<body>\n'+rd('src/gate.html'))
rep('<b>Atlas −80 °C</b>','<b>Crioteca</b>')
rep('<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>',
    rd('src/extra.html')+rd('src/scan.html')+rd('src/estufa.html')+'<script src="config.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>')
# app logic
rep("const LS='atlas80.v2';","const LS='atlas80.v2';\nconst LIVE=!!(window.ATLAS_CFG&&ATLAS_CFG.supabaseUrl&&ATLAS_CFG.supabaseKey&&window.supabase);\nconst CLOCK='<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 12a9 9 0 1 0 3-6.7\"/><path d=\"M3 4v5h5\"/><path d=\"M12 7v5l3 2\"/></svg>';\nconst HB=spec=>LIVE?`<button type=\"button\" class=\"hbtn\" data-hist='${esc(JSON.stringify(spec))}' title=\"Histórico: quem fez o quê\" aria-label=\"Ver histórico\">${CLOCK}</button>`:'';")
rep("try{const j=JSON.parse(localStorage.getItem(LS)","if(LIVE){samples=[];items=[]}else try{const j=JSON.parse(localStorage.getItem(LS)")
rep("const saveLocal=()=>{try{","const saveLocal=()=>{if(LIVE)return;try{")
rep("const syncTxt=()=>mode==='db'?","const syncTxt=()=>LIVE?'Os dados ficam no banco do laboratório e aparecem na hora para todos com acesso aprovado. Cada mudança fica registrada no histórico.':mode==='db'?")
rep("function failW(e){","function failW(e){if(e&&(e.code==='42501'||/row-level security/i.test(e.message||''))){toast('Sem permissão para salvar. Seu acesso pode ter sido retirado; entre de novo.');return}if(e&&/JWT|token/i.test(e.message||'')){toast('Sua sessão expirou. Recarregue a página e entre de novo.');return}")
rep("fS.resp.value=x?x.resp:lastResp;","fS.resp.value=x?x.resp:(lastResp||(window.atlasUser?(atlasUser.nome||atlasUser.username):''));")
# history buttons
rep('<span class="pos mono">${posN(x)}</span></div>','<span style="display:flex;gap:8px;align-items:center"><span class="pos mono">${posN(x)}</span>${HB({t:\'samples\',id:x.id,title:\'Histórico da amostra\',sub:x.nome})}</span></div>')
rep('<h3>${esc(si.nome)}</h3>','<div class="ttl"><h3>${esc(si.nome)}</h3>${HB({t:\'items\',id:si.id,title:\'Histórico do reagente\',sub:si.nome})}</div>')
rep("h+=`<h2>${esc(boxN(st.s,st.r,st.d,st.b))}</h2>","h+=`<div class=\"ttl\"><h2>${esc(boxN(st.s,st.r,st.d,st.b))}</h2>${HB({box:{eq:cfg.id,s:st.s,r:st.r,d:st.d,b:st.b},title:'Histórico da caixa',sub:boxN(st.s,st.r,st.d,st.b)+' · amostras que entraram, mudaram ou saíram'})}</div>")
rep("h+=`<h2>${esc(cfg.nome)}</h2>","h+=`<div class=\"ttl\"><h2>${esc(cfg.nome)}</h2>${HB({t:'equip',id:cfg.id,title:'Histórico do equipamento',sub:cfg.nome})}</div>")
rep("h+=`<h2>${esc(env.nome)}</h2><p class=\"sub\">${env.equip.length} equipamento(s)</p>","h+=`<div class=\"ttl\"><h2>${esc(env.nome)}</h2>${HB({all:true,title:'Atividade recente'})}</div><p class=\"sub\">${env.equip.length} equipamento(s)</p>")
rep("$('#panel').addEventListener('click',e=>{\n","$('#panel').addEventListener('click',e=>{\n  const hb=e.target.closest('[data-hist]');if(hb){if(window.atlasHist)atlasHist(JSON.parse(hb.dataset.hist));return}\n")
# import items too
rep("if(t[0]==='{'){const j=JSON.parse(t);","if(t[0]==='{'){const j=JSON.parse(t);impItems=(j.items||[]).map(cleanI);")
rep("let list=[];\n  try{","let list=[],impItems=[];\n  try{")
rep("  putC();$('#dlgD').close();$('#imp').value='';","  for(const it of impItems)await putI(it);\n  putC();$('#dlgD').close();$('#imp').value='';")
# connect -> supabase
i=s.index('async function connect(){');j=s.index('let started=false;',i)
s=s[:i]+rd('src/connect.js')+'\n'+s[j:]
rep("(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(go1);setTimeout(go1,1500);",
    rd('src/scan.js')+rd('src/estufa.js')+"\nwindow.atlasToast=toast;\nwindow.atlasBoot=()=>{(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(go1);setTimeout(go1,1500)};")
rep('</script>\n</body>','</script>\n<script>\n'+rd('src/gate.js')+'</script>\n<script>if(\'serviceWorker\' in navigator&&location.protocol===\'https:\')addEventListener(\'load\',()=>navigator.serviceWorker.register(\'sw.js\').catch(()=>{}));</script>\n</body>')
open(os.path.join(D,'..','index.html'),'w',encoding='utf-8').write(s)
print('built',len(s))
