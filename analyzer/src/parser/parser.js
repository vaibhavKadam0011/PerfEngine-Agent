import { parse } from '@babel/parser';

export function parseSource(code) {
  return parse(code, {
    sourceType: 'module',
    plugins: [
      'jsx',
      'typescript' // parses modern JS well
    ],
  });
}
