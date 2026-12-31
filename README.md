# YouTube AutoPiP — v0.4.0 RC1 · Performance & Stability

Experimental Brave desktop extension. Native PiP opens when leaving a playing YouTube tab and closes on return. The regular RC5 engine is unchanged. RC9 introduced a separately controlled experimental CDP path to minimize the actual browser window, without pausing or replaying video.

## UX/UI Experience

- Compact control panel with native player state, contextual manual action, clear global automation and minimization switches.
- System, light and dark themes with local persistence.
- Keyboard focus indicators, native controls, reduced-motion support, and collapsible diagnostics.
- The minimization permission warning is always visible. The RC5 tab engine and RC9 security boundaries are preserved.
- The global switch controls both automatic paths; its OFF state disables the minimization control without erasing the saved preference.

The v0.3.0 interface was validated by the maintainer in Brave; only its version labels change in this release.

## Performance & Stability

- One window snapshot per scan pass; cache only successful restores, evict on navigation/close and rebuild after a service worker restart.
- When minimization is disabled, perform one successful cleanup and skip subsequent tab enumeration until relevant settings change. Fresh authorization and tab/document/context checks still precede privileged commands.
- Coalesce overlapping scans and preserve an initial pass during bursts of window events. Keep the existing delayed settling pass for Brave window-state transitions.
- CDP command deadline of four seconds, with a twelve-second aggregate command budget measured from the start of a handle. Cancel pending command waits on navigation, removal, disable or debugger detachment. Attempt detach in `finally`; retry failed cleanup on later scan events without attaching again.
- Clear diagnostic entries on navigation/close, including cancelled in-flight operations. No new permissions or dependencies.

The 45 inherited tests and 17 new stability/performance tests passed locally (62 total). A deterministic comparison against the approved v0.3.0 baseline and instructions for reproduction are in [PERFORMANCE.md](PERFORMANCE.md). The benchmark counts mocked browser API calls, not actual Brave CPU, memory or latency. Real Brave validation remains necessary.

## Install and test

Load the repository folder in `brave://extensions/` in developer mode. Review the debugger permission warning. Reload YouTube after updating. For minimization, explicitly enable both switches; the new preference starts OFF even when upgrading RC8. Wait ten seconds without touching the video, minimize directly, restore and repeat ten times. Verify tab switching with the new option both off and on, manual PiP, disabled global mode, multiple tabs, navigation and debugger warning removal. No security flags should be disabled.

## Security and privacy

Only the extension service worker initiates CDP, with a dedicated isolated world, fixed commands, exact YouTube origin checks, pinned document and unique execution context, cancellation, timeout and detach. No external traffic or telemetry. Debugger permission cannot be optional in Chromium; it remains granted even when the switch is off. Prefer the [RC5 build without debugger permission](https://github.com/AdolfoGu/YouTube-AutoPiP/tree/fd811b77f65d7f6e50408bcb9f18dc349e6132bf) if you do not want this permission. See [SECURITY.md](SECURITY.md) for the threat model and residual risks. Native window geometry remains browser-managed.

## Local validation

`node --test`, `node scripts/audit.cjs`, and `node scripts/benchmark.cjs`. Optional: `semgrep scan --config .semgrep.yml --metrics=off --error .` after installing Semgrep locally. Mock browser API tests and static review do not replace testing in Brave or an independent security audit. No GitHub Actions.

References: [debugger API](https://developer.chrome.com/docs/extensions/reference/api/debugger), [permissions API](https://developer.chrome.com/docs/extensions/reference/api/permissions), [CDP Runtime](https://chromedevtools.github.io/devtools-protocol/tot/Runtime/), [Chromium security FAQ](https://chromium.googlesource.com/chromium/src/+/HEAD/extensions/docs/security_faq.md).
