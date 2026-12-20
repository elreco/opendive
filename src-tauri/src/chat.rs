use serde_json::{json, Value};
use std::{env, process::Stdio, time::Duration};
use tokio::{
    io::{AsyncBufRead, AsyncBufReadExt, AsyncWrite, AsyncWriteExt, BufReader},
    process::Command,
    sync::{watch, Mutex},
};

type Result<T> = std::result::Result<T, &'static str>;

#[derive(Default)]
pub struct Conversation(Mutex<Option<watch::Sender<()>>>);

#[tauri::command]
pub async fn cancel(state: tauri::State<'_, Conversation>) -> Result<()> {
    if let Some(tx) = state.0.lock().await.as_ref() {
        let _ = tx.send(());
    }
    Ok(())
}

#[tauri::command]
pub async fn ask(message: String, state: tauri::State<'_, Conversation>) -> Result<String> {
    let message = message.trim();
    if message.is_empty() || message.chars().count() > 2000 {
        return Err("message");
    }
    let (tx, mut rx) = watch::channel(());
    {
        let mut guard = state.0.lock().await;
        if guard.is_some() {
            return Err("busy");
        }
        *guard = Some(tx);
    }
    let result = tokio::select! {
        _ = rx.changed() => Err("cancelled"),
        outcome = tokio::time::timeout(Duration::from_secs(60), run(message)) => {
            outcome.unwrap_or(Err("timeout"))
        }
    };
    state.0.lock().await.take();
    result
}

fn program() -> Result<Command> {
    let mut dirs = Vec::new();
    if let Some(home) = env::home_dir() {
        dirs.push(home.join(".local/bin"));
        dirs.push(home.join(".codex/packages/standalone/current/bin"));
    }
    #[cfg(target_os = "macos")]
    dirs.extend(
        [
            "/opt/homebrew/bin",
            "/usr/local/bin",
            "/Applications/Codex.app/Contents/Resources",
        ]
        .map(std::path::PathBuf::from),
    );
    #[cfg(windows)]
    if let Some(appdata) = env::var_os("APPDATA") {
        dirs.push(std::path::PathBuf::from(appdata).join("npm"));
    }
    dirs.extend(
        env::split_paths(&env::var_os("PATH").unwrap_or_default()).filter(|p| p.is_absolute()),
    );
    let name = if cfg!(windows) { "codex.exe" } else { "codex" };
    if let Some(path) = dirs.iter().map(|d| d.join(name)).find(|p| p.is_file()) {
        return Ok(Command::new(path));
    }
    #[cfg(windows)]
    {
        // npm also ships a JS entry point. Never run a .cmd file through a shell.
        let find = |name: &str| dirs.iter().map(|d| d.join(name)).find(|p| p.is_file());
        if let (Some(node), Some(js)) = (
            find("node.exe"),
            find("node_modules/@openai/codex/bin/codex.js"),
        ) {
            let mut cmd = Command::new(node);
            cmd.arg(js);
            return Ok(cmd);
        }
    }
    Err("codex")
}

async fn run(message: &str) -> Result<String> {
    let dir = tempfile::tempdir().map_err(|_| "chat")?;
    let mut cmd = program()?;
    #[cfg(windows)]
    cmd.creation_flags(0x08000000);
    let mut child = cmd
        .args([
            "app-server",
            "--stdio",
            "-c",
            r#"model_provider="openai""#,
            "-c",
            r#"web_search="disabled""#,
            "-c",
            "features.shell_tool=false",
            "-c",
            "features.apps=false",
            "-c",
            "features.multi_agent=false",
            "-c",
            "mcp_servers={}",
        ])
        .env_remove("OPENAI_API_KEY")
        .env_remove("CODEX_API_KEY")
        .env_remove("OPENAI_BASE_URL")
        .current_dir(dir.path())
        .kill_on_drop(true)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|_| "codex")?;
    let input = child.stdin.take().ok_or("chat")?;
    let output = child.stdout.take().ok_or("chat")?;
    let reply = exchange(message, input, BufReader::new(output)).await;
    let _ = child.kill().await;
    reply
}

async fn send(input: &mut (impl AsyncWrite + Unpin), packet: Value) -> Result<()> {
    input
        .write_all(format!("{packet}\n").as_bytes())
        .await
        .map_err(|_| "chat")
}

async fn exchange(
    message: &str,
    mut input: impl AsyncWrite + Unpin,
    output: impl AsyncBufRead + Unpin,
) -> Result<String> {
    send(&mut input, json!({"method":"initialize", "id":1, "params":{
        "clientInfo":{"name":"opendive", "title":"OpenDive Ghost", "version":env!("CARGO_PKG_VERSION")},
        "capabilities":{"experimentalApi":true}
    }})).await?;
    let mut lines = output.lines();
    let mut waiting = 1;
    let mut reply = String::new();
    // A single short-lived server and thread per question. Notifications can
    // arrive before the acknowledgment of turn/start.
    while let Some(line) = lines.next_line().await.map_err(|_| "chat")? {
        let packet: Value = serde_json::from_str(&line).map_err(|_| "chat")?;
        if packet.get("method").is_some() && packet.get("id").is_some() {
            // Never handle tools, approvals or account changes.
            return Err("chat");
        }
        if packet["id"].as_u64() == Some(waiting) {
            let result = packet.get("result").ok_or("chat")?;
            match waiting {
                1 => {
                    send(&mut input, json!({"method":"initialized", "params":{}})).await?;
                    send(
                        &mut input,
                        json!({"method":"account/read","id":2,"params":{"refreshToken":false}}),
                    )
                    .await?;
                }
                2 => {
                    if result["account"]["type"] != "chatgpt" {
                        return Err("login");
                    }
                    send(&mut input, json!({"method":"thread/start","id":3,"params":{
                        "modelProvider":"openai","ephemeral":true,"sandbox":"read-only",
                        "approvalPolicy":"never","environments":[],"config":{"mcp_servers":{}},
                        "baseInstructions":"You are Ghost, OpenDive's friendly companion. Answer the user's question briefly in their language. You are text-only. Never use tools, read files or act on the desktop."
                    }})).await?;
                }
                3 => {
                    let thread = result["thread"]["id"].as_str().ok_or("chat")?;
                    send(
                        &mut input,
                        json!({"method":"turn/start","id":4,"params":{
                            "threadId":thread,"input":[{"type":"text","text":message}]
                        }}),
                    )
                    .await?;
                }
                _ => {}
            }
            waiting += 1;
        } else if waiting >= 4 {
            match packet["method"].as_str() {
                Some("item/completed") if packet["params"]["item"]["type"] == "agentMessage" => {
                    reply = packet["params"]["item"]["text"]
                        .as_str()
                        .unwrap_or("")
                        .trim()
                        .chars()
                        .take(6000)
                        .collect();
                }
                Some("turn/completed") => {
                    return if packet["params"]["turn"]["status"] == "completed" && !reply.is_empty()
                    {
                        Ok(reply)
                    } else {
                        Err("chat")
                    };
                }
                _ => {}
            }
        }
    }
    Err("chat")
}

#[cfg(test)]
mod tests {
    use super::*;
    const INIT: &str = "{\"id\":1,\"result\":{}}\n";
    const LOGIN: &str = "{\"id\":2,\"result\":{\"account\":{\"type\":\"chatgpt\"}}}\n";

    #[tokio::test]
    async fn refuses_api_key_account_without_sending_the_prompt() {
        let mut packets = vec![];
        let server = format!(
            "{INIT}{}\n",
            json!({"id":2,"result":{"account":{"type":"apiKey"}}})
        );
        assert_eq!(
            exchange("private question", &mut packets, server.as_bytes()).await,
            Err("login")
        );
        assert!(!String::from_utf8(packets)
            .unwrap()
            .contains("private question"));
    }

    #[tokio::test]
    async fn text_round_trip_including_early_notifications() {
        let mut packets = vec![];
        let server = format!(
            "{INIT}{LOGIN}{}",
            r#"{"id":3,"result":{"thread":{"id":"a"}}}
{"method":"item/completed","params":{"item":{"type":"agentMessage","text":" Bonjour "}}}
{"id":4,"result":{"turn":{"id":"b"}}}
{"method":"turn/completed","params":{"turn":{"status":"completed"}}}
"#
        );
        assert_eq!(
            exchange("salut\n\"", &mut packets, server.as_bytes())
                .await
                .unwrap(),
            "Bonjour"
        );
        let body = String::from_utf8(packets).unwrap();
        let data: Vec<Value> = body
            .lines()
            .map(|s| serde_json::from_str(s).unwrap())
            .collect();
        assert_eq!(data[3]["params"]["ephemeral"], true);
        assert_eq!(data[3]["params"]["environments"], json!([]));
        assert_eq!(data[4]["params"]["input"][0]["text"], "salut\n\"");
    }

    #[tokio::test]
    async fn drops_approval_requests() {
        let server = format!(
            "{INIT}{LOGIN}{}",
            r#"{"id":9,"method":"item/commandExecution/requestApproval"}"#
        );
        assert_eq!(exchange("hi", vec![], server.as_bytes()).await, Err("chat"));
    }
}
