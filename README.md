<img src="assets/icon.svg" width="64" height="64" alt="">

# LeetCode Teacher

Learn LeetCode patterns from scratch with step-by-step diagrams and Python practice in the browser.

**[Open the app](https://arei1997.github.io/leetcodeteacher/)**. It redeploys whenever `master` changes.

To run it on your own computer:

```
npm install
npm run dev
```

Then open the address it prints. The first time you run code, the app downloads Python for the browser, so you need to be online. Progress is saved in your browser.

## Reading less, tapping more

The arrays lesson is a set of tap screens: one short instruction, one thing to tap. Other lessons show one part at a time. The app remembers your place in both. To give another lesson tap screens, add `taps` to it, as in `src/content/arrays-taps.ts`.

## Asking Claude

**Ask Claude** in a lesson answers questions about the lesson, your code and your last test result.

- On your own computer, it answers inside the app using your Claude Code login. No API key is needed. Install Claude Code and sign in by running `claude` once.
- On the website, it opens claude.ai with your question filled in.

`npm test` also needs Python installed, because it checks every exercise solution.

- [Curriculum](docs/CURRICULUM.md): the 18 topics and 75 problems
- [Pipeline](docs/PIPELINE.md): how the agents build and review lessons
