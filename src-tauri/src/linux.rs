// WebKitGTK delegates microphone prompts to its embedder. Ask in a
// transient GTK dialog and grant only an audio-only, local request.
use gtk::prelude::{Cast, DialogExt, GtkWindowExt, WidgetExt};
use tauri::Manager;
use webkit2gtk::{
    PermissionRequestExt, SettingsExt, UserMediaPermissionRequest, UserMediaPermissionRequestExt,
    WebViewExt,
};

pub fn setup(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let win = app
        .get_webview_window("main")
        .ok_or("Missing main window")?;
    win.with_webview(|webview| {
        let view = webview.inner();
        if let Some(settings) = WebViewExt::settings(&view) {
            settings.set_enable_media_stream(true);
            settings.set_enable_webrtc(true);
        }
        view.connect_permission_request(|view, request| {
            let Some(media) = request.downcast_ref::<UserMediaPermissionRequest>() else {
                return false;
            };
            let local = view.uri().is_some_and(|uri| {
                uri.starts_with("tauri://localhost/")
                    || (cfg!(debug_assertions) && uri.starts_with("http://127.0.0.1:1420/"))
            });
            if !local || media.is_for_video_device() || !media.is_for_audio_device() {
                request.deny();
                return true;
            }
            let parent = view
                .toplevel()
                .and_then(|v| v.downcast::<gtk::Window>().ok());
            let fr = std::env::var("LANG").is_ok_and(|s| s.starts_with("fr"));
            let prompt = gtk::MessageDialog::new(
                parent.as_ref(),
                gtk::DialogFlags::MODAL | gtk::DialogFlags::DESTROY_WITH_PARENT,
                gtk::MessageType::Question,
                gtk::ButtonsType::YesNo,
                if fr {
                    "Autoriser Ghost à utiliser le micro pour cette session ?"
                } else {
                    "Allow Ghost to use the microphone for this session?"
                },
            );
            prompt.set_title("OpenDive Ghost");
            prompt.set_default_response(gtk::ResponseType::No);
            let request = request.clone();
            let resolved = std::cell::Cell::new(false);
            prompt.connect_response(move |dialog, response| {
                if resolved.replace(true) {
                    return;
                }
                if response == gtk::ResponseType::Yes {
                    request.allow();
                } else {
                    request.deny();
                }
                dialog.close();
            });
            prompt.show_all();
            true
        });
    })?;
    Ok(())
}
