# Security policy — v1.0.0

## Scope and permissions

The v1.0.0 release retains the validated v0.4.0 worker and the normal tab-switching engine is identical to the user-validated RC5. The experimental minimize feature requires Chromium's broad `debugger` permission. Chromium does not allow it as an optional permission. The switch is OFF by default (including upgrades from RC8); disabling it stops new debugging operations but does not revoke the manifest permission. To avoid granting debugger at all, use the [RC5 build without debugger permission](https://github.com/AdolfoGu/YouTube-AutoPiP/tree/fd811b77f65d7f6e50408bcb9f18dc349e6132bf). Do not install untrusted forks or hide Brave's debugging warning.

## Threat model and mitigations

- Only an explicitly enabled feature and an active tab in a minimized normal, non-incognito window may start a session. Exact HTTPS YouTube origins only; reject pending navigation, credentials, and non-default ports.
- The service worker initiates all debugging; it exposes no runtime message endpoint. The normal page-world API cannot request a privileged operation. A separate isolated extension script owns only a candidate video for the current cycle.
- Four fixed CDP command types, no network interception, cookie/storage inspection, downloads, input simulation, remote code or page-provided expressions. Use the browser-reported top frame and a dedicated isolated execution context with a unique context ID. Verify the pinned document, frame/loader and tab again before evaluating. No universal-access grant; respect CSP where the API allows.
- A per-tab lock prevents duplicate sessions. Navigation, tab removal, disabling the feature, timeouts, and debugger detachment cancel work; detach is attempted in finally, with later retries if cleanup fails. The browser controls debugger behavior and can refuse attachment.
- Only a fixed diagnostic enum is stored in session storage. No browsing history, URLs, cookies, network content, credentials, or telemetry are stored by the lab. The preference is local. Private browsing is disallowed in the manifest.
- Native PiP ownership is confirmed against the candidate on successful response. Existing manual PiP is not intentionally claimed. Site DOM remains untrusted and same-video concurrent browser actions are not perfectly distinguishable.

## Residual risks

The debugger permission itself remains broad, including access beyond the host permissions in some CDP cases. Code-level checks are not a browser-enforced least-privilege sandbox. Navigation and browser failures can race a check; an already-sent command cannot be atomically revoked. An unexpected late PiP entry may need manual closure. A compromised extension package or browser is outside this threat model. RC9 passed the maintainer's 14-point Brave validation, including ten consecutive minimize/restore cycles and observed debugger detachment. This does not establish security across every environment. This is a source review and mock test suite, not an independent penetration test, a formal proof, or a guarantee of no vulnerabilities.

## Reporting

Report suspected vulnerabilities privately using GitHub private vulnerability reporting if enabled on the repository. Otherwise contact the maintainer for a private channel before sharing exploit details, logs or personal information. Provide version, browser version and minimal reproduction with sensitive data removed. No public disclosure of active exploit details until coordinated.

## Local verification

Run `node --test` and `node scripts/audit.cjs`. Optional static scan: `semgrep scan --config .semgrep.yml --metrics=off --error .` (requires a locally installed Semgrep). No CI or remote scanner required.
