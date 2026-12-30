# Tienda: servidor, precios, combos, WhatsApp, giro y pantallas. Se corre con pruebas/correr.sh
import json,urllib.request
from urllib.parse import unquote
from playwright.sync_api import sync_playwright as P
B='http://localhost:8799'
def ok(n,x,y=True):print('OK ' if x==y else 'MAL',n,'' if x==y else (x,y))
class No(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*a):return None
def pide(p,h={}):
    try:r=urllib.request.build_opener(No).open(urllib.request.Request(B+p,headers=h))
    except urllib.error.HTTPError as e:r=e
    return r.status if hasattr(r,'status') else r.code,{k.lower():v for k,v in r.headers.items()},r.read()
# --- servidor
s,h,c=pide('/tienda/');ok('tienda abre',s,200);ok('sin versión vieja',h.get('cache-control'),'no-cache');ok('protección CSP',"default-src 'self'" in h.get('content-security-policy',''));ok('no se puede incrustar',h.get('x-frame-options'),'DENY')
ok('ya no está oculta',b'noindex' in c,False);ok('botella fuera',b'oculta:true' in c)
s,h,_=pide('/tienda');ok('/tienda lleva a /tienda/',(s in(301,302,307,308),h.get('location','').endswith('/tienda/')),(True,True))
ok('dirección mala da 404',pide('/tienda/nada')[0],404);ok('en el mapa del sitio',b'/tienda/' in pide('/sitemap.xml')[2]);ok('imagen para compartir',pide('/tienda/img/compartir.jpg')[1].get('content-type'),'image/jpeg')
ok('cupos sigue bien',pide('/api/cupos')[0],200);ok('panel protegido',pide('/api/panel/todo')[0],401);ok('panel no se indexa','noindex' in pide('/panel/')[1].get('x-robots-tag',''))
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    def nueva(w=390,h=844,**k):
        a=b.new_context(viewport={'width':w,'height':h},locale='es-DO',**k).new_page();a.on('pageerror',lambda e:print('ERR web',e));a.on('response',lambda r:r.status>=400 and print('ERR',r.status,r.url));a.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and print('ERR consola',m.text[:200]));return a
    T=lambda a,s:unquote(a.get_attribute(s,'href').split('text=')[1]);bar=lambda a:a.inner_text('#b-t').replace('\n',' ')
    # --- desde la portada
    a=nueva();a.goto(B+'/');a.wait_for_timeout(500);a.click('#tienda .btn');a.wait_for_url('**/tienda/');a.wait_for_timeout(900);ok('portada lleva a la tienda',a.title(),'Tienda Serenity')
    ok('WhatsApp correcto',a.evaluate("[...document.querySelectorAll('a[href*=\"wa.me\"]')].every(x=>x.href.startsWith('https://wa.me/18293480135'))"))
    # --- precios
    PR=dict(marea='1,095',ritmo='1,095',bruma='1,095',brisa='995',rumbo='895',orilla='995',sendero='495',huella='295')
    ok('productos en orden',a.evaluate("[...document.querySelectorAll('#lista .p')].map(x=>x.id)"),list(PR));ok('precios',{k:a.inner_text(f'#{k} .pre') for k in PR},{k:'RD$'+v for k,v in PR.items()})
    a.click('#marea [data-q]');ok('sin talla no abre WhatsApp',(a.inner_text('#marea .fal'),len(a.context.pages)),('Elige tu talla.',1));a.click('#marea [data-a]');ok('sin talla no agrega',a.is_visible('#bar'),False)
    a.check('#marea [value=M]',force=True);ok('mensaje de una pieza',T(a,'#marea [data-q]'),'Hola, me interesa la camiseta Marea, logo al frente, a color, talla M. Precio: RD$1,095')
    a.check('#huella [value=untono]',force=True);ok('mensaje del llavero',T(a,'#huella [data-q]'),'Hola, me interesa el llavero Huella, en un tono. Precio: RD$295')
    # --- fotos
    for i in PR:
        a.evaluate(f"document.querySelector('#{i}').scrollIntoView({{behavior:'instant'}})");a.wait_for_timeout(150)
        for d in('color','untono'):
            a.check(f'#{i} [value={d}]',force=True);a.wait_for_timeout(120);u=a.get_attribute(f'#{i} .foto img','src');ok(f'foto {i} {d}',(d in u,a.evaluate(f"document.querySelector('#{i} .foto img').decode().then(()=>true,()=>false)")),(True,True))
    a.evaluate("document.querySelector('#brisa').scrollIntoView({behavior:'instant'})");a.check('#brisa [value=atras]',force=True);a.wait_for_timeout(700);ok('Brisa por detrás',a.get_attribute('#brisa .foto img','src'),'img/brisa-atras.webp')
    a.click('#brisa .foto');ok('amplía',a.evaluate("document.querySelector('#zoom').open"));a.click('#z-x');ok('cierra',a.evaluate("document.querySelector('#zoom').open"),False)
    # --- cada color de camiseta: logo o eslogan, a color o en un tono, por los dos lados
    for i in('marea','ritmo','bruma'):
        r=[]
        for e in('logo','eslogan'):
            for d in('color','untono'):
                for l in('frente','atras'):
                    a.evaluate("x=>{for(const n of x){const e=document.querySelector(n);e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}))}}",[f'[name={i}-arte][value={e}]',f'[name={i}-dis][value={d}]',f'[name={i}-lado][value={l}]']);z=e if l=='frente' else {'logo':'eslogan','eslogan':'logo'}[e]
                    r.append(a.get_attribute(f'#{i} .foto img','src')==f'img/{i}-{z}-{d}-{l}.webp' and a.evaluate(f"document.querySelector('#{i} .foto img').decode().then(()=>true,()=>false)"))
        ok(f'8 fotos de {i}',r,[True]*8);ok(f'aviso de atrás {i}',a.inner_text(f'#{i} .otr'),'Atrás lleva el logo.')
        a.evaluate("x=>{for(const n of x){const e=document.querySelector(n);e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}))}}",[f'[name={i}-lado][value=frente]',f'[name={i}-dis][value=color]'])
    # --- giro
    a.evaluate("document.querySelector('#bruma .esc').scrollIntoView({block:'center',behavior:'instant'})");a.wait_for_timeout(1500);ok('botón Girar',a.is_visible('#bruma .gir'));r=a.locator('#bruma .foto').bounding_box();x,y=r['x']+70,r['y']+150
    a.mouse.move(x,y);a.mouse.down();a.mouse.move(x+10,y);a.mouse.move(x+90,y,steps=6);a.wait_for_timeout(300);ok('gira con el dedo',a.evaluate("document.querySelector('#bruma .esc').classList.contains('vol')"));a.mouse.up();a.wait_for_timeout(500);ok('girar no amplía',a.evaluate("document.querySelector('#zoom').open"),False)
    a.locator('#bruma .op label',has_text='Atrás').click();a.wait_for_timeout(1300);ok('termina de espalda',a.evaluate("[document.querySelector('#bruma .esc').classList.contains('vol'),document.querySelector('#bruma [name$=lado]:checked').value]"),[False,'atras'])
    # --- combos
    ok('regla',a.inner_text('#regla'),'Arma tu combo: ahorra RD$95 por cada pieza adicional. No aplica al llavero.')
    ok('combo Rumbo',a.inner_text('#k-t')+' '+a.inner_text('#k-p'),'Camiseta + gorra Rumbo RD$1,895 RD$1,990');a.check('#combo [value=brisa]',force=True);ok('combo Brisa',a.inner_text('#k-t')+' '+a.inner_text('#k-p'),'Camiseta + gorra Brisa RD$1,995 RD$2,090');a.check('#combo [value=rumbo]',force=True)
    # combo libre: cada pieza con su diseño
    kt=lambda:(a.inner_text('#k-t'),a.inner_text('#k-p'));M=lambda g,v=True:(a.check if v else a.uncheck)(f'[name=k-{g}]',force=True)
    M('gorra',False);M('bolsa');ok('camiseta + bolsa',kt(),('Camiseta + bolsa playera','RD$1,995 RD$2,090'));M('bolsa',False);M('llavero');ok('camiseta + llavero, sin descuento',kt(),('Camiseta + llavero','RD$1,390'))
    M('camiseta',False);M('llavero',False);ok('sin piezas no agrega',(a.is_disabled('#k-a'),a.inner_text('#k-t')),(True,'Elige tus piezas'))
    M('bolsa');M('mochila');a.check('[name="k-bolsa-d"][value=untono]',force=True);ok('bolsa + mochila, sin camiseta no pide talla',(kt(),a.is_visible('#combo .ta')),(('Bolsa playera + mochila de tiro','RD$1,395 RD$1,490'),False));a.click('#k-a');a.click('#b-v');ok('un diseño por pieza',T(a,'#p-w').split('\n')[1:3],['1 x Bolsa playera Orilla, en un tono: RD$995','1 x Mochila de tiro Sendero, a color: RD$495']);ok('fotos de cada diseño',a.evaluate("[...document.querySelectorAll('#p-l img')].map(i=>i.getAttribute('src'))"),['img/orilla-untono.webp','img/sendero-color.webp'])
    for _ in range(2):a.click('[data-m="0"]')
    a.click('#p-x')
    for g in('camiseta','gorra','bolsa','mochila','llavero'):M(g)
    ok('las cinco',kt()[1],'RD$3,490 RD$3,775')
    a.wait_for_timeout(1200);ok('foto del combo ordenada',a.evaluate('''()=>{const CAJA={rumbo:[60,218,1140,982],orilla:[163,60,1037,1140],sendero:[100,156,1100,1043],huella:[465,60,734,1140]},S=document.querySelector('#k-i'),R=S.getBoundingClientRect(),p={};
      for(const i of S.children){const r=i.getBoundingClientRect(),c=CAJA[(i.getAttribute('src').match(/img.([a-z]+)/)||[])[1]]||[127,40,1073,1160],q=r.width/1200;p[i.dataset.k]={x0:r.left+c[0]*q,x1:r.left+c[2]*q,y0:r.top+c[1]*q,y1:r.top+c[3]*q}}
      const L=Object.values(p),cx=(p.camiseta.x0+p.camiseta.x1)/2;return[L.length,L.every(b=>b.x0>=R.left&&b.x1<=R.right&&b.y0>=R.top&&b.y1<=R.bottom),Math.abs(p.bolsa.y1-p.mochila.y1)<2,Math.abs(cx-(R.left+R.right)/2)<R.width*.03,p.llavero.x0>=p.bolsa.x0&&p.llavero.x1<=p.bolsa.x1,p.bolsa.x1<=p.mochila.x0]}'''),[5,True,True,True,True,True])
    for g in('bolsa','mochila','llavero'):M(g,False)
    a.check('[name=k-arte][value=logo]',force=True);r=[]
    for m in('marea','ritmo','bruma'):a.check(f'[name="k-camiseta-m"][value={m}]',force=True);r.append(a.get_attribute('#k-i [data-k=camiseta]','src'))
    ok('combo con logo en cada color',r,[f'img/{m}-logo-color-frente.webp' for m in('marea','ritmo','bruma')]);a.check('[name="k-camiseta-m"][value=ritmo]',force=True);a.check('[name=k-arte][value=eslogan]',force=True)
    a.click('#k-a');ok('combo pide talla',a.inner_text('#combo .fal'),'Elige tu talla.');a.check('#combo [value=L]',force=True);a.click('#k-a');ok('2 piezas',bar(a),'RD$1,895 2 piezas, ahorras RD$95')
    a.click('#sendero [data-a]');ok('3 piezas',bar(a),'RD$2,295 3 piezas, ahorras RD$190');a.click('#huella [data-a]');ok('llavero sin descuento',bar(a),'RD$2,590 4 piezas, ahorras RD$190')
    a.click('#b-v');M=T(a,'#p-w');ok('mensaje del pedido',M,'Hola, quiero hacer este pedido:\n1 x Camiseta Ritmo, eslogan al frente, a color, talla L: RD$1,095\n1 x Gorra Rumbo, a color: RD$895\n1 x Mochila de tiro Sendero, en un tono: RD$495\n1 x Llavero Huella, en un tono: RD$295\n\nTotal normal: RD$2,780\nDescuento de combo (3 piezas): -RD$190\nTotal a pagar: RD$2,590')
    a.click('[data-s="0"]');ok('dos iguales',a.inner_text('.tot dd'),'RD$3,590');a.reload();a.wait_for_timeout(500);ok('sigue al recargar',a.inner_text('#b-t b'),'RD$3,590')
    a.check('#ritmo [value=L]',force=True);a.click('#ritmo [data-a]');a.check('#ritmo [value=logo]',force=True);a.click('#ritmo [data-a]');a.click('#b-v');ok('logo y eslogan van en líneas aparte',[x for x in T(a,'#p-w').split('\n') if 'Ritmo' in x],['3 x Camiseta Ritmo, eslogan al frente, a color, talla L: RD$3,285','1 x Camiseta Ritmo, logo al frente, a color, talla L: RD$1,095']);a.click('#p-l li:last-child [data-m]');a.click('#p-x')
    a.click('#b-v')
    for _ in range(60):a.click('[data-s="0"]')
    ok('tope de 50',a.locator('.can span').first.inner_text(),'50');ok('suma con 50',a.inner_text('.tot dd'),'RD$'+format(50*1095+895+495+295-51*95,','));a.click('#p-e');ok('seguir eligiendo cierra',a.evaluate("document.querySelector('#ped').open"),False)
    for t,v in(('dañado','{mal'),('alterado',json.dumps([{'id':'marea','dis':'<img src=x onerror=alert(1)>','talla':'M','cant':1},{'id':'nada','dis':'color','cant':1},{'id':'rumbo','dis':'color','talla':'','cant':-3},{'id':'manantial','dis':'color','talla':'','cant':1}]))):
        a.evaluate("v=>localStorage.setItem('serenity-pedido',v)",v);a.reload();a.wait_for_timeout(400);ok('pedido '+t+' se ignora',(a.is_visible('#bar'),a.locator('#lista .p').count()),(False,8))
    a.evaluate("localStorage.setItem('serenity-pedido',JSON.stringify([{id:'bruma',dis:'color',talla:'M',cant:1}]))");a.reload();a.wait_for_timeout(400);ok('pedido guardado de antes sigue',T(a,'#p-w').split('\n')[1],'1 x Camiseta Bruma, logo al frente, a color, talla M: RD$1,095');a.evaluate("localStorage.clear()");a.reload();a.wait_for_timeout(400)
    for _ in range(2):a.click('#huella [data-a]')
    ok('solo llaveros, sin descuento',bar(a),'RD$590 2 piezas')
    # --- pruebas pedidas, con la botella visible, y sin precio
    q=b.new_page(viewport={'width':390,'height':844});cam=lambda *l:q.route('**/tienda/',lambda r:(lambda z:r.fulfill(response=z,body=__import__('functools').reduce(lambda t,c:t.replace(*c),l,z.text())))(r.fetch()))
    cam((',oculta:true',''));q.goto(B+'/tienda/');q.wait_for_timeout(500);q.check('#marea [value=S]',force=True)
    for i in('marea','rumbo','manantial'):q.click(f'#{i} [data-a]')
    ok('camiseta + Rumbo + botella',q.inner_text('#b-t b'),'RD$2,595');q.click('#huella [data-a]');ok('más un llavero',q.inner_text('#b-t b'),'RD$2,890')
    q.unroute_all();cam(('marea:1095','marea:null'),('DESCUENTO=95','DESCUENTO=100'));q.goto(B+'/tienda/');q.wait_for_timeout(500);ok('sin precio pregunta',(q.locator('#marea .pre').count(),q.inner_text('#marea [data-p]')),(0,'Preguntar precio'));ok('el descuento se cambia en un lugar',(q.inner_text('#k-p').split()[0],'RD$100' in q.inner_text('#regla')),('RD$1,890',True))
    # --- menú del celular
    for u in('/','/tienda/'):
        a=nueva();a.goto(B+u);a.wait_for_timeout(500);ok('menú cerrado '+u,a.is_visible('.top nav'),False);a.click('.mbt');ok('menú completo '+u,a.inner_text('.top nav').split('\n'),['Excursiones','Seguridad','Serenity Family','Tienda','Preguntas'])
        a.keyboard.press('Escape');ok('cierra con Escape',a.is_visible('.top nav'),False);a.click('.mbt');a.click('.top nav a:has-text("Preguntas")');a.wait_for_timeout(700);ok('lleva a Preguntas y cierra',('#preguntas' in a.url,a.is_visible('.top nav')),(True,False));a.context.close()
    # --- pantallas
    for w in(320,360,390,430,768,870,1024,1090,1366,1920):
        for u in('/','/tienda/'):
            a=nueva(w,800);a.goto(B+u);a.wait_for_timeout(500);ok(f'{w}px {u}',a.evaluate("""()=>{const r=[...document.querySelectorAll('.top>*,.top nav a')].filter(e=>e.offsetWidth&&e.tagName!='NAV').map(e=>e.getBoundingClientRect());let s=0;for(let i=1;i<r.length;i++)if(r[i].left<r[i-1].right-1)s++;return [document.documentElement.scrollWidth<=innerWidth,s,[...document.querySelectorAll('.top nav a')].every(e=>e.offsetHeight<60)]}"""),[True,0,True]);a.context.close()
