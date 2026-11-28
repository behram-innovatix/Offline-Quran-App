# src/prayer

Prayer times and Qibla, calculated on the device with the **adhan** library (MIT).

- Location comes from **expo-location** (asked for only when the user opens prayer times or Qibla), or from a manual city chosen from the bundled GeoNames list when GPS is denied.
- Adhan notifications at exact times use **@notifee/react-native**.
- Pure calculation functions live here and have unit tests (prayer times, Qibla bearing).
