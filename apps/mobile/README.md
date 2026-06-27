# 📱 Indoor Navigation Mobile App

The universal mobile navigation client for visitors and staff. Built with Expo, React Native, and high-performance **React Native Skia** 2D canvas graphics.

---

## 🌟 Key Capabilities

- **Interactive Navigation**: Navigate through buildings with step-by-step directions across multiple floors.
- **QR Code Localization**: Scan QR codes to instantly set your starting location and switch between buildings.
- **Offline-First Capabilities**: Local database caching so maps and routing work without network connectivity.

---

## 🚀 Running in Development

Start the Expo development server:

```bash
npm run start
```

Scan the terminal QR code using the **Expo Go** app on your physical phone (highly recommended for ease of use), or press `a` to open in the Android Emulator, or `i` for the iOS Simulator.

---

## 🌐 Network & IP Configuration (`.env`)

Because mobile devices run inside isolated network sandboxes (emulators or physical hardware), configuring the correct backend API address is critical.

Create a `.env` file in `apps/mobile/` (or pass via terminal env):

```env
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.45:3001
```

### IP Resolution Rules

1. **Physical Phones (Wi-Fi QR Testing via Expo Go)**:
   Your phone cannot reach `localhost`. You MUST supply your computer's local Wi-Fi IP address:

   ```env
   EXPO_PUBLIC_API_BASE_URL=http://192.168.1.45:3001
   ```

   _(Ensure your PC firewall permits incoming TCP connections on port 3001)_

2. **iOS Simulator / Web Browser**:
   `http://localhost:3001` works perfectly.

3. **Android Studio Emulator**:
   Localhost refers to the Android VM itself. Use the special Android loopback IP:
   ```env
   EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:3001
   ```

---

## 📦 EAS Build

Please refer to the official [Expo EAS Documentation](https://docs.expo.dev/eas/) for detailed guides and setup.
