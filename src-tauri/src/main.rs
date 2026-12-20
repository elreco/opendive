#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod chat;
mod desktop;
#[cfg(target_os = "linux")]
mod linux;
mod live;

use tauri::{LogicalSize, PhysicalPosition, PhysicalSize, WebviewWindow};

type Point = PhysicalPosition<i32>;
type Size = PhysicalSize<u32>;

// Keep the bottom center of the companion on the same display, including
// screens left of the primary display and mixed-DPI setups.
fn anchor(pos: Point, from: Size, to: Size, origin: Point, area: Size) -> Point {
    let x = pos.x + (from.width as i32 - to.width as i32) / 2;
    let y = pos.y + from.height as i32 - to.height as i32;
    Point::new(
        x.clamp(
            origin.x,
            origin.x + area.width.saturating_sub(to.width) as i32,
        ),
        y.clamp(
            origin.y,
            origin.y + area.height.saturating_sub(to.height) as i32,
        ),
    )
}

#[tauri::command]
fn set_compact(window: WebviewWindow, compact: bool) -> Result<(), &'static str> {
    let size = if compact {
        LogicalSize::new(148., 158.)
    } else {
        LogicalSize::new(404., 616.)
    };
    let placement = (|| {
        // Wayland compositors choose the position of top-level windows.
        if cfg!(target_os = "linux") && std::env::var_os("WAYLAND_DISPLAY").is_some() {
            return None;
        }
        let monitor = window.current_monitor().ok()??;
        let area = monitor.work_area();
        Some(anchor(
            window.outer_position().ok()?,
            window.outer_size().ok()?,
            size.to_physical(window.scale_factor().ok()?),
            area.position,
            area.size,
        ))
    })();
    #[cfg(target_os = "linux")]
    {
        // For a non-resizable GTK window, resize() alone is clamped to
        // its natural requisition. Update it in logical pixels as well.
        use gtk::prelude::{GtkWindowExt, WidgetExt};
        let native = window.gtk_window().map_err(|_| "window")?;
        let (width, height) = (size.width as i32, size.height as i32);
        native.set_size_request(width, height);
        native.set_default_size(width, height);
    }
    window.set_size(size).map_err(|_| "window")?;
    if let Some(position) = placement {
        // Some window managers only allow user-initiated movement.
        let _ = window.set_position(position);
    }
    Ok(())
}

fn main() {
    let builder = tauri::Builder::default();
    #[cfg(target_os = "linux")]
    let builder = builder.setup(linux::setup);
    builder
        .manage(chat::Conversation::default())
        .manage(live::Credentials::default())
        .invoke_handler(tauri::generate_handler![
            set_compact,
            desktop::open_destination,
            chat::ask,
            chat::connect,
            chat::installed,
            chat::cancel,
            live::available,
            live::configure,
            live::answer_offer
        ])
        .run(tauri::generate_context!())
        .expect("Unable to start OpenDive Ghost");
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn compact_round_trip_keeps_anchor() {
        let start = Point::new(-920, 60);
        let origin = Point::new(-1920, 0);
        let area = Size::new(1920, 1080);
        let large = Size::new(606, 924);
        let small = Size::new(222, 237);
        let compact = anchor(start, large, small, origin, area);
        assert_eq!(anchor(compact, small, large, origin, area), start);
    }

    #[test]
    fn opening_in_a_corner_respects_work_area() {
        let size = Size::new(404, 616);
        assert_eq!(
            anchor(
                Point::new(1870, 20),
                Size::new(148, 158),
                size,
                Point::new(0, 40),
                Size::new(1920, 1000)
            ),
            Point::new(1516, 40)
        );
        let tiny = Size::new(100, 100);
        assert_eq!(
            anchor(Point::new(0, 0), tiny, size, Point::new(0, 0), tiny),
            Point::new(0, 0)
        );
    }
}
