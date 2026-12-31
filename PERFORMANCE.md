# Performance & Stability — v0.4.0 RC1

## Reproducible comparison

Baseline: approved v0.3.0 commit `59427cf4cf0e2f386a5c1c1d4e582068ecfaa38e`.

Run `node scripts/benchmark.cjs` from a Git checkout containing the baseline commit. For a source archive without history, pass the path to the baseline `background.js` as the first argument. No network, external dependencies or CI are required. The benchmark uses the same deterministic Node VM harness for both versions with 20 YouTube tabs in a normal window, 100 scan passes, and no active minimization session. Each configuration starts with a fresh worker. Values are browser API invocation counts, not measurements of wall-clock latency, RAM, CPU, battery use, or actual Brave performance.

| Metric | Enabled baseline | Enabled RC1 | Disabled baseline | Disabled RC1 |
| --- | ---: | ---: | ---: | ---: |
| Tab enumeration | 100 | 100 | 100 | 1 |
| Individual tab reads | 2,000 | 20 | 2,000 | 20 |
| Individual window reads | 2,000 | 20 | 2,000 | 20 |
| Window snapshots | 0 | 100 | 0 | 0 |
| Script executions / restores | 2,000 | 20 | 2,000 | 20 |
| Preference reads | 0 | 100 | 0 | 100 |
| Total above (scripts counted once) | 6,100 | 360 | 6,100 | 161 |

The normal-window scenario reduces repeated script executions by 99%. The disabled scenario reduces tab enumeration by 99%. The new preference read and window snapshot are intentional safety/scheduling costs. Results do not generalize to active CDP sessions, rapid navigation or every browser configuration.

## Stability checks

Run `node --test` and `node scripts/audit.cjs`. The 17 new tests cover idle work, disabled mode, 100 simulated minimize/restore cycles, worker restart, concurrent scans, continuous events, cancellation, timeouts, failed detach/restore, navigation, closed tabs, inactive tabs and multiple windows. In the successful 100-cycle simulation, 100 attachments and 100 detachments completed with no pending session or open debugger at the end. Browser API failures remain possible; command waits have a deadline but browser attach/detach calls are not forcibly interruptible. A rejected detach is reported and retried on later scan events, not guaranteed to succeed. The warning remains visible and users may need to stop debugging manually.

## Manual validation in Brave

- Verify ten ordinary tab cycles with minimization OFF and ON; verify ten direct minimize/restore cycles without touching the video.
- Repeat with multiple YouTube tabs/windows, paused videos, theme changes and manual PiP.
- Navigate away, close a tab or disable automatic mode during operation; verify no lingering debugger warning and no black video.
- Keep a playing video open for at least 30 minutes, perform repeated cycles, and compare extension process CPU/memory in Brave Task Manager (`Shift+Esc`) with the same workload on v0.3.0. This manual measurement is still pending.
- Check the existing security warning and permissions. Semgrep is optional and must be installed locally; it was not run in the development environment. The static invariants are not a vulnerability scan or independent audit.
