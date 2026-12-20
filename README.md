# OpenDive Ghost

A small, open-source desktop companion for macOS, Windows and Linux. Ghost floats over your work, reacts to your pointer, and keeps a focus timer in view. You can ask a question through Codex or explicitly start a paid GPT-Live voice session.

**2.0.0-alpha.1 · Development branch.** This is a new Tauri 2 application. The stable desktop controller, downloads and website remain on [main](https://github.com/elreco/opendive/tree/main). This alpha cannot click, type or take actions on your desktop.

<p align="center">
  <img src="assets/ghost.png" width="335" alt="OpenDive Ghost with Focus, voice and a text input in French">
  &nbsp;&nbsp;
  <img src="assets/ghost-mini.png" width="136" alt="Compact Ghost with the focus timer">
</p>

## Try it locally

Install [Tauri's desktop prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS, a current stable Rust toolchain, and Node.js 24 or newer.

```sh
git clone --branch ghost https://github.com/elreco/opendive.git
cd opendive
npm ci
npm start
```

- **Move** Ghost by dragging the OpenDive title. Use the small window button or Escape from home for compact mode. Drag the label below the little ghost to move it. Click Ghost to reopen the panel.
- **Focus** runs offline for 5, 15 or 25 minutes. The clock uses a deadline so it catches up after sleep. Closing the app clears the timer.
- **Language** follows your system at launch. Click FR or EN to switch. System reduced motion settings are respected.
- **Text** uses a locally installed [Codex CLI](https://developers.openai.com/codex/cli/) signed in with ChatGPT through `codex login`. Ghost starts a fresh, ephemeral thread for each question. Only send text you want to share with OpenAI. Your account limits apply.
- **Voice** uses `gpt-live-1.2`. Set `OPENAI_API_KEY` in the environment that launches the app. Never commit it or put it in a `VITE_` variable. [API usage is billed separately](https://developers.openai.com/api/docs/pricing/), including session initialization. Voice starts only after you press **Start session**. Screen sharing is optional and requires selecting a source. Stop ends the session. Ghost also stops after three minutes, on switching to compact mode or when you use its minimize button. The time limit is a local safeguard, not a spending cap.

The ghost and timer need no account, keys or model downloads. There is no automatic login, automatic capture, remote control or background recording. See [data flows and limitations](SECURITY.md).

## Build and test

```sh
npm run check
cargo test --locked --manifest-path src-tauri/Cargo.toml
npm run dist
```

Run the build on each target OS. Output goes to `src-tauri/target/release/bundle/`. The configured packages are DMG, NSIS and DEB. These development builds are unsigned. They do not update or replace OpenDive 1.x.

The UI uses Svelte, TypeScript, local SVG and the system webview. Rust handles window placement, Codex and the Live handshake. There is no Electron dependency or fallback. A browser preview with `npm run dev` only exercises the interface and offline timer.

### Alpha limitations

- Actual microphone, H.264, WebRTC and display picker support depend on the platform webview, codec packages and permissions. Voice or sharing may be unavailable.
- Window positioning and always-on-top behavior depend on your window manager. Wayland manages window placement itself.
- See [the test checklist](CONTRIBUTING.md) for what to verify on each platform. Model access and native media capture are outside the automated tests.
- The `docs/` and `site/` directories contain the existing 1.x site. They are separate from the Ghost build.

## Credits and license

OpenDive builds on [Opensky](https://github.com/saadkamal/opensky). [Original demo credits](https://github.com/elreco/opendive/blob/e906001c747a635c430ae7d325a230c026ed6c64/demo/README.md#credits) · [DM Sans license](assets/dm-sans-LICENSE.txt) · [MIT](LICENSE).

Copyright 2026 Saad Kamal and Opensky contributors. Third-party software, media and hosted services have their own terms.
