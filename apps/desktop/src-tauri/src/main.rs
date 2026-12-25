#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod bridge;
mod session;

use session::{Action, Frame, Opening, Parameters, Session, Version};
use std::{sync::Mutex, time::Instant};

type Playback = Mutex<Option<Session>>;

#[tauri::command]
fn open_drop(state: tauri::State<'_, Playback>) -> Result<Opening, String> {
    let mut slot = state.lock().map_err(|_| "Playback unavailable")?;
    Session::open(&mut slot)
}

#[tauri::command]
fn control_drop(
    state: tauri::State<'_, Playback>,
    version: Version,
    action: Action,
) -> Result<Frame, String> {
    let mut slot = state.lock().map_err(|_| "Playback unavailable")?;
    let session = slot.as_mut().ok_or("Open the experiment first")?;
    session.apply(version, action, Instant::now())
}

#[tauri::command]
fn configure_drop(
    state: tauri::State<'_, Playback>,
    version: Version,
    parameters: Parameters,
) -> Result<Option<Opening>, String> {
    let mut slot = state.lock().map_err(|_| "Playback unavailable")?;
    let session = slot.as_mut().ok_or("Open the experiment first")?;
    session.configure(version, parameters)
}

fn main() {
    tauri::Builder::default()
        .manage(Playback::default())
        .invoke_handler(tauri::generate_handler![
            open_drop,
            control_drop,
            configure_drop
        ])
        .run(tauri::generate_context!())
        .expect("failed to run OpenFizika");
}
