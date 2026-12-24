# Tauri and C++ integration acceptance criteria

## Boundary contract

One candidate snapshot carries run_id, generation, sequence, time_s, height_m and velocity_m_s. Generation identifies a continuous playback interval. On seek or reset increment it and reset sequence tracking. Accept a snapshot only for the current run and generation with a newer sequence. Time can decrease after a seek. Keep the final event even when intermediate frames coalesce.

Reject invalid ranges, NaN and infinity at the native entry point. Check integer precision where identifiers cross JavaScript. Do not retain borrowed memory after a call. Confirm thread affinity and cancellation before dropping a native handle. Document how the selected bridge maps C++ exceptions and Rust errors. Exercise failure paths without a process crash.

## Minimum tests

Round trip a known state, reject malformed input, seek while running, issue reset twice, close while running and inject delayed output. Verify the app needs only the capabilities used by its actual commands. Record native tests separately for Linux, macOS and Windows. A browser screenshot cannot verify FFI lifetime.
