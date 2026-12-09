<<<<<<< HEAD
# NEXUS CALC
```
npm install
npm run dev     # http://localhost:5173
npm test        # Vitest engine tests
npm run build
```
Structure: `src/engine` (pure math, no React), `src/tools.ts` (tool registry + solvers), `src/components.tsx` (UI), `src/App.tsx` (shell, search, history, settings).
=======
# Scientific-Calculator
Professional scientific &amp; advanced math calculator built with React, TypeScript and Vite: graphing, algebra, calculus, statistics, matrices, unit conversion, finance, and more.  scientific-calculator calculator react typescript vite mathjs graphing-calculator math statistics matrix-calculator unit-converter
# NEXUS CALC

A scientific and advanced mathematical calculator workspace built with React, TypeScript, Vite and math.js.

## Features
- **Scientific calculator:** DEG/RAD modes, trig and inverse trig, hyperbolic functions, logs, powers, roots, factorial, nCr/nPr, gcd/lcm, memory, Ans, and keyboard input
- **Graphing:** multiple functions with pan, zoom and trace
- **Algebra:** quadratic, linear, and simultaneous equations
- **Calculus:** symbolic derivatives, numerical integration, and root finding
- **Statistics and probability:** descriptive stats, regression, binomial probability, and combinatorics
- **Linear algebra and complex numbers:** matrices, vectors, and complex arithmetic
- **Engineering, finance and converters:** Ohm's law, mechanics, loan EMI, interest, unit conversion, and number systems with bitwise operations
- **History and settings:** calculation history stored in the browser, dark/light theme, and tool search

Safe expression parsing is used (no `eval`). Each result is labelled as a closed-form formula, symbolic, or a numerical approximation.

## Getting started
```bash
npm install
npm run dev      # open http://localhost:5173
npm test         # run engine tests
npm run build    # production build
```

## Project structure
```
src/engine/      pure math logic (no React)
src/tools.ts     tool registry and solvers
src/components.tsx  UI components
src/App.tsx      app shell, search, history, settings
```

## Known limitations
- Indefinite integrals, limits, inequalities and factorization are not supported
- No statistics charts yet
- Educational engineering models, not design standards

## Tech stack
React, TypeScript, Vite, math.js, Vitest
>>>>>>> a44fade41e55c0b87cba725078250a170454c5ec
