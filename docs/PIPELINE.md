# LeetCode Teacher: agent pipeline

**Goal:** a complete beginner opens the app and learns LeetCode patterns through
friendly explanations, step-by-step diagrams and practice run in the browser.

| Stage | Agent | Owns | Done when |
| --- | --- | --- | --- |
| 1. Contract | Claude | `src/types.ts`, config, this file | Both builders can work without talking |
| 2a. Teach | ChatGPT (Codex) | `src/content/**` | Lessons are correct and tests pass |
| 2b. Show | Gemini (Antigravity) | `src/app/**`, `src/main.tsx`, `index.html` | Every block and panel type works |
| 3. Cross-review | ChatGPT reviews the app, Gemini reviews the lessons | Nothing (read-only) | Findings reported |
| 4. Integrate | Claude | Everything | Fixes in, build and tests pass, checked in a browser |

Stages 2a and 2b run at the same time in the same checkout.

## Rules for every agent

- Edit only the paths you own. If `src/types.ts` or a dependency must change, say so in your report instead.
- Do not commit, push, create branches or install packages.
- Teach in Python, in plain friendly English. Explain a term the first time it is used.
- Write exercise prompts in original words. Link to LeetCode, never copy it.
- Report what you ran and what failed.

## Lessons, in order

1. `python-warm-up`: variables, lists, loops, functions, dicts
2. `big-o`: counting steps, why speed matters
3. `arrays`: indexes and scanning
4. `hash-maps`: remembering what you have seen
5. `two-pointers`
6. `sliding-window`
7. `stacks`
8. `binary-search`
9. `linked-lists`
10. `trees`: recursion, depth-first and breadth-first

## Running it

`npm install`, then `npm run dev`. Checks: `npm test` and `npm run build`.

## Adding lessons later

1. Pick topics from `docs/CURRICULUM.md` and extend the lesson list above.
2. One agent writes each lesson file; a different model reviews it.
3. The reviewer writes plausible wrong solutions. Add the ones that slip through to
   `src/content/wrong-answers.test.ts`, then add an exercise test that catches them.
