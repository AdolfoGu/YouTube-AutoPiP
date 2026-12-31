# YouTube AutoPiP — v0.3.0 RC1 · UX/UI Experience

Experimental Brave desktop extension. Native PiP opens when leaving a playing YouTube tab and closes on return. The regular RC5 engine is unchanged. RC9 introduced a separately controlled experimental CDP path to minimize the actual browser window, without pausing or replaying video.

## UX/UI Experience

- Compact control panel with native player state, contextual manual action, clear global automation and minimization switches.
- System, light and dark themes with local persistence.
- Keyboard focus indicators, native controls, reduced-motion support, and collapsible diagnostics.
- The minimization permission warning is always visible. The RC9 engine, permission set and privileged CDP path are unchanged.
- The global switch controls both automatic paths; its OFF state disables the minimization control without erasing the saved preference.

The 37 inherited regression/security tests and seven popup tests run locally with `node --test`. The popup was also rendered in headless Chromium with simulated browser extension APIs; this does not establish real Brave compatibility.

## Install and test

Load the repository folder in `brave://extensions/` in developer mode. Review the debugger permission warning. Reload YouTube after updating. For minimization, explicitly enable both switches; the new preference starts OFF even when upgrading RC8. Wait ten seconds without touching the video, minimize directly, restore and repeat ten times. Verify tab switching with the new option both off and on, manual PiP, disabled global mode, multiple tabs, navigation and debugger warning removal. No security flags should be disabled.

## Security and privacy

Only the extension service worker initiates CDP, with a dedicated isolated world, fixed commands, exact YouTube origin checks, pinned document and unique execution context, cancellation, timeout and detach. No external traffic or telemetry. Debugger permission cannot be optional in Chromium; it remains granted even when the switch is off. Prefer the RC5 build on main if you do not want this permission. See [SECURITY.md](SECURITY.md) for the threat model and residual risks. Native window geometry remains browser-managed.

## Local validation

`node --test` and `node scripts/audit.cjs`. Optional: `semgrep scan --config .semgrep.yml --metrics=off --error .` after installing Semgrep locally. Mock browser API tests and static review do not replace testing in Brave or an independent security audit. No GitHub Actions.

References: [debugger API](https://developer.chrome.com/docs/extensions/reference/api/debugger), [permissions API](https://developer.chrome.com/docs/extensions/reference/api/permissions), [CDP Runtime](https://chromedevtools.github.io/devtools-protocol/tot/Runtime/), [Chromium security FAQ](https://chromium.googlesource.com/chromium/src/+/HEAD/extensions/docs/security_faq.md).
