# Architecture {#architecture}

**Svelte → Tauri / Rust → CXX → C++20**

## Native desktop {#native}

A Svelte control sends a typed Tauri command. Rust validates parameters, owns the monotonic clock and sequences requests for one active run. CXX carries SI values into the C++20 model. Rust returns a snapshot. Svelte rejects stale replies before updating the scene, readings and both cursors together.

Rust keeps one active session. Each opening gets a new run ID. Seeking or resetting starts a paused generation. A run ID, generation and sequence together prevent late responses from replacing current readings.

CXX passes values with explicit units. The C++ pendulum persists for one configuration. Its 20 s plot window advances without resetting elapsed time. On native failure the app offers a retry and stays on the native path.

In [comparison mode](./free-fall.md#compare) both drops share one clock. The longer drop owns the session. The shorter one uses interpolation between checked C++ samples up to 0.01 s apart. Each trace stops at its own contact. The four additional experiments use analytic solutions on desktop.

## Browser preview {#preview}

The labelled preview scales and interpolates a 40 m Earth drop table. The pendulum uses its own quarter-cycle samples and symmetry. Intermediate values are approximate. Python checks the reference data offline and is absent from both runtimes.

For the other four experiments, the browser rescales normalized reference curves and interpolates between samples. The [Academy](./academy.md) runs inside the app. Moving between sections can restore lesson inputs and time during the same session, with playback paused.

## Static documentation {#docs}

VitePress renders this documentation from Markdown. The equations, screenshots and local text search are independent of the desktop runtime. No preview tables are loaded.

English sources · [ADR-002](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/decisions/ADR-002-desktop-architecture.md) · [CXX](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/apps/desktop/src-tauri/src/bridge.rs) · [Preview](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/apps/desktop/src/data/README.md)
