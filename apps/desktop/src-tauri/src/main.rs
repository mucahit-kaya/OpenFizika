#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod bridge;
#[cfg(target_os = "linux")]
mod graphics;
mod session;

use session::{motion, pendulum, Action, Frame, Lab, Opening, Parameters, Version};
use std::{sync::Mutex, time::Instant};

type Playback = Mutex<Lab>;

fn lock(state: &Playback) -> Result<std::sync::MutexGuard<'_, Lab>, String> {
    state.lock().map_err(|_| "Playback unavailable".into())
}

#[tauri::command]
fn close_experiment(state: tauri::State<'_, Playback>, run_id: u64) -> Result<(), String> {
    lock(&state)?.close(run_id);
    Ok(())
}

#[tauri::command]
fn open_pendulum(state: tauri::State<'_, Playback>) -> Result<pendulum::Opening, String> {
    lock(&state)?.open_pendulum()
}

#[tauri::command]
fn control_pendulum(
    state: tauri::State<'_, Playback>,
    version: Version,
    action: Action,
) -> Result<pendulum::Frame, String> {
    lock(&state)?
        .pendulum()?
        .apply(version, action, Instant::now())
}

#[tauri::command]
fn configure_pendulum(
    state: tauri::State<'_, Playback>,
    version: Version,
    parameters: pendulum::Parameters,
) -> Result<pendulum::Opening, String> {
    lock(&state)?.pendulum()?.configure(version, parameters)
}

#[tauri::command]
fn pendulum_window(
    state: tauri::State<'_, Playback>,
    version: Version,
    start: f64,
) -> Result<pendulum::Window, String> {
    lock(&state)?.pendulum()?.window(version, start)
}

#[tauri::command]
fn open_motion(
    state: tauri::State<'_, Playback>,
    spec: motion::Spec,
) -> Result<motion::Opening, String> {
    lock(&state)?.open_motion(spec)
}

#[tauri::command]
fn control_motion(
    state: tauri::State<'_, Playback>,
    version: Version,
    action: Action,
) -> Result<motion::Frame, String> {
    lock(&state)?
        .motion()?
        .apply(version, action, Instant::now())
}

#[tauri::command]
fn open_drop(state: tauri::State<'_, Playback>) -> Result<Opening, String> {
    lock(&state)?.open_drop()
}

#[tauri::command]
fn control_drop(
    state: tauri::State<'_, Playback>,
    version: Version,
    action: Action,
) -> Result<Frame, String> {
    lock(&state)?
        .drop_session()?
        .apply(version, action, Instant::now())
}

#[tauri::command]
fn configure_drop(
    state: tauri::State<'_, Playback>,
    version: Version,
    parameters: Parameters,
) -> Result<Option<Opening>, String> {
    lock(&state)?.drop_session()?.configure(version, parameters)
}

fn main() {
    #[cfg(target_os = "linux")]
    let graphics = graphics::startup();
    let builder = tauri::Builder::default();
    #[cfg(target_os = "linux")]
    let builder = builder.manage(graphics);
    builder
        .manage(Playback::default())
        .invoke_handler(tauri::generate_handler![
            #[cfg(target_os = "linux")]
            graphics::graphics_prompt,
            #[cfg(target_os = "linux")]
            graphics::answer_graphics,
            open_motion,
            control_motion,
            open_drop,
            control_drop,
            configure_drop,
            open_pendulum,
            control_pendulum,
            configure_pendulum,
            pendulum_window,
            close_experiment
        ])
        .run(tauri::generate_context!())
        .expect("failed to run OpenFizika");
}
