import { describe, it, expect } from 'vitest';
import { analyzeCode } from '../src/index.js';

describe('Babel AST Analyzer', () => {
  it('detects expensive calculations during render', () => {
    const code = `
      function Dashboard({data}) {
          const result = expensiveCalculation(data);
          return <div>{result}</div>;
      }
    `;
    const findings = analyzeCode(code, 'Dashboard.jsx');
    const hasExpensiveRender = findings.some(f => f.rule === 'expensive-render-calculation');
    expect(hasExpensiveRender).toBe(true);
  });

  it('detects inline event handlers', () => {
    const code = `
      function Button() {
        return <button onClick={() => handleClick(id)}>Click</button>;
      }
    `;
    const findings = analyzeCode(code, 'Button.jsx');
    const hasInlineHandler = findings.some(f => f.rule === 'inline-handler');
    expect(hasInlineHandler).toBe(true);
  });

  it('detects map rendering patterns', () => {
    const code = `
      function List() {
        return <div>{items.map(item => <div>{item.name}</div>)}</div>;
      }
    `;
    const findings = analyzeCode(code, 'List.jsx');
    const hasMapRender = findings.some(f => f.rule === 'large-list/rendering');
    expect(hasMapRender).toBe(true);
  });
});
