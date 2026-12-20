<p align="center"><img src="src-tauri/icons/128x128.png" width="88" alt="OpenDive Ghost"></p>

# OpenDive Ghost · 2.0

A little desktop companion with a focus timer, local tasks and optional voice and visual chat. Built with Tauri 2, Rust, Svelte, TypeScript and animated SVG. Works in English and French.

<p align="center">
  <img src="assets/ghost.png" width="304" alt="Sunset, a little floating Ghost and three shortcuts">
  &nbsp;
  <img src="assets/ghost-night.png" width="304" alt="The night theme with lilac headphones and a personal greeting">
</p>

**[Desktop builds and test results](https://github.com/elreco/opendive/actions/workflows/ghost.yml?query=branch%3Aghost)** · [Build locally](#build-locally) · [Data and permissions](SECURITY.md) · [Contributing](CONTRIBUTING.md)

Choose a successful run, sign in to GitHub and download your platform's archive under **Artifacts**. Extract it before opening the installer. These archives expire after 30 days. Windows builds are unsigned. The macOS application has a local ad hoc signature and is not notarized. Review the source and build locally if desired.

| System | Artifact | Package |
| --- | --- | --- |
| macOS 13+ Apple silicon | `ghost-macos-15` | DMG |
| macOS 13+ Intel | `ghost-macos-15-intel` | DMG |
| Windows x64 with WebView2 | `ghost-windows-latest` | NSIS installer |
| Debian / Ubuntu x64 with WebKitGTK 4.1 | `ghost-ubuntu-24.04` | DEB |

## Meet Ghost

<img src="assets/ghost-mini.png" width="128" align="right" alt="Compact mode with a running timer">

- Drag the title or Ghost to move the window. Click Ghost for a little surprise. The small window button leaves just Ghost and a draggable label on the desktop. Click the companion to reopen.
- **Focus** runs for 1 to 120 minutes, with pause, resume, optional chimes and short breaks. Your deadline survives sleep and restart. Launch a session from a task using its timer button.
- **Tasks** stays on your device. Check items off, edit them and undo a deletion. Settings remember your display name, chat tone, language, pinning, headphones and landscape. Turn off motion or use the system preference.
- Press **Esc** to stop active media or go back. **Ctrl / ⌘ K** opens chat. Use **+** for image attachments, folder shortcuts and local commands.

| Local action | English | Français |
| --- | --- | --- |
| Start a timer | `focus 15` | `minuteur 15` |
| Save a task | `note Buy bread` | `note Acheter du pain` |
| Open Downloads | `open downloads` | `ouvre mes téléchargements` |
| Show shortcuts | `help` | `aide` |

Recognized shortcuts are labeled as local before you submit. Other messages use Codex. The local companion needs no account or API key. Only the four built-in folder shortcuts can open local destinations. AI replies cannot click, type, run shell commands or invoke those shortcuts.

## Conversations

### ChatGPT via Codex

Install the [Codex CLI](https://developers.openai.com/codex/cli/) and reopen Ghost. If you already signed in with ChatGPT, send a message. Otherwise select **Settings → Sign in** or run `codex login`. The CLI handles sign-in. Account usage limits apply. API-key-only Codex sessions are declined.

Paste an image or attach a JPEG, PNG or WebP via **+**. Use **the microphone in the composer** to record up to 30 seconds. Review before sending. Ghost checks the available Codex models for the required input types. Text remains available if an attachment is unsupported. Read-aloud needs a matching local system voice exposed by the webview.

Each question starts an ephemeral thread with up to four previous text exchanges. Chat history stays in memory by default. Local history is optional and saves up to 24 text exchanges. See [data flows](SECURITY.md) before sharing.

### Optional GPT-Live voice

**Live** opens a separate, paid WebRTC call with `gpt-live-1.2`. Supply a personal OpenAI API key in this window for the current app session or set `OPENAI_API_KEY` before launch. The key field never saves the value in browser storage. The Live API is billed separately from ChatGPT and initialization can incur charges.

The call starts in [paid standby](https://developers.openai.com/api/docs/guides/live-conversations#managing-idle-sessions), wakes when you speak and returns to standby after 10 seconds without a transcript. Standby still transmits your mic and any shared screen. The three-minute timer includes standby. It is a local safeguard and cannot guarantee a spending limit.

Audio calls need microphone permission and WebRTC. To share a screen, enable the switch before pressing **Start paid call** and choose a source with no sensitive content. Sharing also requires a webview with a screen picker and H.264 support. Linux uses a native microphone prompt. Stop, close, minimize or switch to mini mode to stop capture.

## Build locally

Install [Tauri's desktop prerequisites](https://v2.tauri.app/start/prerequisites/), current stable Rust and Node.js 24 or newer.

```sh
git clone --branch ghost https://github.com/elreco/opendive.git
cd opendive
npm ci
npm start
```

Run `npm run check`, `cargo test --locked --manifest-path src-tauri/Cargo.toml`, and `npm run dist`. The installer is under `src-tauri/target/release/bundle/`. The browser-only preview (`npm run dev`) runs the local UI and timer. Voice, desktop and Codex features require the native app.

Ghost has a separate app identifier. It does not update the [OpenDive 1.x desktop controller on main](https://github.com/elreco/opendive/tree/main). The 1.x site, demos and original desktop automation features remain there. The historic `docs/` and `site/` folders in this branch are separate from the Ghost build.

## Credits and license

OpenDive builds on [Opensky](https://github.com/saadkamal/opensky). [Original demo credits](https://github.com/elreco/opendive/blob/e906001c747a635c430ae7d325a230c026ed6c64/demo/README.md#credits) · [DM Sans](public/licenses/dm-sans.txt) · [Lucide](public/licenses/lucide.txt) · [MIT](LICENSE).

Copyright 2026 Saad Kamal and Opensky contributors. Third-party software, media and hosted services have their own terms.
