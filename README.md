# YouTube AutoPiP — v0.2.0 RC8 · CDP Lab

Experimental extension for Brave desktop. Opens native Picture-in-Picture for a playing YouTube video when leaving its tab and closes it on return. No external services or analytics.

## Install / update

1. Extract the ZIP and open `brave://extensions/`.
2. Remove or disable earlier versions. Enable developer mode and load the folder containing `manifest.json`.
3. Reload YouTube, play an audible video, click inside the page, and switch tabs.
4. Return to YouTube and left-click the extension toolbar icon. Inspect the status and try the manual button if needed.
5. Check the YouTube site information icon → Site settings → Automatic picture-in-picture → Allow, if exposed. Browser settings may also expose `brave://settings/content/autoPictureInPicture`. If no setting exists, do not change unrelated flags.

## RC8 — Experimental CDP fallback

Separate unpacked laboratory build from validated RC5. Chromium's ordinary native auto-PiP does not necessarily enter on minimized (hidden) window state. This experiment adds the browser's documented debugger permission and temporarily attaches only to an active YouTube tab in a minimized normal window. Uses a fixed Runtime.evaluate request with userGesture, detaches in finally, never suppresses the browser's debugging warning, and stores only local per-tab diagnostic status. No simulated clicks, playback interruption, native executable, downloads or external services.

The debugger permission is broad and may trigger an additional browser permission warning when installing this build. The experimental switch is OFF by default, and must be enabled explicitly. It is not a release recommendation; use only in a trusted local test profile. The normal RC5 tab path remains in place. Debugger attachment can be refused if DevTools is open or policy forbids it. Browser restrictions may still prevent operation. Do not disable browser security settings. If the experiment fails, disable its switch or return to main. The native geometry is browser-managed.

Test: enable both switches once, play an audible YouTube video, wait at least 10 seconds without interacting, minimize via the window button, restore, repeat 10 times without clicking the player. Check the last CDP result after failure. Verify ten ordinary tab cycles with the experiment OFF and ON, manual PiP, multiple tabs and disabled global switch. No CI.

## RC5 — Stable Baseline

Recovery checkpoint built directly from the user-validated v0.1.0 RC3 on main. Only the version label, popup version text and documentation change. The video engine, settings bridge, icons, popup logic and tests are byte-for-byte unchanged. The experimental window-focus service worker and explicit minimization handling from v0.2.0 RC1–RC4 are absent.

Validate ten consecutive tab departures and returns before any further changes. Also test minimizing and restoring: the original engine may already respond if Brave reports the tab as hidden. If not, investigate minimization separately. Do not consider explicit minimization or Alt+Tab supported until verified on real Brave. If a black player persists even on this baseline, compare with the extension disabled and record the browser PiP state; the browser itself may be involved.

## RC3 — Quick Controls

- Original red PiP/play icon in 16, 32, 48 and 128 px PNG sizes.
- Global automatic-mode switch, enabled by default, saved in `chrome.storage.local`; changes reach open YouTube tabs without reload.
- Switching off closes an automatically owned PiP without pausing; manual PiP remains available. The browser or site may still independently trigger its own PiP.
- After updating the unpacked extension, reload existing YouTube tabs once. No background services or CI.

## RC2 core

- Native Media Session handler plus one compatibility request on `visibilitychange` when hidden.
- Toolbar diagnostic popup with playback, native registration, last request and error. Manual toggle.
- Same video element, no restart or copying of media. Only automatically closes PiP owned by the extension on return.
- `scripting` and YouTube-only host permissions enable the diagnostic and manual action. No access to unrelated origins.

A browser may deny `requestPictureInPicture()` without transient user activation; the compatibility path is best effort, not a bypass. Native registration does not guarantee Brave dispatches the action. Brave's open issue #56948 reports a failure in stable releases. Native window size and screen position are browser-managed; the extension cannot read or restore absolute coordinates using the standard video PiP API. Real Brave validation is required. Switching desktop applications without hiding the tab is not supported in this RC.

## Local validation

`node --test tests/autopip.test.cjs`

These are mocked browser API tests, not real Brave UI tests. No GitHub Actions workflows.

Manual: check icon, switch on/off, persistence after restart, settings across tabs, installation, popup detection, manual opening, automatic opening, return/continuity, 10 repetitions, resize/reposition, paused playback. Capture the popup error after a failed switch. Do not change unrelated flags.

## References

- https://github.com/brave/brave-browser/issues/56948
- https://developer.chrome.com/blog/automatic-picture-in-picture-media-playback
- https://developer.chrome.com/blog/automatic-picture-in-picture-initiated-by-the-browser
