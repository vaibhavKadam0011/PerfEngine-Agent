import generate from '@babel/generator';

const babelGenerate = generate.default || generate;

export function generateSource(ast) {
  const result = babelGenerate(ast, {
    retainLines: true,
  });
  return result.code;
}
