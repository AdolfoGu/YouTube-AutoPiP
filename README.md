# YouTube AutoPiP — v0.2.0 RC5

Experimental extension for Brave desktop. Opens native Picture-in-Picture for a playing YouTube video when leaving its tab and closes it on return. No external services or analytics.

## Install / update

1. Extract the ZIP and open `brave://extensions/`.
2. Remove or disable earlier versions. Enable developer mode and load the folder containing `manifest.json`.
3. Reload YouTube, play an audible video, click inside the page, and switch tabs.
4. Return to YouTube and left-click the extension toolbar icon. Inspect the status and try the manual button if needed.
5. Check the YouTube site information icon → Site settings → Automatic picture-in-picture → Allow, if exposed. Browser settings may also expose `brave://settings/content/autoPictureInPicture`. If no setting exists, do not change unrelated flags.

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
