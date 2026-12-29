import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';

// Use the real admin schema and learner transformations without writing a build.
const modules = new Map();
export function loadLocalModule(file) {
  if (modules.has(file)) return modules.get(file);
  let url = new URL('../lib/' + file + '.ts', import.meta.url);
  if (!existsSync(url)) url = new URL('../lib/' + file + '.js', import.meta.url);
  const { outputText } = ts.transpileModule(readFileSync(url, 'utf8'), {
    compilerOptions: { esModuleInterop: true, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  const require = createRequire(url);
  const resolve = name => name.startsWith('@/lib/') ? loadLocalModule(name.slice(6)) : name.startsWith('./') ? loadLocalModule(name.slice(2)) : require(name);
  new Function('exports', 'require', outputText)(exports, resolve);
  modules.set(file, exports);
  return exports;
}
