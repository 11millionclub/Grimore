/* One-off codemod: replace the global `fonts` / `typeScale` imports from '@/theme' with the
 * active theme's (`const { fonts } = useTheme()`), inserted at the top of each component that
 * uses them. Prints anything it cannot place (module-level use, expression-bodied arrows). */
const ts = require('typescript');
const fs = require('fs');
const path = require('path');

const files = process.argv.slice(2);
for (const file of files) {
  let src = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  // Find import of fonts from '@/theme'
  let importDecl = null;
  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st) && st.moduleSpecifier.text === '@/theme' && st.importClause?.namedBindings && ts.isNamedImports(st.importClause.namedBindings)) {
      if (st.importClause.namedBindings.elements.some((e) => e.name.text === 'fonts' || e.name.text === 'typeScale')) importDecl = st;
    }
  }
  if (!importDecl) continue;
  const names = ['fonts', 'typeScale'].filter((n) => importDecl.importClause.namedBindings.elements.some((e) => e.name.text === n));
  const edits = []; // {pos, del, text}
  const fnNeeds = new Map(); // fn node -> Set(names)
  const problems = [];
  function topComponent(node) {
    // outermost function-like ancestor
    let fn = null;
    for (let p = node.parent; p; p = p.parent) {
      if (ts.isFunctionDeclaration(p) || ts.isArrowFunction(p) || ts.isFunctionExpression(p)) fn = p;
    }
    return fn;
  }
  function visit(node) {
    if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) && names.includes(node.expression.text)) {
      const fn = topComponent(node);
      if (!fn) problems.push(`${file}:${sf.getLineAndCharacterOfPosition(node.getStart()).line + 1} module-level ${node.getText()}`);
      else {
        if (!fnNeeds.has(fn)) fnNeeds.set(fn, new Set());
        fnNeeds.get(fn).add(node.expression.text);
      }
    }
    if (ts.isElementAccessExpression(node) && ts.isIdentifier(node.expression) && names.includes(node.expression.text)) {
      const fn = topComponent(node);
      if (fn) {
        if (!fnNeeds.has(fn)) fnNeeds.set(fn, new Set());
        fnNeeds.get(fn).add(node.expression.text);
      } else problems.push(`${file}: module-level ${node.getText()}`);
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  for (const [fn, need] of fnNeeds) {
    const fnName = fn.name?.text ?? (fn.parent && ts.isVariableDeclaration(fn.parent) ? fn.parent.name.getText() : '?');
    const isComponent = /^[A-Z]/.test(fnName) || /^use[A-Z]/.test(fnName);
    if (!isComponent) {
      problems.push(`${file}: non-component function ${fnName} uses ${[...need]}`);
      continue;
    }
    if (!fn.body || !ts.isBlock(fn.body)) {
      problems.push(`${file}: expression-bodied ${fnName}`);
      continue;
    }
    // merge into an existing `const { ... } = useTheme();` at top level of the body
    const existing = fn.body.statements.find((s) => ts.isVariableStatement(s) && s.declarationList.declarations.length === 1 && s.declarationList.declarations[0].initializer?.getText() === 'useTheme()' && ts.isObjectBindingPattern(s.declarationList.declarations[0].name));
    const bind = [...need].map((n) => (n === 'typeScale' ? 'type: typeScale' : n));
    if (existing) {
      const pat = existing.declarationList.declarations[0].name;
      const have = pat.elements.map((e) => e.getText());
      const add = bind.filter((b) => !have.includes(b));
      if (add.length) edits.push({ pos: pat.elements[pat.elements.length - 1].getEnd(), del: 0, text: ', ' + add.join(', ') });
    } else {
      const first = fn.body.statements[0];
      const pos = first ? first.getStart() : fn.body.getStart() + 1;
      edits.push({ pos, del: 0, text: `const { ${bind.join(', ')} } = useTheme();\n  ` });
    }
  }
  // fix import: drop fonts/typeScale, ensure useTheme
  const els = importDecl.importClause.namedBindings.elements.map((e) => e.getText()).filter((t) => !names.includes(t));
  if (!els.includes('useTheme')) els.push('useTheme');
  edits.push({ pos: importDecl.getStart(), del: importDecl.getEnd() - importDecl.getStart(), text: `import { ${els.join(', ')} } from '@/theme';` });
  edits.sort((a, b) => b.pos - a.pos);
  for (const e of edits) src = src.slice(0, e.pos) + e.text + src.slice(e.pos + e.del);
  fs.writeFileSync(file, src);
  for (const p of problems) console.log('MANUAL', p);
}
