//! Linux startup policy. A choice made in the webview affects the next process only.
use serde::{Deserialize, Serialize};
use std::{
    env, fs,
    io::{self, Write},
    os::unix::fs::{DirBuilderExt, OpenOptionsExt},
    path::{Path, PathBuf},
    sync::Mutex,
};

const RENDERER: &str = "WEBKIT_DISABLE_DMABUF_RENDERER";
const COMPOSITING: &str = "WEBKIT_DISABLE_COMPOSITING_MODE";
const PREFERENCE: &str = r#"{"version":1,"compatibility":true}"#;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Preference {
    version: u8,
    compatibility: bool,
}

fn config_path(xdg: Option<PathBuf>, home: Option<PathBuf>) -> Option<PathBuf> {
    let root = xdg
        .filter(|p| p.is_absolute())
        .or_else(|| home.filter(|p| p.is_absolute()).map(|p| p.join(".config")))?;
    Some(root.join("io.github.mucahit-kaya.openfizika/graphics.json"))
}

fn opted_in(path: &Path) -> bool {
    if !path
        .symlink_metadata()
        .is_ok_and(|m| m.is_file() && m.len() <= 1024)
    {
        return false;
    }
    let Ok(data) = fs::read_to_string(path) else {
        return false;
    };
    data.trim_start().starts_with('{')
        && matches!(
            serde_json::from_str(&data),
            Ok(Preference {
                version: 1,
                compatibility: true
            })
        )
}

fn save(path: &Path) -> io::Result<()> {
    let dir = path.parent().ok_or(io::ErrorKind::InvalidInput)?;
    fs::DirBuilder::new()
        .recursive(true)
        .mode(0o700)
        .create(dir)?;
    let temp = dir.join(format!(".graphics-{}.tmp", std::process::id()));
    let mut file = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .mode(0o600)
        .open(&temp)?;
    let result = file
        .write_all(PREFERENCE.as_bytes())
        .and_then(|_| file.sync_all())
        .and_then(|_| fs::rename(&temp, path));
    if result.is_err() {
        let _ = fs::remove_file(temp);
    }
    result
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Choice {
    Remember,
    Restore,
}

pub struct Startup {
    path: Option<PathBuf>,
    offer: Option<Choice>,
    shown: bool,
}

impl Startup {
    fn decide(path: Option<PathBuf>, explicit: bool, inherited: bool) -> (bool, Self) {
        let saved = !inherited && path.as_deref().is_some_and(opted_in);
        let offer = (explicit && !inherited).then_some(if saved {
            Choice::Restore
        } else {
            Choice::Remember
        });
        (
            saved || offer.is_some(),
            Self {
                path,
                offer,
                shown: false,
            },
        )
    }

    fn prompt(&mut self) -> Option<Choice> {
        if self.shown {
            return None;
        }
        self.shown = true;
        self.offer
    }

    fn answer(&mut self, choice: Option<Choice>) -> Result<(), ()> {
        if !self.shown || self.offer.is_none() || (choice.is_some() && choice != self.offer) {
            return Err(());
        }
        if let Some(action) = choice {
            let path = self.path.as_deref().ok_or(())?;
            match action {
                Choice::Remember => save(path),
                Choice::Restore => fs::remove_file(path),
            }
            .map_err(|_| ())?;
        }
        self.offer = None;
        Ok(())
    }
}

pub fn startup() -> Mutex<Startup> {
    let path = config_path(
        env::var_os("XDG_CONFIG_HOME").map(PathBuf::from),
        env::var_os("HOME").map(PathBuf::from),
    );
    let explicit = env::args_os()
        .skip(1)
        .take_while(|a| a != "--")
        .any(|a| a == "--compatibility");
    let inherited = env::var_os(RENDERER).is_some() || env::var_os(COMPOSITING).is_some();
    let (enable, state) = Startup::decide(path, explicit, inherited);
    if enable {
        // SAFETY: This is the first operation in main, before Tauri, GTK,
        // WebKit or any application threads can read the process environment.
        unsafe { env::set_var(RENDERER, "1") };
    }
    Mutex::new(state)
}

#[tauri::command]
pub fn graphics_prompt(state: tauri::State<'_, Mutex<Startup>>) -> Option<Choice> {
    state.lock().ok()?.prompt()
}

#[tauri::command]
pub fn answer_graphics(
    state: tauri::State<'_, Mutex<Startup>>,
    choice: Option<Choice>,
) -> Result<(), ()> {
    state.lock().map_err(|_| ())?.answer(choice)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::os::unix::fs::PermissionsExt;

    fn profile(test: impl FnOnce(&Path)) {
        let dir = env::temp_dir().join(format!(
            "openfizika-{}-{:?}",
            std::process::id(),
            std::thread::current().id()
        ));
        fs::DirBuilder::new().mode(0o700).create(&dir).unwrap();
        let path = config_path(Some(dir.clone()), None).unwrap();
        test(&path);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn config_requires_an_absolute_root() {
        let home = PathBuf::from("/home/example");
        for xdg in [None, Some(PathBuf::new()), Some("relative".into())] {
            assert_eq!(
                config_path(xdg, Some(home.clone())).unwrap(),
                home.join(".config/io.github.mucahit-kaya.openfizika/graphics.json")
            );
        }
        assert!(config_path(None, Some("relative".into())).is_none());
    }

    #[test]
    fn ordinary_and_one_time_starts_never_write() {
        profile(|path| {
            for explicit in [false, true] {
                let (enable, mut state) = Startup::decide(Some(path.into()), explicit, false);
                assert_eq!(enable, explicit);
                assert!(state.answer(Some(Choice::Remember)).is_err());
                assert_eq!(state.prompt(), explicit.then_some(Choice::Remember));
                assert!(state.prompt().is_none());
                assert!(state.answer(Some(Choice::Restore)).is_err());
                assert_eq!(state.answer(None).is_ok(), explicit);
                assert!(state.answer(Some(Choice::Remember)).is_err());
                assert!(!path.exists());
            }
        });
    }

    #[test]
    fn remember_restart_keep_and_restore_only_the_graphics_file() {
        profile(|path| {
            let launch = |explicit| Startup::decide(Some(path.into()), explicit, false);
            let (_, mut first) = launch(true);
            assert_eq!(first.prompt(), Some(Choice::Remember));
            first.answer(Some(Choice::Remember)).unwrap();
            assert_eq!(
                fs::metadata(path).unwrap().permissions().mode() & 0o777,
                0o600
            );
            let other = path.with_file_name("other");
            fs::write(&other, "keep").unwrap();
            let (enabled, mut normal) = launch(false);
            assert!(enabled && normal.prompt().is_none());
            assert!(normal.answer(Some(Choice::Restore)).is_err());
            for choice in [None, Some(Choice::Restore)] {
                let (enabled, mut next) = launch(true);
                assert!(enabled);
                assert_eq!(next.prompt(), Some(Choice::Restore));
                assert!(next.answer(Some(Choice::Remember)).is_err());
                next.answer(choice).unwrap();
                assert_eq!(launch(false).0, choice.is_none());
            }
            assert!(!path.exists());
            assert_eq!(fs::read_to_string(other).unwrap(), "keep");
        });
    }

    #[test]
    fn inherited_overrides_block_both_changes_and_offers() {
        profile(|path| {
            for saved in [false, true] {
                if saved {
                    save(path).unwrap();
                }
                for explicit in [false, true] {
                    let (enable, mut state) = Startup::decide(Some(path.into()), explicit, true);
                    assert!(!enable && state.prompt().is_none());
                    assert!(state.answer(Some(Choice::Remember)).is_err());
                    assert_eq!(opted_in(path), saved);
                }
            }
        });
    }

    #[test]
    fn corrupt_or_unsupported_data_does_not_opt_in() {
        profile(|path| {
            fs::create_dir(path.parent().unwrap()).unwrap();
            for data in [
                "{",
                "[1,true]",
                r#"{"version":2,"compatibility":true}"#,
                r#"{"version":1,"compatibility":false}"#,
                r#"{"version":1,"compatibility":1}"#,
                r#"{"version":1,"compatibility":true,"other":0}"#,
                r#"{"version":1,"version":1,"compatibility":true}"#,
            ] {
                fs::write(path, data).unwrap();
                assert!(!Startup::decide(Some(path.into()), false, false).0);
                assert_eq!(fs::read_to_string(path).unwrap(), data);
            }
        });
    }

    #[test]
    fn unavailable_storage_allows_one_time_use_and_reports_write_failure() {
        profile(|path| {
            fs::write(path.parent().unwrap(), "blocked").unwrap();
            for target in [None, Some(path.into())] {
                let (enable, mut state) = Startup::decide(target, true, false);
                assert!(enable);
                assert_eq!(state.prompt(), Some(Choice::Remember));
                assert!(state.answer(Some(Choice::Remember)).is_err());
                state.answer(None).unwrap();
            }
        });
    }
}
