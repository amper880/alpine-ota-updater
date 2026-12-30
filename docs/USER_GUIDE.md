# User guide

Alpine OTA Updater updates the firmware of MeshCore **repeaters** and **room servers** without
a cable.

## What you need

- A computer with Bluetooth — Windows 10/11, macOS 10.15 or newer, or a 64-bit Linux
  desktop with BlueZ — or an Android phone/tablet (Android 8 or newer).
- Admin access to the node from your companion app (to send `start ota`).

## Installing

- **Windows:** run `Alpine OTA Updater_<version>_x64-setup.exe`. If SmartScreen shows
  *Windows protected your PC*, choose **More info → Run anyway** (the installer is not
  code-signed yet).
- **macOS:** open `Alpine OTA Updater_<version>_universal.dmg` and drag the app into
  *Applications*. The app is not notarised by Apple, so the first start is blocked: open
  **System Settings → Privacy & Security**, scroll down and choose **Open Anyway** (older
  macOS: right-click the app → **Open**). On first scan, allow Bluetooth access; for ESP32
  updates, also allow *local network* access when asked.
- **Linux:** make `Alpine OTA Updater_<version>_amd64.AppImage` executable (file manager:
  *Properties → Allow executing*, or `chmod +x`) and run it. Bluetooth
  needs the BlueZ service running (`systemctl status bluetooth`); no root rights are needed.
- **Android:** open `alpine-ota-updater-<version>.apk` on the phone and allow installing
  apps from that source when asked. On first scan, allow the Bluetooth (*Nearby devices*)
  permission.

## Updating a node

1. **Device type** — search for and select the node's hardware. The badge shows whether it is
   updated over **Bluetooth** (nRF52) or **WiFi** (ESP32).
2. **Firmware source** — choose the role (*Repeater* / *Room server* / *Companion*) and the firmware family
   (official MeshCore, PowerSaving, ZephCore, Wio Tracker L1 Pro, Cairn …). Cairn publishes
   its nRF52 firmware only as `.uf2`; the app converts it for Bluetooth and refuses it if the
   node's bootloader runs a different SoftDevice than the file was built for.
3. **Firmware** — pick a version and press **Download**. The file is checked and stored on
   your device; next time it is available immediately, even offline. Already downloaded
   versions show *Downloaded* and a **Use this** button.
   To flash a file you built yourself or got elsewhere, choose **Custom firmware file** as the
   source in step 2, then **Choose file…** here: a DFU package (`.zip`) for Bluetooth, an OTA
   image (`.bin`, not `-merged`) for WiFi. It is kept in the library as *Custom file*. The app
   cannot check that such a file matches the hardware, so double-check it.
4. **Connect to the node** — follow the on-screen guide (details below).
5. **Update** — the firmware is sent to the node, which restarts with the new version.

### Bluetooth update (nRF52)

1. Send `start ota` from the companion app. The node appears as `<BOARD>_OTA`
   (e.g. `T114_OTA`). A node already in bootloader mode can be updated directly. With the
   OTAFIX bootloader it appears under a short board name, which is not always the same as
   the `_OTA` name — e.g. `SCAP_DFU` (SenseCAP Solar P1), `4631_DFU` (RAK 4631), `TNM1_DFU`
   (ThinkNode M1), `LGTE_DFU` (T-Echo); see the
   [OTAFIX list](https://github.com/oltaco/Adafruit_nRF52_Bootloader_OTAFIX#ble-advertising-names).
   Other bootloaders appear as `AdaDFU` or a vendor name such as `HT-n5262G-OTA`.
2. Press **Scan**. Nodes in update mode appear in the list with their signal strength;
   *Show all Bluetooth devices* lists everything nearby.
3. Select the node. The app knows the bootloader names of the boards in the OTAFIX list; for
   other boards (e.g. T-Echo Lite, Wio Tracker L1 variants, XIAO-based ikoka boards) the name
   cannot be checked. If its name does not match the selected device type, the update only
   starts after you tick *I understand, update anyway*.
4. Press **Start update**. The app restarts the node into its bootloader, reconnects and
   sends the firmware. Keep the device close and the app open.
5. When *Update complete* appears, the node restarts with the new firmware.

If an update is interrupted, the node stays in bootloader mode. Scan again, select it (now
shown as *Bootloader*) and start the update again. If the transfer itself fails, the app
retries once by itself with small packets; you can also set this up front under **Advanced**
(*Packets per confirmation* 8, *Compatibility mode*).

**Factory bootloader.** Many boards ship with the vendor's original bootloader (it appears
e.g. as `AdaDFU` or, on the Heltec T096, `HT-n5262G-OTA` when started with the button). Its
Bluetooth update is unreliable; the app recognises it and sends the firmware in small
packets with frequent confirmations, which is slower. If the update still fails, install the
[OTAFIX bootloader](https://github.com/oltaco/Adafruit_nRF52_Bootloader_OTAFIX) once over USB
(double-press reset, copy its `update-….uf2` to the drive that appears). With OTAFIX the node
appears as `<BOARD>_DFU` and updates are fast and reliable.

### Companion update (nRF52, Bluetooth)

The *Companion* role is the Bluetooth companion radio (`companion_radio_ble`). It can only be
updated over the air on nRF52 boards; ESP32 companion firmware and the USB companion have no
over-the-air update, use USB for those.

1. Disconnect the MeshCore app from the companion (close the app or turn off Bluetooth on the
   phone) — the companion accepts one connection at a time.
2. Pair the companion with this device once. The companion only shows its update service to
   paired devices. **Windows:** *Settings → Bluetooth & devices → Add device*. **Android:** the
   PIN is asked at the first update. The PIN is on the node's display; without a display it is
   `123456` unless you changed it.
3. Press **Scan** and select `MeshCore-<name>`. Its name does not tell the board, so tick
   *I understand, update anyway* after checking that you selected the right device type.
4. Press **Start update**. The app switches the companion into its bootloader
   (`<BOARD>_DFU` or `AdaDFU`) and sends the firmware, as for repeaters.

If the app reports that the companion has no Bluetooth update service, that firmware version
lacks it (older MeshCore companions and other firmware families); update it over USB once.

### WiFi update (ESP32)

1. Download the firmware first — the node's WiFi has no internet.
2. Send `start ota` from the companion app. The node opens an open WiFi network:
   **MeshCore-OTA** (MeshCore, PowerSaving) or **ZephCore-OTA** (ZephCore).
3. Connect this device to that network. If it warns that the network has no internet,
   choose to stay connected. On a phone, turn off mobile data for the duration of the update.
4. Return to the app and press **Scan**. The node shows up as `<name> (<board>)`; the board is
   compared with the selected device type.
5. Press **Start update**. The upload takes a few seconds to a minute; the node answers *OK*
   and restarts.
6. Reconnect to your normal WiFi.

### Switching between MeshCore and ZephCore

- **nRF52 (Bluetooth):** the update itself works across families, but on its first start
  ZephCore checks the stored settings and may **reformat the storage** when it does not
  recognise them — node name, admin password, radio settings and possibly the identity can be
  reset. Only switch on a node you can reach and reconfigure. The app shows this warning
  whenever a ZephCore firmware is sent over Bluetooth.
- **Keeping a MeshCore repeater's settings (nRF52):** when a ZephCore *repeater* firmware is
  selected, step 5 offers **Keep the MeshCore repeater settings (MCtoZC)**. Ticking it
  downloads [MCtoZC](https://github.com/recrof/MCtoZC) (about 75 KB, kept in the library).
  The update then runs twice in a row: first MCtoZC, which copies the node's identity, name,
  admin password, radio settings, access list and regions into ZephCore's storage and restarts
  the node into Bluetooth update mode, then ZephCore itself. The app picks the MCtoZC build
  that matches the bootloader's SoftDevice (6.1.1 or 7.3.0).
  - Use it only on a node that runs a **MeshCore repeater** right now. On anything else
    MCtoZC erases nothing and switches the node to USB (UF2) update mode; the app then reports
    that the node did not come back, and ZephCore has to be copied over USB.
  - If the second transfer fails, the node stays in update mode with the settings already
    copied: scan again and start the update with the option still ticked.
  - Hardware-tested with the SoftDevice 7.3.0 build; the 6.1.1 build is untested so far.
- **ESP32 (WiFi):** the two families use different OTA servers and image formats; the app
  refuses cross-family uploads. Switch once over USB.

## My devices (presets)

If you update the same nodes again and again, save them as presets in the **My devices** box
above the steps:

1. Choose the device type, the firmware source and the role as usual (steps 1–2).
2. Press **Save current**, give it a name (for example `Tarcsa2`) and press **Save**.

Next time, tap the preset. The app selects the three settings, looks up the newest stable
firmware of that source for the board, downloads it if it is not in the library yet, and starts
the Bluetooth scan. Put the node into update mode, pick it from the list and start the update.
For ESP32 nodes the app stops at the WiFi guide, because the phone has to join the node's WiFi
first.

Presets are stored in the app on this device only. **Edit** shows a delete button for each.
A preset whose device type or source the app no longer knows is shown greyed out.

## App updates

At start-up the app checks GitHub for a newer release. If there is one, a banner offers
**Download** (the installer for your system opens in the browser), **What's new** and
**Later** (hides the banner until an even newer version comes out). Install the new version
over the old one; settings and the firmware library are kept. Without internet the check is
skipped silently.

## Firmware library

The **Firmware library** button in the header lists all downloaded files with their size.
Delete files you no longer need there.

## Troubleshooting

| Problem | What to do |
|---|---|
| The release list does not load | Check the internet connection. If you were online before, the last list is shown offline. |
| Download fails | Try again; the file is verified and never stored if it is incomplete. |
| *No node answers* | Check that this device is connected to **MeshCore-OTA** / **ZephCore-OTA** and mobile data is off; send `start ota` again if the node restarted. |
| *This node runs MeshCore, but the selected file is a ZephCore image* (or the other way round) | Over WiFi a node can only be updated within the same firmware family. Pick a firmware from the matching source, or switch families once over USB. |
| The node is not in the list | Send `start ota` again (OTA mode ends when the node restarts); move closer; on Windows, remove the node from *Settings → Bluetooth & devices* if it was paired before. |
| The node cannot be connected | Copy the log from *Details*. On Windows also send the newest file from `%LOCALAPPDATA%\com.ampersworld.alpineota\logs` (paste the path into Explorer's address bar). |
| The update stops or fails repeatedly | Open *Advanced* and set *Packets per confirmation* to 4 or 1, then try again. Copy the log from *Details* when reporting a problem. |
