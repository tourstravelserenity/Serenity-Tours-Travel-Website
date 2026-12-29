import json,datetime as D,base64,io,os
from playwright.sync_api import sync_playwright
from PIL import Image
B='http://localhost:8799';X='Ballenas jorobadas + Samaná + Cayo Levantado';O='/tmp/';h=(D.datetime.utcnow()-D.timedelta(hours=4)).date()
b=io.BytesIO();Image.frombytes('RGB',(300,300),os.urandom(270000)).save(b,'JPEG',quality=60);IMG='data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
with sync_playwright() as p:
    n=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);g=n.new_context(locale='es-DO').new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto(B+'/panel/');g.fill('#clave','prueba-local-123456');g.click('#b-ent');g.wait_for_timeout(900)
    api=lambda u,b=None,m='POST':g.evaluate("async([u,b,m])=>{const r=await fetch(u,{method:m,headers:{'content-type':'application/json'},body:b?JSON.stringify(b):undefined});return[r.status,await r.json()]}",[u,b,m])
    ok=lambda t,a,e:print('OK ' if a==e else 'MAL',t,'' if a==e else a)
    C=lambda:api('/api/cupos',None,'GET')[1]['salidas'];s=C();ok('una salida',len(s),1);s=s[0];ok('preventa cargada',[s[k] for k in('adulto','nino','pv_precio','pv_dep','pv_cupos','pv_hasta','pv_libres','pv_abierta','limite','ocupados')],[3800,1200,3600,1000,8,'2027-01-10',8,True,'2027-02-18',2])
    def R(i,k,ed=[]):
        j=api('/api/reservar',{'codigo':f'SER-AAAA{i}','reglas':True,'fotos':True,'excursion':X,'fecha':'2027-02-28','personas':k,'nombre':'P%d'%i,'telefono':'809555010%d'%i,'acompanantes':[{'n':'a%d'%q,'e':ed[q] if q<len(ed) else None} for q in range(k-1)],'emergencia':'M, 8095550199'})[1];return tuple(j.get(z) for z in('total','deposito','preventa'))
    P=lambda i:api('/api/comprobante',{'codigo':f'SER-AAAA{i}','telefono':'809555010%d'%i,'imagen':IMG,'monto':'deposito'});q=lambda:C()[0]['pv_libres']
    def vis(t):
        for w in(1366,390):
            a=n.new_context(viewport={'width':w,'height':850},locale='es-DO').new_page();a.on('pageerror',lambda e:print('ERR',e));a.on('response',lambda r:r.status>=400 and print(r.status,r.url));a.goto(B+'/');a.wait_for_timeout(1100);print(t,w,'|',a.inner_text('#exc-ballenas .pre').replace('\n',' '),'|',a.locator('#exc-ballenas .pvt').inner_text() if a.locator('.pvt').count() else '-',a.evaluate('document.documentElement.scrollWidth-innerWidth'),a.locator('.exc').count())
            H=a.evaluate('document.documentElement.scrollHeight')
            for y in range(0,H,500):a.evaluate(f'scrollTo(0,{y})');a.wait_for_timeout(25)
            a.evaluate("document.querySelectorAll('header').forEach(h=>h.style.position='static')");a.locator('#exc-ballenas').screenshot(path=O+f's_{t}{w}.png')
        return a
    ok('2 adultos + niño 5 + bebé 2',R(2,4,[None,5,2]),(2*3600+1200,3000,2));ok('sin pagar no gasta',q(),8);P(2);ok('quedan 6',q(),6)
    a=vis('abierta');a.click('[data-r=ballenas]');a.wait_for_timeout(300);a.fill('#r-num','2');a.select_option('#r-par',index=1);a.click('#b-sig');a.fill('#r-nom','Z');a.fill('#r-tel','8095550177');a.fill('#a-0','B');a.fill('#r-emn','M');a.fill('#r-emt','8095550101');a.select_option('#r-sas','no');a.click('#b-sig');print('form',a.inner_text('#i-tot').replace('\n',' '));a.check('#r-reg');a.check('#r-fot');a.click('#b-sig');a.wait_for_timeout(1200);print('pago',a.inner_text('#pg-t'),a.inner_text('#pg-m').replace('\n',' '))
    R(3,5);P(3);ok('queda 1',q(),1);ok('grupo de 2 con 1 en preventa',R(4,2),(7400,2000,1));P(4);ok('quedan 0',q(),0);ok('agotada: normal',R(5,2),(7600,2000,0));vis('agotada')
    g.reload();g.wait_for_timeout(900);print('panel',[t.replace('\n',' | ')[:330] for t in g.locator('.rv').all_inner_texts() if 'P2' in t or 'P4' in t])
    api('/api/panel/reservas/ser-aaaa3',{'estado':'cancelada'},'PATCH');ok('cancelar devuelve 5',q(),5)
    T=api('/api/panel/todo',None,'GET')[1];sid=T['salidas'][0];api('/api/panel/salidas/'+sid['id'],{'pv_hasta':str(h-D.timedelta(1))},'PATCH');ok('cerrada por fecha: normal',R(6,2),(7600,2000,0));vis('cerrada')
    ok('la preventa ya pagada se respeta',next(r['pv'] for r in api('/api/panel/todo',None,'GET')[1]['reservas'] if r['codigo']=='SER-AAAA2'),2)
    g.reload();g.wait_for_timeout(900);g.click('#b-sal');g.wait_for_timeout(200);print('campo panel',g.is_visible('#s_pv_dep'))
