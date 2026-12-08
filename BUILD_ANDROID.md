# Building Gleeful World for Android (APK / AAB)

**Gleeful World**  
*Your World, Your Life, Your Adventure. Live it Gleeful.*  
Created by Jacky Gleeful | Presented by Gleeful Studios

This repository includes two ways to run **Gleeful World** as a standalone Android app:

1. **Instant Standalone Install (PWA)**: Open the deployed web app in Chrome on Android and tap **Install Gleeful World App** (in the Title Menu, Pause Menu, or Settings) to install it full-screen with offline support and the Gleeful World icon.
2. **Native Android Studio Project (`/android/` & `gleeful-world-android.zip`)**: A complete Gradle Android project pre-bundled with the compiled web application in `android/app/src/main/assets/`.

---

## Option A — Build an APK in Android Studio (Recommended)

1. Extract `gleeful-world-android.zip` (or open the `android/` folder directly) in **Android Studio (Ladybug / 2024.2+)** with **JDK 17** and **Android SDK Platform 35**.
2. Wait for Gradle sync to finish.
3. Click **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
4. The debug APK will be generated at:
   `android/app/build/outputs/apk/debug/app-debug.apk`
5. To build a signed release APK or Google Play AAB, use **Build -> Generate Signed App Bundle / APK...**.

---

## Option B — Build from the Command Line

If you have Android SDK 35, Gradle 8.9+, and JDK 17 installed locally:

```bash
# 1. (Optional) Rebuild web assets after editing src/
npm install
npm run build
rm -rf android/app/src/main/assets/*
cp -r dist/* android/app/src/main/assets/

# 2. Build the Android APK
cd android
gradle assembleDebug
# Or for a release build:
# gradle assembleRelease
```

---

## Included Native Android Features

- **Offline Local HTTPS Asset Server (`WebViewAssetLoader`)**: Loads the entire 3D Three.js world, driving music engine, environmental ambience, and assets offline with full WebGL2, ES Modules, and `localStorage` save persistence.
- **Immersive Fullscreen & Keep-Screen-On**: Hides system bars during gameplay and preserves orientation changes without restarting the 3D world.
- **Native Back-Button Bridge**: Pressing Android Back closes active menus/modals or opens the Gleeful World Pause Menu; double-pressing Back exits cleanly.
- **Native App Icon & Splash Screen**: Full `mipmap-mdpi` through `mipmap-xxxhdpi` square and round icons plus Android 12+ splash logo (`drawable/splash_logo.png`).
- **External Creator Link Support**: Opening `https://sites.google.com/view/jackygleeful` launches cleanly in the device's default browser.
