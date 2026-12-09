# Contributing

Thanks for helping! New languages and command words are the most useful contributions.

```bash
git clone https://github.com/jsebastian696/voice-dictation-web
cd voice-dictation-web
npm install
npm test
npm run typecheck
npm run demo   # http://localhost:5174/
```

- **New language:** add its commands to `COMMANDS` in `src/punctuation.ts`, its texts to `src/messages.ts`, and tests in `test/punctuation.test.ts`.
- Matching ignores case and accents, and the longest phrase wins (`punto y coma` before `punto`).
- No runtime dependencies, please.
