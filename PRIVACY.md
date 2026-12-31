# Privacy policy — YouTube AutoPiP v1.0.0

The extension runs locally in Brave. It does not implement analytics, advertising, accounts, cloud sync, or a server endpoint. It does not send browsing data or video content to the maintainer. YouTube and Brave continue to apply their own privacy policies.

## Local data

- `chrome.storage.local`: automatic-mode, experimental minimization and theme preferences.
- `chrome.storage.session`: temporary per-tab diagnostic status codes. No URLs, credentials or video contents are persisted by the diagnostic system.
- Browser tab/window information and the current YouTube video element are processed transiently to determine eligibility and restore PiP.

## Debugger permission

The manifest requires the broad `debugger` permission. The experimental minimization feature is off by default on fresh installs; when enabled, the extension temporarily attaches to eligible YouTube tabs in minimized windows. It does not intentionally inspect cookies, credentials or network traffic. The browser warning is not hidden. The permission remains granted when the feature is disabled. See [SECURITY.md](SECURITY.md) for limitations and residual risk.

## Data controls

Disable the experimental option or global automation at any time. Remove the extension in Brave to remove its local extension data and permissions. The extension does not run in private windows. Report privacy concerns through the project's security reporting process.
