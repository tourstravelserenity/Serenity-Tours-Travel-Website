import base64,io,os
from playwright.sync_api import sync_playwright
from PIL import Image
Image.frombytes('RGB',(300,300),os.urandom(270000)).save('/tmp/c.jpg','JPEG',quality=60);IMG='data:image/jpeg;base64,'+base64.b64encode(open('/tmp/c.jpg','rb').read()).decode();X='Ballenas jorobadas + Samaná + Cayo Levantado'
ok=lambda t,a,e:print('OK ' if a==e else 'MAL',t,'' if a==e else a)
with sync_playwright() as p:
    n=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);g=n.new_context(viewport={'width':390,'height':850},locale='es-DO').new_page();g.on('pageerror',lambda e:print('ERR panel',e));g.goto('http://localhost:8799/panel/');g.fill('#clave','prueba-local-123456');g.click('#b-ent');g.wait_for_timeout(900)
    api=lambda u,b,m='POST':g.evaluate("async([u,b,m])=>(await fetch(u,{method:m,headers:{'content-type':'application/json'},body:JSON.stringify(b)})).json()",[u,b,m])
    api('/api/panel/config/pago',{'texto':'Banco Prueba\nCuenta corriente: 000'},'PUT')
    def crea(nom,pct,cod=''):
        g.click('#b-cod');g.fill('#d-nom',nom);g.fill('#d-pct',str(pct));g.fill('#d-cod',cod);g.click('#d-ok');g.wait_for_timeout(500);t=g.locator('.cdg b').all_inner_texts();e=g.inner_text('#d-err');g.click('#d-no');return t,e
    print(crea('Ana Pérez',25,'ANA-TEST'),crea('Luis',25),crea('Eva',100,'EVA-LIBRE'));print('repetido:',crea('Otra',10,'ana test')[1])
    D=lambda c,cod='SER-ZZZZ2':api('/api/descuento',{'descuento':c,'excursion':X,'fecha':'2027-02-28','codigo':cod})
    ok('minúsculas y espacios',D('ana test').get('pct'),25);ok('no existe',D('XXXXXXX').get('error'),'Ese código no existe o ya no está disponible')
    def R(i,k,c='',ed=[]):
        j=api('/api/reservar',{'codigo':f'SER-AAAA{i}','reglas':True,'fotos':True,'excursion':X,'fecha':'2027-02-28','personas':k,'nombre':'P%d'%i,'telefono':'809555010%d'%i,'acompanantes':[{'n':'a%d'%q,'e':ed[q] if q<len(ed) else None} for q in range(k-1)],'emergencia':'M, 8095550199','descuento':c});return j.get('error') or tuple(j.get(z) for z in('estado','total','deposito','preventa'))
    ok('25% solo',R(2,1,'ANA-TEST'),('nueva',2850,1000,0));ok('ya usado',R(3,1,'ANA-TEST'),'Ese código ya se usó');ok('misma reserva puede corregir',R(2,2,'ANA-TEST'),('nueva',2850+3600,2000,1))
    ok('con niño de 5',R(2,2,'ANA-TEST',[5]),('nueva',2850+1200,2000,0))
    q=lambda:api('/api/panel/salidas/x',{},'PATCH') and g.evaluate("fetch('/api/cupos').then(r=>r.json()).then(d=>[d.salidas[0].pv_libres,d.salidas[0].ocupados])")
    a0=q();ok('100% con acompañante',R(4,2,'EVA-LIBRE'),('nueva',3600,1000,1))
    api('/api/panel/reservas/ser-aaaa4',{'estado':'cancelada'},'PATCH');ok('al cancelar se libera',D('EVA-LIBRE').get('pct'),100)
    # flujo real en la web con 100%
    def web(cod,k,shot=None):
        a=n.new_context(viewport={'width':390,'height':850},locale='es-DO').new_page();a.on('pageerror',lambda e:print('ERR web',e));a.goto('http://localhost:8799/');a.wait_for_timeout(900);a.click('[data-r=ballenas]');a.wait_for_timeout(300);a.fill('#r-num',str(k));a.dispatch_event('#r-num','change');a.select_option('#r-par',index=1);a.click('#b-sig')
        a.fill('#r-nom','Eva');a.fill('#r-tel','8095550177')
        for i in range(k-1):a.fill(f'#a-{i}','B')
        a.fill('#r-emn','M');a.fill('#r-emt','8095550101');a.select_option('#r-sas','no');a.click('#b-sig')
        a.fill('#r-dsc','NOEXISTE9');a.click('#b-dsc');a.wait_for_timeout(500);print('  malo:',a.inner_text('#m-dsc'))
        a.fill('#r-dsc',cod);a.click('#b-dsc');a.wait_for_timeout(500);print(' ',a.inner_text('#m-dsc'),'|',a.inner_text('#i-tot').replace('\n',' '),'|',a.inner_text('#b-sig'));
        if shot:a.locator('#form').screenshot(path=shot)
        a.check('#r-reg');a.check('#r-fot');a.click('#b-sig');a.wait_for_timeout(1300);print('  pago:',a.inner_text('#pag').replace('\n',' ')[:420],a.evaluate('document.documentElement.scrollWidth-innerWidth'));return a
    print('WEB 25% x2');c2=g.evaluate("fetch('/api/panel/todo').then(r=>r.json()).then(d=>d.codigos.find(c=>c.nombre==='Luis').codigo)");print(c2);web(c2,2,'/tmp/k1.png')
    print('WEB 100%');web('eva-libre',1);print('cupos antes/después',a0,q())
    g.reload();g.wait_for_timeout(900);[print(' panel:',t.replace('\n',' | ')[:330]) for t in g.locator('.rv').all_inner_texts() if 'Código' in t]
    g.locator('.rv',has_text='EVA-LIBRE').filter(has_text='Avisar').locator('[data-av]').click();print(g.input_value('#w-msg'));g.click('#w-no')
    # con descuento y comprobante
    api('/api/comprobante',{'codigo':'SER-AAAA2','telefono':'8095550102','imagen':IMG,'monto':'deposito'});j=api('/api/estado',{'codigo':'SER-AAAA2','telefono':'8095550102'});ok('saldo con descuento',(j['total'],j['pagado'],j['falta']),(4050,2000,2050))
    g.reload();g.wait_for_timeout(900);g.click('#b-cod');g.wait_for_timeout(300);print(g.inner_text('#d-lis').replace('\n',' | '));g.screenshot(path='/tmp/k2.png');print(g.evaluate("document.getElementById('dld').scrollWidth-document.getElementById('dld').clientWidth"))
    b=g.locator('.cdg',has_text='ANA-TEST');b.locator('[data-cp]').click();g.wait_for_timeout(500);print('pausa',g.locator('.cdg',has_text='ANA-TEST').inner_text()[:40]);
    ok('pausado',D('ANA-TEST').get('error'),'Ese código no existe o ya no está disponible')
    r=[D('mal%05d'%i).get('error') for i in range(14)];print('fuerza bruta:',r[-1])
