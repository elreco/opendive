# Security and privacy in OpenDive Ghost 2.0

Please [report vulnerabilities privately](https://github.com/elreco/opendive/security/advisories/new). Include a minimal reproduction, OS, webview and app version. Exclude credentials, SDP offers, real screen contents and personal conversations. See [main](https://github.com/elreco/opendive/blob/main/SECURITY.md) for OpenDive 1.x.

## Local data

Settings, the display name, tasks, the timer and daily completion count are stored in the local webview profile. This is ordinary unencrypted device storage. Do not use the task list for secrets. The display name, task list and timer are not automatically attached to AI requests.

Chat history is off by default. Enabling it includes the current conversation and retains up to 24 text exchanges on this device. Turning it off removes the saved history while keeping current messages in memory until you quit. Use **Clear conversation** to clear the active chat too. Clearing a chat cannot recall data already sent to a provider. Recordings, images and API keys are excluded from saved history.

## Optional network features

- Ghost launches the installed Codex CLI in a temporary directory, removes API key variables and checks that the account uses ChatGPT before submitting a question. Settings can launch `codex login` with the user's explicit action. Use a trusted CLI installation and configuration. Codex manages its own authentication, network access, configuration and logs.
- Each turn uses a separate ephemeral thread, a read-only sandbox, no execution environments and no Ghost tools. The submission includes the current input, selected response style and up to four recent text exchanges. The CLI is asked for compatible models before submitting voice or image data. Ghost declines tool and approval requests. The process is stopped on cancellation or timeout. Responses render as ordinary text.
- Image attachments are drawn to a local canvas and re-encoded as JPEG before submission. Short microphone clips are held as mono WAV in memory. Preview them before pressing **Send**. Local voice playback uses only system voices marked local by the webview.
- Live uses a separate OpenAI API key. An environment key takes precedence. A key entered in the UI is sent to Rust, cleared from the field and held in process memory until forgotten or the app exits. It is not stored in preferences. Never place a real key in a repository, build, shared device, `VITE_` variable, diagnostic report or frontend bundle.
- The Rust process posts the WebRTC offer to `https://api.openai.com/v1/live/sessions` with `store: false`. It returns an SDP answer to the webview. Audio and the optionally selected screen stream directly to OpenAI. Ghost does not request camera or system audio. Visible notifications and private details can appear in the shared screen. Review the source first.
- Live starts in paid standby and requests standby again after 10 seconds without a transcript. Standby leaves capture active. Only screen sharing negotiates a video track. The three-minute client timer can be delayed by suspension. Watch the operating system's recording indicators and your provider's billing. Charges can apply at session initialization.
- Leaving the call view, pressing Stop, entering compact mode or minimizing via the app stops capture. Ghost also listens for visibility changes, ended tracks and connection failures. For a running session it requests closure and gives the server up to 15 seconds to confirm it over the data channel. Capture stops immediately. If the app exits or connectivity drops first, final usage may be unconfirmed. Use Stop before quitting.

## Desktop boundary

The local window can move, pin, minimize or close itself. Desktop shortcuts accept only enumerated folders resolved by the operating system. The documentation link points to a fixed Codex URL. There is no general command runner, automatic clicking, clipboard scraping or remote control service. UI actions are initiated by the user. Ghost does not install a background service or global keyboard hook.

Run only trusted builds. Development mode loads Vite on loopback. GitHub artifacts are built without production signing keys. The ad hoc Mac signature verifies package integrity locally and is not a verified publisher identity. Windows builds have no Authenticode signature. Report an unexpected installer prompt or altered package privately.
