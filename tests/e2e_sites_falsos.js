// Teste de ponta a ponta SEM contas reais: sobe 5 "sites de chat" falsos na sua maquina e roda o robo de verdade
// (Chrome de verdade, mesma logica de digitar, esperar a resposta, limite e fiscal).
// Prova: responde em 3 sites, para so o site com limite, barra pedido com dado pessoal, nao reenvia o que ja respondeu,
// e avisa com clareza quando o site muda a tela.
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const PORTA = 8765;
const pagina = (titulo, modo) => `<!doctype html><meta charset=utf-8><title>${titulo}</title><body>
<div id=chat></div><textarea id=q placeholder="Pergunte"></textarea>
<script>
const q=document.getElementById('q'), chat=document.getElementById('chat');
q.addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); const t=q.value; q.value='';
  ${modo === 'mudou' ? '' : "const u=document.createElement('div'); u.className='user'; u.textContent=t; chat.appendChild(u);"}
  setTimeout(()=>{ const r=document.createElement('div');
    ${modo === 'limite' ? "r.textContent='Limite diário atingido. Volte amanhã.';" : "r.textContent='Resposta de " + titulo + ": recebi ' + t.length + ' caracteres. Divergência: " + titulo + " prefere o plano B.';"}
    r.className='${modo === 'mudou' ? 'novo-nome-que-o-robo-nao-conhece' : 'resp'}'; chat.appendChild(r); },1200); } });
</script>`;
const chegada = {};
const srv = http.createServer((req, res) => { const n = req.url.slice(1); if (/^(alfa|beta|gama|limite|mudou)$/.test(n) && !chegada[n]) chegada[n] = Date.now(); res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(pagina(n, n === 'limite' ? 'limite' : n === 'mudou' ? 'mudou' : 'ok')); });
const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'rt_e2e_'));
const cfg = (n, resp) => ({ url: `http://localhost:${PORTA}/${n}`, entrada: '#q', resp, quieto: 2500, max: 15000, passo: 500 });
fs.writeFileSync(path.join(raiz, 'sites.json'), JSON.stringify({ alfa: cfg('alfa', '.resp'), beta: cfg('beta', '.resp'), gama: cfg('gama', null), limite: cfg('limite', '.resp'), mudou: cfg('mudou', '.resp') }));
fs.mkdirSync(path.join(raiz, 'pedidos'));
fs.writeFileSync(path.join(raiz, 'pedidos', '001_plano.md'), 'Meu plano: criar um tutor de estudos para criancas. Onde esta o ponto cego deste plano?');
fs.writeFileSync(path.join(raiz, 'pedidos', '002_vaza.md'), 'Fale com maria@exemplo.com e use a senha: abc12345 para entrar. Qual o melhor caminho?');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok: ' : 'FALHOU: ') + m); if (!c) falhas++; };
const rodada = () => new Promise(res => { const p = cp.spawn('node', [path.join(__dirname, '..', 'roundtable.js')], { env: { ...process.env, RT_RAIZ: raiz, RT_SITES: path.join(raiz, 'sites.json'), RT_HEADLESS: '1' } }); let out = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('close', () => res(out)); });
srv.listen(PORTA, async () => {
  const t0 = Date.now(); const r1 = await rodada(); const seg = (Date.now() - t0) / 1000; const R = f => path.join(raiz, 'respostas', f); const tem = f => fs.existsSync(R(f));
  ok(tem('001_plano.alfa.md') && tem('001_plano.beta.md') && tem('001_plano.gama.md'), 'tres sites responderam o pedido 001, cada um em arquivo separado');
  ok(tem('001_plano.alfa.md') && /Resposta de alfa/.test(fs.readFileSync(R('001_plano.alfa.md'), 'utf8')), 'o arquivo de cada site tem a resposta DAQUELE site');
  ok(tem('001_plano.gama.md') && /Resposta de gama/.test(fs.readFileSync(R('001_plano.gama.md'), 'utf8')), 'site sem seletor de resposta tambem foi lido (plano B)');
  ok(fs.existsSync(path.join(raiz, 'estado', 'pausa_limite.txt')), 'site com limite do dia foi pausado');
  ok(!fs.existsSync(path.join(raiz, 'estado', 'pausa_alfa.txt')), 'so o site com limite parou; os outros seguiram');
  ok(!tem('001_plano.limite.md'), 'nenhuma resposta falsa foi gravada para o site com limite');
  ok(/BLOQUEADO 002_vaza/.test(r1) && !tem('002_vaza.alfa.md'), 'pedido com e-mail e senha foi barrado pelo fiscal e nunca enviado');
  const aviso = tem('001_plano.mudou.erro.txt') ? fs.readFileSync(R('001_plano.mudou.erro.txt'), 'utf8') : '';
  ok(/elementos de resposta na tela: 0/.test(aviso) && /sites\.json/.test(aviso), 'site que mudou a tela falhou e o aviso diz onde corrigir (resp em sites.json)');
  // Simultaneidade sem depender da velocidade da maquina: a partida do navegador nao conta, so a diferenca entre o primeiro e o ultimo site aberto.
  // Um por vez, cada site leva ao menos 3,7 s (1,2 s de resposta + 2,5 s quieto): a diferenca seria de 15 s ou mais.
  const ts = Object.values(chegada); const dif = (Math.max(...ts) - Math.min(...ts)) / 1000;
  ok(ts.length === 5 && dif < 8, 'os cinco sites foram abertos ao mesmo tempo (diferenca de ' + dif.toFixed(1) + ' s entre o primeiro e o ultimo; um por vez daria 15 s ou mais; rodada de ' + seg.toFixed(0) + ' s)');
  const antes = fs.statSync(R('001_plano.alfa.md')).mtimeMs;
  const r2 = await rodada();
  ok(fs.statSync(R('001_plano.alfa.md')).mtimeMs === antes && !/mandando 001_plano para alfa/.test(r2), 'segunda rodada nao reenviou o que ja tinha resposta');
  if (process.env.RT_DEBUG) console.log(r1); srv.close(); if (!process.env.RT_DEBUG) fs.rmSync(raiz, { recursive: true, force: true });
  if (falhas) { console.log(falhas + ' teste(s) falharam'); process.exit(1); } console.log('TODOS OS TESTES DE PONTA A PONTA PASSARAM');
});
