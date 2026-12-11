# LumenSteps

An accessible, source-grounded learning workbench. Students paste notes, state a goal and choose a short session. The app retrieves relevant passages, builds cited learning steps, checks source provenance, supports recall practice and adds a later review when requested.

Built by Hariprasanth T, 9–10 December 2026. The same project is disclosed in submissions to ConstructEd 2026, Hack4Service: AcessHack and AGENTRA 2K26. This is a new project, not a renamed previous submission.

## Run

`python -m http.server 8044 --directory dist`

Open http://localhost:8044. No install, account, API key, build step or application backend is required. `node --test tests/core.test.mjs` runs the deterministic tool tests.

## Architecture

- Source tool: splits plain text into labelled passages; all content renders through textContent, not HTML.
- Optional retriever agent: quantized MiniLM neural embeddings, local WebAssembly inference via Transformers.js 2.17.2, cosine ranking.
- Fallback retriever: honest keyword-overlap mode, clearly labelled; no AI claim in this mode.
- Planner: selects up to five evidence-backed learning steps within the session budget.
- Verifier: checks every cited excerpt against the exact indexed source.
- Coach: displays source keyword coverage, explicitly not factual grading.
- Replanner: adds a review step only after the learner chooses to revisit.
- Learner controls completion. Each agent/tool decision appears in an inspectable trace.

## Accessibility and privacy

Keyboard focus, semantic landmarks, labels, status announcements, text scaling, contrast, spacing, focus mode, optional native speech synthesis and text-only alternatives. No formal WCAG certification or user study is claimed. No student data is included.

Notes stay in the browser. Explicit Save uses localStorage. Clear removes the saved session. Model assets are downloaded from Hugging Face and jsDelivr; fonts from Google Fonts. These providers see normal asset requests but do not receive notes from application code. The browser may retain model files in its cache after notes are cleared.

## Honest limits

MiniLM is a retriever, not a generative tutor. Other agents are deterministic tool orchestration, not independent LLMs. Provenance does not establish source truth. Keyword coverage does not establish understanding. English sample content and retrieval are the tested baseline. Initial model download requires network access; lexical fallback remains usable if it fails.

## Third-party resources

- Xenova/all-MiniLM-L6-v2 and Transformers.js: Apache-2.0.
- DM Sans / Manrope: SIL Open Font License via Google Fonts.
- Sample educational notes: original text for this project.

MIT licensed project code. See LICENSE. See the in-app project guide for usage and disclosure.

## Published demo

[Watch the public project demo](https://www.youtube.com/watch?v=ApoJcnM_BCQ). Published and verified on 11 December 2026. The in-app guide also includes this demo.
