# src/audio

Arabic recitation playback with **react-native-track-player** (background play, lock-screen controls, speed).

- Plays only KFGQPC recitations (Ali Al-Hudhaifi, Muhammad Ayyub, Abdullah Basfar), one file per surah.
- Downloads use **expo-file-system** into app-private storage, are resumable, and are checksum-verified before use.
- With no internet, show exactly: "Downloading this recitation needs an internet connection. Connect to Wi-Fi or mobile data and try again."
- Translations are never recited.
