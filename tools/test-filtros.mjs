// Testa o agrupamento das opções de coluna do filtro (optgroup por fonte).
// Extrai as funções reais de public/app.js e roda com um estado falso.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(ROOT, 'public/app.js'), 'utf8');

function extrair(nome) {
  const inicio = src.indexOf(`function ${nome}(`);
  if (inicio < 0) throw new Error(`funcao ${nome} nao encontrada`);
  let i = src.indexOf('{', src.indexOf(')', inicio));
  let nivel = 0;
  for (; i < src.length; i += 1) {
    if (src[i] === '{') nivel += 1;
    else if (src[i] === '}') {
      nivel -= 1;
      if (nivel === 0) return src.slice(inicio, i + 1);
    }
  }
  throw new Error(`fim da funcao ${nome} nao encontrado`);
}

const mapa = new Map([
  ['t0.Id', { alias: 't0', grupo: 'item', coluna: 'Id' }],
  ['t0.IdEmp', { alias: 't0', grupo: 'item', coluna: 'IdEmp' }],
  ['t1.IdEmp', { alias: 't1', grupo: 'item_valor', coluna: 'IdEmp' }],
  ['t1.IdFiguraTributaria', { alias: 't1', grupo: 'item_valor', coluna: 'IdFiguraTributaria' }],
]);

const codigo = `
const S = {
  fontes: [{ alias: 't0' }, { alias: 't1' }],
  mapa: new Map(${JSON.stringify([...mapa])}),
};
${extrair('esc')}
${extrair('opcoesColunasFiltro')}
return opcoesColunasFiltro('t1.IdEmp');
`;

const html = new Function(codigo)();

let falhas = 0;
const ok = (nome, cond, extra = '') => {
  if (cond) console.log(`  ok   ${nome}`);
  else { falhas += 1; console.log(`  FALHOU ${nome}${extra ? ` — ${extra}` : ''}`); }
};

ok('agrupa por fonte (Fonte 1 · item)', html.includes('<optgroup label="Fonte 1 · item">'));
ok('agrupa por fonte (Fonte 2 · item_valor)', html.includes('<optgroup label="Fonte 2 · item_valor">'));
ok('mantem o nome da tabela na opcao', html.includes('>item_valor · IdEmp</option>'));
ok('marca a opcao selecionada', /value="t1\.IdEmp"\s+selected/.test(html));
ok('as duas colunas IdEmp aparecem separadas', (html.match(/IdEmp<\/option>/g) || []).length === 2);

console.log(`\n${falhas ? `FALHAS: ${falhas}` : 'todos os testes de filtro ok'}\n`);
process.exit(falhas ? 1 : 0);
