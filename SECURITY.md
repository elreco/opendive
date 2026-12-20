# Reporting issues in OpenDive Ghost

Please [report vulnerabilities privately](https://github.com/elreco/opendive/security/advisories/new). Include a minimal reproduction, OS, webview and app version. Exclude credentials, SDP offers, real screen contents and personal conversations.

This document applies to the development branch `ghost`. See the [security notes on main](https://github.com/elreco/opendive/blob/main/SECURITY.md) for 1.x.

## Data flow

- The companion and focus timer run locally. Ghost keeps UI state in memory and has no telemetry service.
- Text is sent to a local Codex CLI app server through standard input. Ghost checks for a ChatGPT account before submitting the question. It removes OpenAI and Codex API keys from the child's environment. Each question starts a new ephemeral thread in a temporary directory with a read-only sandbox, no execution environments and no Ghost tools. The app ends the process on cancellation or timeout. Use a trusted Codex installation and configuration. The CLI has its own authentication, configuration, logging and network behavior.
- For voice, the Rust process reads `OPENAI_API_KEY` from the environment, sends the WebRTC offer to `https://api.openai.com/v1/live/sessions` with `store: false` and returns the SDP answer to the webview. Provider errors are not forwarded verbatim. The media streams go to OpenAI over WebRTC. The key is never intentionally passed to the UI. Do not distribute a shared key with an app build.
- Voice starts with a user action. The microphone is required. The optional screen picker requests video only. Review the chosen source and remove private information first. Everything visible there, including notifications, may be shared. Ending the session cannot recall data already sent. Charges can apply even if initialization fails after the API accepts a request.
- Ghost has no desktop action implementation. Incoming text is rendered as text. The main window receives only drag, minimize and close window permissions plus the app's custom commands.

The client-side session timer and UI checks are conveniences. They cannot enforce a billing limit. Monitor your API account and revoke exposed credentials immediately. Do not use production secrets with unreviewed development code.

## Development builds

Only run code you trust. Development mode loads Vite on loopback. Keep that port local. Test builds have no production signing, automatic updates, or notarization. Verify your platform's webview, permissions, and stop behavior before using real content.
