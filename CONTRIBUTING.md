# Contributing to OpenDive Ghost

Target `ghost` for the Tauri companion. See [main](https://github.com/elreco/opendive/blob/main/CONTRIBUTING.md) for stable 1.x changes. Keep the existing website and stable releases independent.

Follow the setup in the [README](README.md). Run these checks from the repository root before submitting a change.

```sh
npm ci
npm run check
npm run test:ui  # requires a local installation of Chrome
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo clippy --locked --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
cargo test --locked --manifest-path src-tauri/Cargo.toml
npm run dist
```

Use mocked media and account responses in automated tests. Keep credentials, real screenshots and provider responses out of commits. The snapshots under `assets/ghost*.png` use synthetic data.

## Manual test checklist

Record OS, desktop session, CPU, display scales, webview version and any missing functionality.

- Launch without a key or Codex. The companion, language switch and focus timer should work offline.
- Drag between screens at different scales. Open and close compact mode at all four corners. On Wayland, record how the compositor positions the windows.
- Check keyboard controls, high contrast, reduced motion, minimizing, restoring, and quitting.
- Start a focus timer, switch to compact mode and verify the deadline after sleep.
- Try text with Codex missing, signed out and signed in via ChatGPT. Cancel in flight and retry. Never include a real account or prompts in a report.
- Use only a test account approved for API charges when testing voice. Deny microphone access and cancel the display picker. Check that sharing is off by default. Share only synthetic content.
- Verify that Stop, the OS stop-sharing button, the app's minimize and compact controls, network failure, timeout and closing the app release all capture devices.

Report security problems [privately](SECURITY.md).
