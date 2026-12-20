use std::{path::PathBuf, process::Stdio};
use tauri::{AppHandle, Manager};
use tokio::process::Command;

const HELP: &str = "https://developers.openai.com/codex/cli/";

#[derive(Clone, Copy, Debug, serde::Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Destination {
    Downloads,
    Documents,
    Pictures,
    Desktop,
    Codex,
}

fn target(app: &AppHandle, destination: Destination) -> Result<PathBuf, &'static str> {
    let path = match destination {
        Destination::Desktop => app.path().desktop_dir(),
        Destination::Downloads => app.path().download_dir(),
        Destination::Documents => app.path().document_dir(),
        Destination::Pictures => app.path().picture_dir(),
        Destination::Codex => return Ok(PathBuf::from(HELP)),
    }
    .map_err(|_| "folder")?;
    if !path.is_absolute() || !path.is_dir() {
        return Err("folder");
    }
    Ok(path)
}

// No shell, arbitrary URL or user-controlled filesystem path. The model
// cannot invoke this command. A user must click the destination in the UI.
#[tauri::command]
pub async fn open_destination(
    app: AppHandle,
    destination: Destination,
) -> Result<(), &'static str> {
    let path = target(&app, destination)?;
    #[cfg(target_os = "linux")]
    let mut child = Command::new("/usr/bin/xdg-open");
    #[cfg(target_os = "macos")]
    let mut child = Command::new("/usr/bin/open");
    #[cfg(target_os = "windows")]
    let mut child = Command::new(
        PathBuf::from(std::env::var_os("SystemRoot").ok_or("folder")?).join("explorer.exe"),
    );

    child
        .arg(path)
        .env_remove("OPENAI_API_KEY")
        .env_remove("CODEX_API_KEY")
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());
    let mut process = child.spawn().map_err(|_| "folder")?;
    // Some file managers can stay open themselves. Do not kill them or
    // block the UI while waiting for them to exit.
    if let Ok(result) =
        tokio::time::timeout(std::time::Duration::from_secs(2), process.wait()).await
    {
        let status = result.map_err(|_| "folder")?;
        if !cfg!(target_os = "windows") && !status.success() {
            return Err("folder");
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_known_destinations() {
        for valid in ["documents", "pictures", "desktop", "downloads", "codex"] {
            assert!(serde_json::from_value::<Destination>(serde_json::json!(valid)).is_ok());
        }
        for invalid in [
            "command",
            "../Downloads",
            "file:///test",
            "https://example.com",
            "downloads && echo x",
        ] {
            assert!(serde_json::from_value::<Destination>(serde_json::json!(invalid)).is_err());
        }
    }
}
