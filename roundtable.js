// ai-roundtable: manda o MESMO pedido para varias IAs (nas suas proprias contas, no seu computador),
// espera cada uma responder e guarda as respostas lado a lado. Sem servidor, sem Git, sem chave de API.
//
//   node roundtable.js --login      conecta suas contas UMA vez (abre um Chrome normal; voce entra e fecha)
//   node roundtable.js              faz uma rodada: le pedidos/*.md e grava respostas/<pedido>.<site>.md
//   node roundtable.js --so gemini  roda so em um site
//
// Nao contorna senha, captcha nem verificacao de robo: se o site pedir, o robo avisa e espera voce.
const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { confere } = require('./fiscal.js');

const RAIZ = process.env.RT_RAIZ || __dirname;
const PEDIDOS = path.join(RAIZ, 'pedidos'), RESPOSTAS = path.join(RAIZ, 'respostas');
const ESTADO = path.join(RAIZ, 'estado'), LOGS = path.join(RAIZ, 'logs');
const PERFIL = path.join(RAIZ, 'perfil_chrome');           // fica so no seu computador (nunca vai para o GitHub)
for (const d of [PEDIDOS, RESPOSTAS, ESTADO, LOGS]) fs.mkdirSync(d, { recursive: true });
const SITES = JSON.parse(fs.readFileSync(process.env.RT_SITES || path.join(__dirname, 'sites.json'), 'utf8'));
const dorme = ms => new Promise(r => setTimeout(r, ms));
let _fila = Promise.resolve();
const comTeclado = fn => { const r = _fila.then(fn, fn); _fila = r.catch(() => {}); return r; };   // so uma aba usa o teclado por vez; a espera da resposta e em paralelo
function log(m) { const l = new Date().toISOString().slice(11, 19) + ' ' + m; console.log(l); try { fs.appendFileSync(path.join(LOGS, 'roundtable_' + new Date().toISOString().slice(0, 10) + '.log'), l + '\n'); } catch (e) {} }

function achaChrome() {
  if (process.env.RT_CHROME) return process.env.RT_CHROME;
  const L = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    (process.env.LOCALAPPDATA || '') + '\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  for (const p of L) if (p && fs.existsSync(p)) return p;
  throw new Error('Chrome nao encontrado. Instale o Google Chrome ou defina RT_CHROME com o caminho dele.');
}

// ---- limite do dia: para SO aquele site e volta sozinho depois ----
const LIMITE_RX = '(limite atingido|atingiu o limite|limite (di[aá]rio|de uso)|limit reached|reached (your|the) (daily |usage |free )?limit|usage limit|hit (your|the) (daily |usage )?limit|come back (later|tomorrow)|volte (mais tarde|amanh[aã])|sem cr[eé]ditos|insufficient credits|out of credits)';
const arqPausa = s => path.join(ESTADO, 'pausa_' + s + '.txt');
function pausado(s) { try { const ate = new Date(fs.readFileSync(arqPausa(s), 'utf8').trim()); if (ate > new Date()) return ate; fs.unlinkSync(arqPausa(s)); } catch (e) {} return null; }
function pausar(s, trecho, horas) { const ate = new Date(Date.now() + (horas || 3) * 3600 * 1000); fs.writeFileSync(arqPausa(s), ate.toISOString()); log((horas ? 'VERIFICACAO_HUMANA ' + s : 'LIMITE em ' + s) + ': pausado ate ' + ate.toLocaleString() + ' (' + (trecho || '').replace(/\s+/g, ' ').slice(0, 90) + ')'); }
async function limiteNaTela(page, pedido) {   // ignora as linhas do seu proprio pedido (elas ficam na tela)
  return await page.evaluate(({ rx, ped }) => {
    const meu = new Set((ped || '').split('\n').map(l => l.trim()).filter(l => l.length > 15));
    const t = (document.body.innerText || '').split('\n').filter(l => !meu.has(l.trim())).join('\n');
    const m = new RegExp(rx, 'i').exec(t); return m ? t.slice(Math.max(0, m.index - 40), m.index + 140) : '';
  }, { rx: LIMITE_RX, ped: pedido || '' }).catch(() => '');
}
async function precisaDeVoce(page) {   // login, captcha, confirmacao: o site pede, o robo espera voce
  return await page.evaluate(() => { const t = document.body.innerText || ''; const m = /(verify you are human|confirme que voc[eê] [eé] humano|captcha|needs? your input)/i.exec(t); return m ? t.slice(Math.max(0, m.index - 40), m.index + 160).replace(/\s+/g, ' ') : ''; }).catch(() => '');
}

// Cloudflare "Just a moment / Um momento" ou "Verify you are human": NAO e login. Detecta, avisa e pausa so aquele site.
async function verificacaoHumana(page) {
  return await page.evaluate(() => /^(just a moment|um momento)/i.test(document.title || '') || /(verify you are human|confirme que voc[eê] [eé] humano)/i.test(document.body.innerText || '')).catch(() => false);
}

// ---- le a resposta da tela ----
async function pegaResp(page, cfg, texto) {
  const ini = texto.replace(/\s+/g, ' ').trim().slice(-40);
  return await page.evaluate(({ sel, ini }) => {
    if (sel) { const els = [...document.querySelectorAll(sel)]; if (els.length) return els[els.length - 1].innerText || ''; }
    // sem seletor: acha o fim do pedido na tela e pega o que vem depois
    const t = document.body.innerText || ''; let n = '', mapa = [], esp = false;
    for (let k = 0; k < t.length; k++) { const c = t[k]; if (/\s/.test(c)) { if (!esp) { n += ' '; mapa.push(k); esp = true; } } else { n += c; mapa.push(k); esp = false; } }
    const i = n.indexOf(ini); return i >= 0 ? t.slice(mapa[Math.min(i + ini.length, mapa.length - 1)]) : '';
  }, { sel: cfg.resp, ini });
}
async function logado(page, cfg) {
  await page.goto(cfg.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  try { await page.waitForSelector(cfg.entrada, { timeout: 45000, state: 'attached' }); } catch (e) { return false; }
  return !/accounts\.google|\/login|\/auth|sign-?in/i.test(page.url());
}
async function pergunta(page, site, cfg, texto) {
  const okLogin = await logado(page, cfg);
  if (await verificacaoHumana(page)) { const e = new Error('VERIFICACAO_HUMANA'); e.humano = true; throw e; }
  if (!okLogin) { const e = new Error('PRECISA_LOGIN'); e.login = true; throw e; }
  const lim0 = await limiteNaTela(page, texto); if (lim0) { const e = new Error('LIMITE_DO_SITE'); e.limite = true; e.trecho = lim0; throw e; }
  const antes = (await pegaResp(page, cfg, texto).catch(() => '')).trim();
  await comTeclado(async () => {
    await page.bringToFront();
    await page.click(cfg.entrada.split(',')[0].trim(), { force: true, timeout: 15000 }).catch(() => page.click(cfg.entrada, { force: true, timeout: 15000 }));
    await page.evaluate(({ sel, t }) => { const el = sel.split(',').map(s => document.querySelector(s.trim())).find(Boolean) || document.activeElement; el.focus(); if (el.value !== undefined && el.tagName === 'TEXTAREA') { el.value = t; el.dispatchEvent(new Event('input', { bubbles: true })); } else document.execCommand('insertText', false, t); }, { sel: cfg.entrada, t: texto });
    await dorme(1500); await page.keyboard.press('Enter');
  });
  const t0 = Date.now(); let ult = '', mudou = Date.now(), esperou = false;
  while (Date.now() - t0 < cfg.max) {
    await dorme(cfg.passo || 5000);
    const r = (await pegaResp(page, cfg, texto).catch(() => '')).trim();
    { const lm = await limiteNaTela(page, texto); if (lm && (!ult || ult.length < 400)) { const e = new Error('LIMITE_DO_SITE'); e.limite = true; e.trecho = lm; throw e; } }   // resposta curta + aviso de limite na tela = o site recusou; resposta longa e' resposta de verdade
    const pd = await precisaDeVoce(page); if (pd && !esperou) { esperou = true; log('PRECISA DE VOCE em ' + site + ': ' + pd + ' (resolva na janela; espero ate 30 min)'); const t1 = Date.now(); while (Date.now() - t1 < 30 * 60000 && await precisaDeVoce(page)) await dorme(10000); mudou = Date.now(); continue; }
    if (r && r !== antes && r !== ult) { ult = r; mudou = Date.now(); }
    if (ult && Date.now() - mudou > cfg.quieto) return ult;
  }
  if (ult) return ult;
  const d = await page.evaluate((s) => s ? document.querySelectorAll(s).length : -1, cfg.resp).catch(() => -2);
  throw new Error('sem resposta no tempo maximo (elementos de resposta na tela: ' + d + '; se for 0, o site mudou a tela: atualize "resp" em sites.json)');
}

function nFalhas(er) { try { if (Date.now() - fs.statSync(er).mtimeMs > 3 * 3600 * 1000) return 0; return parseInt(fs.readFileSync(er, 'utf8').split('\n')[0]) || 0; } catch (e) { return 0; } }
function pendentes(so) {
  const out = [];
  for (const f of fs.readdirSync(PEDIDOS).filter(f => /\.md$/.test(f)).sort()) {
    const base = f.replace(/\.md$/, '');
    for (const s of Object.keys(SITES)) {
      if (so && s !== so) continue;
      if (fs.existsSync(path.join(RESPOSTAS, base + '.' + s + '.md'))) continue;
      const er = path.join(RESPOSTAS, base + '.' + s + '.erro.txt'); const n = nFalhas(er);
      if (n >= 2) continue;          // desistiu depois de 2 falhas: nao trava os outros sites
      out.push({ base, site: s, er, n });
    }
  }
  return out;
}
async function abre() {
  return await chromium.launchPersistentContext(PERFIL, { executablePath: achaChrome(), headless: process.env.RT_HEADLESS === '1', viewport: null, args: ['--mute-audio', '--window-size=1200,850', '--disable-notifications'] });
}

(async () => {
  if (process.argv.includes('--login')) {
    // Chrome normal (sem automacao) para o login funcionar. Mesmo perfil que o robo usa depois.
    const urls = Object.values(SITES).map(x => x.url);
    cp.spawn(achaChrome(), ['--user-data-dir=' + PERFIL, '--no-first-run', '--no-default-browser-check', ...urls], { detached: true, stdio: 'ignore' }).unref();
    log('LOGIN: abri o Chrome. Entre em cada site com a SUA conta, depois FECHE a janela. So precisa fazer isso uma vez.'); return;
  }
  const so = process.argv.includes('--so') ? process.argv[process.argv.indexOf('--so') + 1] : null;
  const pend = pendentes(so).filter(p => { const a = pausado(p.site); if (a) log('pulando ' + p.site + ' (limite ate ' + a.toLocaleString() + ')'); return !a; });
  if (!pend.length) { log('nada a fazer: ponha pedidos em pedidos/*.md'); return; }
  const ctx = await abre(); ctx.on('page', pg => pg.on('dialog', d => d.dismiss().catch(() => {})));
  // uma aba por site, todas ao mesmo tempo; dentro de cada site, um pedido de cada vez (nunca dois pedidos juntos na mesma conta)
  const porSite = {}; for (const p of pend) (porSite[p.site] = porSite[p.site] || []).push(p);
  await Promise.all(Object.entries(porSite).map(async ([site, lista]) => {
    const page = await ctx.newPage();
    for (const p of lista) {
      if (pausado(p.site)) continue;
      const txt = fs.readFileSync(path.join(PEDIDOS, p.base + '.md'), 'utf8');
      const ach = confere(txt);
      if (ach.length) { fs.writeFileSync(p.er, '9\nBLOQUEADO pelo fiscal: ' + ach.map(a => a.regra).join('; ') + '\n'); log('BLOQUEADO ' + p.base + ': ' + ach.map(a => a.regra).join('; ')); continue; }
      try {
        log('mandando ' + p.base + ' para ' + p.site);
        const r = await pergunta(page, p.site, SITES[p.site], txt);
        fs.writeFileSync(path.join(RESPOSTAS, p.base + '.' + p.site + '.md'), '# Resposta de ' + p.site + ' ao pedido ' + p.base + '\n\n' + r + '\n');
        try { fs.unlinkSync(p.er); } catch (e) {}
        log('OK ' + p.base + '.' + p.site + ' (' + r.length + ' caracteres)');
      } catch (e) {
        log('FALHOU ' + p.base + '.' + p.site + ': ' + e.message);
        if (e.limite) pausar(p.site, e.trecho);
        else if (e.humano) {   // nao contorna a verificacao: so avisa, pausa 6 h so este site e segue com os outros
          pausar(p.site, 'verificacao humana', 6);
          fs.writeFileSync(path.join(ESTADO, 'PRECISA_VERIFICACAO_' + p.site + '.txt'), 'PT: ' + p.site + ' pediu "Confirme que e humano" (nao e login). Rode node roundtable.js --login, marque a caixinha uma vez na janela e feche. Pausado por 6 h; os outros sites seguem.' + String.fromCharCode(10) + 'EN: ' + p.site + ' asked "Verify you are human" (this is not a login problem). Run node roundtable.js --login, tick the box once in that window and close it. Paused for 6 h; the other sites keep going.' + String.fromCharCode(10));
          log('PT: ' + p.site + ' pediu verificacao humana (nao e login). Rode node roundtable.js --login, marque a caixinha e feche. EN: ' + p.site + ' asked you to verify you are human (not a login issue). Run node roundtable.js --login, tick the box once and close the window.');
          break;
        }
        else if (e.login) { log('Rode: node roundtable.js --login   (entre na conta de ' + p.site + '; se aparecer "Um momento" ou uma verificacao, passe por ela nessa janela)'); break; }   // 13/12: site sem login nao e repetido nos outros pedidos da rodada
        else fs.writeFileSync(p.er, (p.n + 1) + '\n' + e.message + '\n');
      }
    }
  }));
  await ctx.close().catch(() => {}); log('rodada terminada. Respostas em ' + RESPOSTAS);
})().catch(e => { log('ERRO GERAL: ' + e.message); process.exit(1); });
