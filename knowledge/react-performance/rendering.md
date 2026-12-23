# React Rendering Anti-Patterns

## Unnecessary Child Renders
React, by default, recursively re-renders all child components when a parent component renders. If the parent state changes frequently (e.g., typing in a text input), all children will render.
**Fix**: Extract the state into a smaller component, or use `React.memo` on heavy child components.

## Inline Object/Array Creation
Creating objects or arrays directly inside the render scope (e.g., `style={{ margin: 10 }}` or `data={[1, 2, 3]}`) creates a new reference on every render. If passed to a memoized child, it breaks the memoization.
**Fix**: Move static objects/arrays outside the component, or use `useMemo`.

## Large Unvirtualized Lists
Rendering hundreds or thousands of DOM nodes at once causes massive main thread blocking (Long Tasks) and degrades LCP and interaction readiness.
**Fix**: Use windowing or virtualization libraries (e.g., `react-window`, `react-virtuoso`) to only render nodes visible in the viewport.
