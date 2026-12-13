const { confere } = require('../fiscal.js');
let falhas = 0;
function espera(nome, texto, deveBloquear) { const a = confere(texto); const ok = (a.length > 0) === deveBloquear; if (!ok) { falhas++; console.log('FALHOU: ' + nome + ' -> ' + JSON.stringify(a)); } else console.log('ok: ' + nome); }
espera('texto limpo', 'Quero criar um app de estudos para criancas. Qual o melhor caminho para validar a ideia?', false);
espera('data e numeros comuns', 'Meta: 10 criancas em 2026, 3 etapas, custo de 120 reais por mes.', false);
espera('e-mail', 'fale com maria@exemplo.com sobre isso', true);
espera('CPF com pontos', 'cpf 123.456.789-09', true);
espera('CNPJ', 'cnpj 12.345.678/0001-95', true);
espera('senha informada', 'a senha: abc12345 do sistema', true);
espera('password=', 'password=hunter2', true);
espera('chave ghp', 'ghp_' + 'a'.repeat(30), true);
espera('chave sk', 'sk-' + 'b'.repeat(30), true);
espera('chave AWS', 'AKIA' + 'A'.repeat(16), true);
espera('chave privada', '-----BEGIN RSA PRIVATE KEY-----', true);
espera('cartao', 'cartao 4111 1111 1111 1111', true);
espera('telefone', 'ligue (81) 98765-4321', true);
espera('palavra senha sem valor', 'Como guardar uma senha com seguranca?', false);
if (falhas) { console.log(falhas + ' teste(s) falharam'); process.exit(1); } console.log('TODOS OS TESTES DO FISCAL PASSARAM');

// 13/12: endereco SSH do GitHub nao e e-mail pessoal; e-mail de verdade continua bloqueado
{ const assert = require('assert'); const { confere } = require('../fiscal.js');
  assert.strictEqual(confere('clone com git@github.com:org/repo.git').length, 0, 'git@ nao deve bloquear');
  assert.ok(confere('fale com ana@exemplo.com').length > 0, 'e-mail real deve bloquear');
  console.log('OK: git@ liberado, e-mail real bloqueado'); }
