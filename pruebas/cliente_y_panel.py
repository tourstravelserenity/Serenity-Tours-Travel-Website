import os
from playwright.sync_api import sync_playwright
from PIL import Image
Image.frombytes('RGB',(900,1200),os.urandom(3240000)).save('/tmp/c.jpg','JPEG',quality=80);Image.new('RGB',(3000,4000),'#aaccdd').save('/tmp/g.png');open('/tmp/malo.jpg','w').write('no soy imagen')
X='Ballenas jorobadas + Samaná + Cayo Levantado';SID='ballenas-jorobadas-samana-cayo-levantado_2027-02-28'
ok=lambda t,a,e=True:print('OK ' if a==e else 'MAL',t,'' if a==e else (a,'esperado',e))
with sync_playwright() as p:
    n=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=n.new_context(viewport={'width':390,'height':850},locale='es-DO',permissions=['clipboard-read','clipboard-write'],accept_downloads=True);g=c.new_page();g.on('pageerror',lambda e:print('ERR panel',e));g.on('console',lambda m:m.type=='error' and '401' not in m.text and print('consola panel',m.text[:150]));g.goto('http://localhost:8799/panel/')
    g.fill('#clave','mala-clave-mala');g.click('#b-ent');g.wait_for_timeout(500);print('clave mala:',g.inner_text('#ent-e'));g.fill('#clave','prueba-local-123456');g.click('#b-ent');g.wait_for_timeout(900)
    api=lambda u,b,m='POST':g.evaluate("async([u,b,m])=>(await fetch(u,{method:m,headers:{'content-type':'application/json'},body:JSON.stringify(b)})).json()",[u,b,m])
    todo=lambda:g.evaluate("fetch('/api/panel/todo').then(r=>r.json())")
    api('/api/panel/config/pago',{'texto':'Banco Prueba\nCuenta corriente: 000'},'PUT')
    def nuevo(w=390,h=850,ctx=None):
        a=(ctx or n.new_context(viewport={'width':w,'height':h},locale='es-DO')).new_page();a.on('pageerror',lambda e:print('ERR web',e));a.on('console',lambda m:m.type=='error' and print('consola web',m.text[:160]));a.goto('http://localhost:8799/');a.wait_for_timeout(900);return a
    # tamaños
    for w in(320,360,390,768,1024,1366,1920):
        a=nuevo(w,800);ok(f'web {w} sin desborde',a.evaluate('document.documentElement.scrollWidth-innerWidth')<=0);a.click('#ya summary');r=a.evaluate("[...document.querySelectorAll('a,button,input,select,textarea')].filter(e=>e.offsetParent&&!e.closest('label')&&!e.closest('details')&&!(e.innerText||e.getAttribute('aria-label')||e.labels?.length||'').toString().trim()).length");ok(f'web {w} controles con nombre',r,0);a.close()
        g.set_viewport_size({'width':w,'height':800});g.wait_for_timeout(80);ok(f'panel {w} sin desborde',g.evaluate('document.documentElement.scrollWidth-innerWidth')<=0)
    g.set_viewport_size({'width':390,'height':850})
    # imágenes y enlaces
    a=nuevo();a.evaluate("async()=>{for(let y=0;y<document.body.scrollHeight;y+=400){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}}");a.wait_for_timeout(600);a.evaluate("async()=>{for(let k=0;k<40&&[...document.images].some(i=>i.offsetParent&&!i.naturalWidth);k++)await new Promise(r=>setTimeout(r,200))}");ok('fotos cargadas',a.evaluate("[...document.images].filter(i=>i.offsetParent&&!i.naturalWidth).map(i=>i.src)"),[]);ok('fotos con texto',a.evaluate("[...document.images].filter(i=>!i.hasAttribute('alt')).length"),0);ok('anclas',a.evaluate("[...document.querySelectorAll('a[href^=\"#\"]')].filter(x=>x.hash&&!document.querySelector(x.hash)).map(x=>x.hash)"),[]);ok('ids repetidos',a.evaluate("(l=>l.filter((x,i)=>l.indexOf(x)!==i))([...document.querySelectorAll('[id]')].map(e=>e.id))"),[])
    # flujo con vacíos, texto raro y doble toque
    a.click('[data-r=ballenas]');a.wait_for_timeout(300);a.click('#b-sig');print('vacío 1:',a.inner_text('#av'));a.select_option('#r-par',index=1);a.fill('#r-num','2');a.dispatch_event('#r-num','change');a.click('#b-sig');a.click('#b-sig');print('vacío 2:',a.inner_text('#av'))
    a.fill('#r-nom','<img src=x onerror=alert(1)> O\'Neil "Ñ"');a.fill('#r-tel','809 555');a.fill('#a-0','<b>Eva</b>');a.fill('#e-0','45');a.fill('#r-emn','M');a.fill('#r-emt','8095550101');a.select_option('#r-sas','si');a.click('#b-sig');print('mal 2:',a.inner_text('#av'))
    a.fill('#r-tel','(809) 555-0177');a.fill('#e-0','');a.fill('#r-sal2','Asma; "fuerte"');a.click('#b-sig');a.reload();a.wait_for_timeout(1000);print('tras recargar, paso:',a.evaluate("document.querySelector('#pas [aria-current=step]').innerText"),a.input_value('#r-nom')[:12])
    a.check('#r-reg');a.check('#r-fot');a.evaluate("()=>{const b=document.querySelector('#b-sig');b.click();b.click();b.click()}");a.wait_for_timeout(1500);ok('doble toque: una reserva',len([r for r in todo()['reservas'] if '0177' in r['telefono']]),1)
    cod=a.inner_text('#pg-d').split('código es ')[1][:9]
    a.reload();a.wait_for_timeout(1500);ok('recargar en el pago vuelve al pago',a.is_visible('#pag'))
    a.set_input_files('#pg-f','/tmp/malo.jpg');a.wait_for_timeout(700);print('archivo malo:',a.inner_text('#pg-a'),a.is_disabled('#pg-e'));a.set_input_files('#pg-f','/tmp/g.png');a.wait_for_timeout(1200);ok('foto de 12 MP lista',a.is_disabled('#pg-e'),False)
    a.context.set_offline(True);a.click('#pg-e');a.wait_for_timeout(700);print('sin internet:',a.inner_text('#pg-a'));a.context.set_offline(False);a.click('#pg-e');a.wait_for_timeout(1500);print('con internet:',a.inner_text('#pg-t'))
    # panel con ese cliente raro
    g.reload();g.wait_for_timeout(1000);ok('sin inyección en el panel',g.locator('.rv img[src=x], .ver img[src=x], .rv b b').count(),0);g.click('[data-vok]');g.wait_for_timeout(700);print('mensaje:',g.input_value('#w-msg')[:70]);g.click('#w-no')
    with g.expect_download() as dl:g.click('#b-csv')
    t=open(dl.value.path(),encoding='utf-8-sig').read();ok('CSV con acentos y sin romperse',"O'Neil" in t and 'Ñ' in t);print('  columnas:',t.split('\n')[0][:230])
    # agotada
    oc=g.evaluate("fetch('/api/cupos').then(r=>r.json()).then(d=>d.salidas[0].ocupados)");api('/api/panel/salidas/'+SID,{'cupo':oc},'PATCH');b=nuevo();print('agotada:',b.inner_text('#exc-ballenas .pre').replace('\n',' '),'|',b.inner_text('[data-r=ballenas]'),'|',b.inner_text('#i-cup'));b.locator('#exc-ballenas .pg').screenshot(path='/tmp/ag.png');api('/api/panel/salidas/'+SID,{'cupo':44},'PATCH')
    # la API falla: la web sigue sirviendo
    d=n.new_context(viewport={'width':390,'height':850},locale='es-DO').new_page();d.on('pageerror',lambda e:print('ERR',e));d.route('**/api/**',lambda r:r.abort());d.goto('http://localhost:8799/');d.wait_for_timeout(1200);ok('sin servidor se ven precio y botón',d.is_visible('.pre') and d.is_enabled('[data-r=ballenas]'))
    # panel: botones principales
    for i,x in(('b-new','dlg'),('b-sal','dls'),('b-pag','dlp'),('b-cod','dld')):
        g.click('#'+i);ok('abre '+x,g.evaluate(f"document.getElementById('{x}').open"));ok('cabe '+x,g.evaluate(f"(e=>e.scrollWidth-e.clientWidth)(document.getElementById('{x}'))")<=1);g.keyboard.press('Escape');g.wait_for_timeout(80)
    # borrar una salida con reservas, salida pasada
    print('borrar salida con reservas:',api('/api/panel/salidas/'+SID,{},'DELETE'));api('/api/panel/salidas/'+SID,{'fecha':'2026-12-20','limite':'2026-12-10'},'PATCH');e=nuevo();print('salida pasada → excursiones visibles:',e.locator('.exc').count(),'| form:',e.inner_text('#i-cup')[:90],'|',e.is_visible('#l-fec'));e.screenshot(path='/tmp/pas.png');e.evaluate("document.querySelector('#proxima').scrollIntoView({behavior:'instant'})");e.wait_for_timeout(300);e.screenshot(path='/tmp/pas.png');print('enlaces a #proxima:',e.evaluate("[...document.querySelectorAll('a[href=\"#proxima\"]')].filter(x=>x.offsetParent).length"),e.evaluate("document.querySelector('#proxima')?.offsetHeight"))
    g.click('#b-sale');g.wait_for_timeout(500);ok('salir cierra',g.is_visible('#clave'));print('api tras salir:',g.evaluate("fetch('/api/panel/todo').then(r=>r.status)"))
