Português: [README.pt-BR.md](README.pt-BR.md) | English

# ai-roundtable

A single AI tends to agree with you. ai-roundtable sends the same plan to several AIs at once (ChatGPT, Gemini and Manus), **in your own accounts**, and saves one answer per AI so you can see where they disagree.

You take your project to a table where several AIs analyze it at the same time. They point out blind spots, flaws, good practices, an improvement plan and implementations, what is good and what needs work. In the end, Claude gathers everything the AIs said and hands back your refined project: one that went through a panel of reviewers and reaches the best final result.

It came from a real failure: a plan looked perfect to the AI that helped write it, and only another AI found the error. In a test on 2026-12-06, three AIs answered in 4.5 minutes and one pointed out a detail the author had not yet seen in the plan.

## What is here

- `roundtable.js`: the robot. It runs **on your computer**, opens Chrome with your accounts, sends the request, waits for the answer and saves one file per AI.
- `fiscal.js`: the checker, no AI involved. It blocks e-mails, phone numbers, tax IDs, card numbers, passwords and keys **before** any request leaves your machine.
- `skill/ai-roundtable`: the Claude skill. It writes the request, runs the checker and compares the answers. Packaged as one file: `ai-roundtable-skill.zip`.
- `sites.json`: describes each AI site (address, text box, where the answer appears).

## What it does, and what it does not

- Does: sends the same request to the AIs, one round at a time, and keeps the answers separate.
- If one account hits its daily limit, only that site pauses and the others carry on.
- Blocks personal data and secrets before sending.
- Does not: run inside a Claude chat (the chat cannot reach your accounts). It does not bypass passwords, captchas or bot checks: if a site asks, the robot waits for you to solve it in the window.
- Does not promise to work forever: sites change their screens without warning. See "When a site changes its screen".

## Setup (once)

This setup is a one-time step. After that, you just ask inside Claude.

You need: a Windows, Mac or Linux computer, Google Chrome, and an account on each AI you want to use.

1. **Install Node.js** (version 18 or newer) from nodejs.org, the "LTS" button.
2. **Download this repository:** green "Code" button, then "Download ZIP". It downloads as a ZIP file (a compressed folder).
3. **Extract the ZIP:** right-click the file, choose **Extract All**, then click **Extract**. Open the folder that appears.
4. **Open Command Prompt (the black window) in the right folder:** with the folder open, click the address bar, type `cmd` and press Enter. Then type each command and press Enter: first `npm install` (installs the robot's parts, first time only; wait for it to finish).
5. **Connect your accounts** (first time only): type `node roundtable.js --login`. A Chrome window opens. Sign in to each site with **your** account, then **close the window**. The login stays on this computer only, in `perfil_chrome`, which is never uploaded to GitHub. If a site shows "Just a moment..." or "Verify you are human", that is a human check, not a login problem. The robot never tries to get past it: tick the box yourself once in that window, then close it. Until then, that one site is paused for 6 hours (a note is saved in `estado/`) and the other sites keep working.
6. **Install the skill in Claude:** download `ai-roundtable-skill.zip` from this repository (click the file, then Download). In Claude, open Customize > Skills, click + Add and upload the ZIP.

## Everyday use

1. In Claude (Claude Code, or the desktop app with the robot folder connected), write: "Take this plan to the AI roundtable with ai-roundtable" and describe the plan.
2. Claude writes the request, runs the checker, runs the robot (`node roundtable.js`), which sends it to the AIs at the same time, each in your own account, and waits for the answers in `respostas/`.
3. Claude comes back with the comparison: where the AIs agree, where they differ and what only one saw.
4. Then it **refines your plan**, using the best of what the AIs suggested about flaws and implementation, and shows what changed and which AI it came from. You decide what stays.

Without access to your folder (a plain chat), Claude writes the request and you run `node roundtable.js` and bring the answers back.

If an AI does not answer, the robot says which one and why (usage limit of your account, free or paid; no credit; screen changed). The roundtable never waits on the one that stopped: analysis goes on with the AIs that answered, and the delay is your account's limit, not a fault of the repository. No answer is ever made up.

## When a site changes its screen

Sites change their internal markup. That is what happened with ChatGPT in December 2026: the robot looked for the answer in a place that no longer existed and failed for days. So when the robot cannot find the answer it reports how many answer elements exist on the page. If it says 0, open `sites.json` and update the site's `resp` field (in Chrome: right-click the answer, "Inspect", and use the selector of the element that holds the answer text).

## Terms of use and cautions (read this)

- Use only **your own** accounts, within each site's terms of use. Some sites may restrict automation; the responsibility is yours.
- Do not send personal data, children's data, passwords or secrets. The checker helps but does not replace your care.
- AIs make mistakes and invent things. Treat anything only one of them said as "to be confirmed".
- Free plans can have limits and may use your text for training: read each site's policy.

## Tests

```
npm test
```

`tests/test_fiscal.js` checks the checker. `tests/e2e_sites_falsos.js` starts five fake chat sites on your machine and runs the real robot: three answer, one hits its limit and only it pauses, one changes its screen and the message says where to fix it, and a request with an e-mail and a password is blocked. No account is used. It needs Chrome (or set `RT_CHROME` to its path).

**Not** covered by tests: the real sites, which change. On the real sites, the author's private version, from which this robot was extracted, got answers from ChatGPT and Gemini on 2026-12-12; Manus depends on the account's credits.

## How it was built

Luciana Silva identified the failure (an AI that agrees with everything), defined the criteria (each AI answers separately, personal data never leaves, one limit never blocks the others) and designed the architecture: a file queue, a no-AI checker as the quality gate, isolated pause per account. She directs the multi-agent system that implements and tests each step.

## License

MIT.
