// Fiscal sem IA: barra dado pessoal e segredo ANTES de qualquer pedido sair do seu computador.
// Uso:  node fiscal.js pedido.md      (saida 0 = limpo, saida 1 = BLOQUEADO, diz o motivo)
// Tambem pode ser importado: const { confere } = require('./fiscal.js')
const fs = require('fs');
const REGRAS = [
  ['e-mail', /\b(?!git@)[\w.+-]+@[\w-]+\.[\w.]+/i],   // 13/12: git@github.com (endereco SSH) nao e e-mail pessoal
  ['CPF', /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/],
  ['CNPJ', /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/],
  ['telefone', /(\+?55\s?)?\(?\b\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/],
  ['senha ou chave informada (senha:, password=, token:, api key:)', /\b(senha|password|passwd|token|secret|api[_ -]?key)\s*[:=]\s*\S+/i],
  ['chave do GitHub (ghp_...)', /\bghp_[A-Za-z0-9]{20,}/],
  ['chave de API (sk-...)', /\bsk-[A-Za-z0-9_-]{20,}/],
  ['chave da AWS (AKIA...)', /\bAKIA[0-9A-Z]{16}\b/],
  ['chave privada', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['numero de cartao (13 a 19 digitos)', /\b(?:\d[ -]?){13,19}\b/],
];
function confere(texto) {
  const achados = [];
  for (const [nome, rx] of REGRAS) { const m = rx.exec(texto); if (m) achados.push({ regra: nome, trecho: m[0].slice(0, 4) + '***' }); }
  return achados;
}
module.exports = { confere, REGRAS };
if (require.main === module) {
  const arq = process.argv[2];
  if (!arq) { console.error('uso: node fiscal.js pedido.md'); process.exit(2); }
  const a = confere(fs.readFileSync(arq, 'utf8'));
  if (a.length) { console.log('BLOQUEADO: ' + a.map(x => x.regra + ' (' + x.trecho + ')').join('; ') + '. Tire ou troque por nome ficticio e rode de novo.'); process.exit(1); }
  console.log('LIMPO: nenhum dado pessoal ou segredo encontrado em ' + arq); process.exit(0);
}
