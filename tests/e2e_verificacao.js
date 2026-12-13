// Prova: um site que mostra "Um momento..." (verificacao humana) NAO vira PRECISA_LOGIN: o robo pausa so aquele site,
// grava o aviso PT/EN e o outro site responde no mesmo ciclo. O robo nunca tenta passar pela verificacao.
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const PORTA = 8766;
const srv = http.createServer((req, res) => {
  res.setHeader('content-type', 'text/html; charset=utf-8');
  if (req.url === '/humano') return res.end('<!doctype html><title>Um momento...</title><body><p>Confirme que é humano</p>');
  res.end(`<!doctype html><title>ok</title><body><div id=c></div><textarea id=q></textarea><script>
q.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const t=q.value;q.value='';setTimeout(()=>{const r=document.createElement('div');r.className='resp';r.textContent='Resposta de ok: '+t.length;c.appendChild(r)},800)}})</script>`);
});
const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'rt_hum_'));
const cfg = (n, resp) => ({ url: `http://localhost:${PORTA}/${n}`, entrada: '#q', resp, quieto: 2000, max: 15000, passo: 500 });
fs.writeFileSync(path.join(raiz, 'sites.json'), JSON.stringify({ humano: cfg('humano', '.resp'), ok: cfg('ok', '.resp') }));
fs.mkdirSync(path.join(raiz, 'pedidos'));
fs.writeFileSync(path.join(raiz, 'pedidos', '001_plano.md'), 'Meu plano: criar um tutor de estudos. Onde esta o ponto cego?');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) falhas++; };
srv.listen(PORTA, () => {
  const p = cp.spawn('node', [path.join(__dirname, '..', 'roundtable.js')], { env: { ...process.env, RT_RAIZ: raiz, RT_SITES: path.join(raiz, 'sites.json'), RT_HEADLESS: '1' } });
  let out = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
  p.on('close', () => {
    const R = f => path.join(raiz, f);
    ok(/FALHOU 001_plano\.humano: VERIFICACAO_HUMANA/.test(out) && !/PRECISA_LOGIN/.test(out), 'o erro e VERIFICACAO_HUMANA, nao PRECISA_LOGIN');
    ok(/VERIFICACAO_HUMANA humano: pausado ate/.test(out), 'log "VERIFICACAO_HUMANA humano: pausado ate ..."');
    ok(fs.existsSync(R('estado/pausa_humano.txt')), 'so o site com verificacao foi pausado (6 h)');
    const av = fs.existsSync(R('estado/PRECISA_VERIFICACAO_humano.txt')) ? fs.readFileSync(R('estado/PRECISA_VERIFICACAO_humano.txt'), 'utf8') : '';
    ok(/PT:/.test(av) && /EN:/.test(av) && /--login/.test(av), 'aviso em PT e EN, sem culpar o login');
    ok(fs.existsSync(R('respostas/001_plano.ok.md')), 'o outro site respondeu no mesmo ciclo');
    srv.close(); process.exit(falhas ? 1 : 0);
  });
});
