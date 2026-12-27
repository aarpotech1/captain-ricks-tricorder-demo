# KUJO — Test Report

This is the copy kept in KUJO's own library. The full report is also at
the repository root as `TEST-REPORT.md`.

**Version tested:** 1.0.0 (commit `6f91b0f`)  
**Tested on:** December 25, 2026, against the live preview.

## Summary

| Area | Result |
|---|---|
| App and health | PASS — KUJO 1.0.0, library mode, 43 files indexed |
| JavaScript runner | PASS — `42`, exit 0 |
| Python runner | PASS — `42`, exit 0 |
| C compiler | PASS — gcc built and ran, `42` |
| C++ compiler | PASS — g++ built and ran, `42` |
| English voice | PASS — Piper (`piper:en`), valid WAV |
| Spanish voice | PASS — eSpeak NG (`espeak-ng:es`), valid WAV |
| Portuguese voice | PASS — eSpeak NG (`espeak-ng:pt`), valid WAV |
| English, Spanish, Portuguese replies | PASS — each greeted in its language |
| Bench Press 2027 self-benchmark | 8 passed, 1 not checked |
| Online update check | PASS — CURRENT, 1.0.0 |
| Self-diagnostic | PASS — 8 checks reviewed, core systems up |
| Gemini live reasoner | NOT CHECKED — the connected key was rejected |
| GitHub push / pull request with a real token | NOT TESTED — connectivity only |

## Not exercised

- Live Gemini replies and image reading (no accepted model key at test time).
- A real GitHub write with a valid token.
- Payments (UI removed; Stripe code parked).
- An actual microphone dictation session.
- Automatic installation of updates.

## Credit

Built together by AARPOTECH and FreeMilk.  
"Minty Moe, by Richard Dale Medcoff Jr., AARPOTECH"
