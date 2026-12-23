# React Memoization

## Overview
Memoization is a technique used in React to prevent unnecessary re-renders. It caches the results of function calls or rendered components.

## `React.memo`
Wrap a component in `React.memo` to skip re-rendering if its props have not changed.
- Use when a component renders often with the same exact props.
- Do NOT use blindly; the comparison itself has a cost.

## `useMemo`
Caches the result of a calculation between renders.
- Use for expensive synchronous calculations (e.g., sorting large arrays, filtering large datasets).
- Do NOT use for cheap calculations (e.g., simple arithmetic or mapping a small array), as the overhead of `useMemo` is higher than the calculation itself.

## `useCallback`
Caches a function definition between renders.
- Use when passing callbacks to optimized child components that rely on reference equality to prevent unnecessary renders (e.g., a child wrapped in `React.memo`).
- Do NOT use for every single event handler (like an `onClick` on a basic `<button>`); recreating functions is generally very cheap in V8.
