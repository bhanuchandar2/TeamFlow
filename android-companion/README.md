# TeamFlow Share (Android Companion)

Native Kotlin Android companion app that receives Instagram Reel and Profile shares via Android's `ACTION_SEND` Share Menu and saves them directly into your TeamFlow MERN CRM.

## Backend Configuration
The API base URL is configured in `gradle.properties`:
```properties
TEAMFLOW_API_URL=https://teamflow-backend-t1bc.onrender.com/api/
```
You can override it per-build with `-PTEAMFLOW_API_URL=https://your-backend.onrender.com/api/`.

## Opening & Building in Android Studio
1. Install **Android Studio** (with Android SDK Platform 35 and Build-Tools).
2. Open Android Studio → **Open** → select `c:\Users\Bhanuchandar\OneDrive\Desktop\Solutions\android-companion`.
3. Let Gradle sync and download dependencies.
4. Connect an Android phone (USB Debugging enabled) or start an emulator.
5. Click **Run ▶** (or **Build → Build Bundle(s) / APK(s) → Build APK(s)**).
6. To build from the terminal (once Android SDK is configured):
   ```powershell
   .\gradlew.bat testDebugUnitTest
   .\gradlew.bat assembleDebug
   ```
   The debug APK is generated at `app/build/outputs/apk/debug/app-debug.apk`.
