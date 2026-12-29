import base64,io,os
from playwright.sync_api import sync_playwright
from PIL import Image
q=io.BytesIO();Image.frombytes('RGB',(300,300),os.urandom(270000)).save(q,'JPEG',quality=60);IMG='data:image/jpeg;base64,'+base64.b64encode(q.getvalue()).decode();X='Ballenas jorobadas + Samaná + Cayo Levantado';SID='ballenas-jorobadas-samana-cayo-levantado_2027-02-28'
ok=lambda t,a,e:print('OK ' if a==e else 'MAL',t,'' if a==e else (a,'esperado',e))
with sync_playwright() as p:
    n=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);g=n.new_context(viewport={'width':390,'height':850},locale='es-DO').new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto('http://localhost:8799/panel/');g.fill('#clave','prueba-local-123456');g.click('#b-ent');g.wait_for_timeout(900)
    api=lambda u,b,m='POST':g.evaluate("async([u,b,m])=>(await fetch(u,{method:m,headers:{'content-type':'application/json'},body:JSON.stringify(b)})).json()",[u,b,m])
    def R(c,k):return api('/api/reservar',{'codigo':c,'reglas':True,'fotos':True,'excursion':X,'fecha':'2027-02-28','personas':k,'nombre':'Cliente '+c[-1],'telefono':'809555010'+c[-1],'acompanantes':[{'n':'a%d'%i} for i in range(k-1)],'emergencia':'M, 8095550199'})
    E=lambda c:api('/api/estado',{'codigo':c,'telefono':'809555010'+c[-1]})
    # 1 el administrador edita una Nueva y luego el cliente corrige sus personas
    R('SER-AAAA2',1);g.reload();g.wait_for_timeout(900);g.locator('[data-ed=ser-aaaa2]').click();g.fill('#nota','x');g.click('#b-ok');g.wait_for_timeout(600);ok('cliente corrige de 1 a 3 tras una edición',R('SER-AAAA2',3)['total'],3*3600)
    # 2 cambio de precio con clientes ya apartados
    R('SER-AAAA3',2);api('/api/comprobante',{'codigo':'SER-AAAA3','telefono':'8095550103','imagen':IMG,'monto':'deposito'});ok('antes',E('SER-AAAA3')['total'],7200)
    s=next(x for x in g.evaluate("fetch('/api/panel/todo').then(r=>r.json())")['salidas']);api('/api/panel/salidas/'+SID,{'adulto':4200,'pv_precio':None,'depfijo':1500},'PATCH')
    ok('sube el precio: el que apartó conserva',E('SER-AAAA3')['total'],7200);ok('el que no ha pagado va al nuevo',E('SER-AAAA2')['total'],3*4200)
    g.reload();g.wait_for_timeout(900);t=g.locator('.rv',has_text='SER-AAAA3').inner_text();ok('panel también lo conserva','Total RD$7,200' in t,True)
    g.locator('[data-ed=ser-aaaa3]').click();g.wait_for_timeout(200);ok('al abrir Editar',g.input_value('#total'),'7200');g.fill('#personas','3');g.fill('#acompanantes','a0\na1');g.wait_for_timeout(200);print('   3 personas:',g.input_value('#total'),g.inner_text('#tot'));g.click('#b-no')
    api('/api/panel/salidas/'+SID,{'adulto':5000},'PATCH');ok('segundo cambio',E('SER-AAAA3')['total'],7200)
    api('/api/panel/codigos/prueba12',{'codigo':'<b>prueba12','pct':10,'nombre':'x'},'PUT');r=api('/api/descuento',{'descuento':'bprueba12','excursion':X,'fecha':'2027-02-28','codigo':'SER-ZZZZ2'});print('código raro:',r)
    print('error 404:',g.evaluate("fetch('/no-existe',{headers:{accept:'text/html'}}).then(async r=>[r.status,(await r.text()).length])"))
