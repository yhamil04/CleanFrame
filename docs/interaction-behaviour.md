# Interaction behaviour — 0.7.0

This describes CleanFrame on LG webOS. Remote keys are the arrows, OK and Back (keyCode 461; `appinfo.json` sets `disableBackHistoryAPI` so Back reaches the app), Channel Up/Down, the number keys 0–9 and the four colour keys. In the browser preview, Enter is OK, Escape or Backspace is Back and Page Up/Down are Channel Up/Down.

All apps, Settings, the Inputs list and the rename choices show a legend of the keys that act there.

## Home

- Home shows the clock, the Home apps and three controls: **Inputs**, **All apps** and **Settings**.
- Dock: Left/Right moves through the apps without wrapping. Up reaches the controls; Left/Right moves between them; Down or Back returns to the selected app.
- List: Up/Down moves through the apps without wrapping. Right reaches the controls; Left/Right moves between them; Left from the first control, Up or Back returns to the selected app.
- OK opens the selected app. Focus alone never launches anything. Back on a Home app stays on Home; use Settings → TV → LG Home to open LG's launcher.
- **Hold OK** on an app (about half a second) opens its menu: Open, Move and Remove from Home. Because of this, OK on a Home app, an input or an All apps tile acts when the key is released, and another key or a wheel step while OK is down cancels that OK. Everywhere else OK acts when pressed.
- Move lifts the app. Left/Right (Dock) or Up/Down (List) carries it, OK places it and saves the order, Back puts it back. Other keys wait until the move ends.
- Number keys 1–9 open the matching Home app. 0 starts Picture mode. Red opens All apps, Green switches to Live TV, Yellow opens Settings → Home apps and Blue opens Settings. These keys work only on Home. A held OK, Back, number or colour key acts once.
- With icons alone, the app or control in focus still shows its name.
- A short message at the top confirms each change ("Added Spotify to Home", "Home order saved") or says why nothing changed ("Home holds nine apps. Remove one first.").

Opening an app shows a full-screen "Opening …" screen until webOS brings the app forward. Back or a click dismisses it; it also clears by itself after about six seconds or when CleanFrame is hidden. Keys other than Back wait while it is up.

When webOS sends a relaunch event (the Home button, when CleanFrame is the Home app), CleanFrame closes whatever is open, cancels a move in progress and returns to Home with the selected app kept. If webOS only restores visibility, the current screen stays open. There is no auto-return timer.

Without root, the remote's Home button and Back inside another app go to LG's Home, not CleanFrame. See [LG webOS](webos.md) for Quick Access as the route back.

## Inputs

Inputs opens a list beside its control: Live TV first, then the HDMI and other inputs the TV reports. Live TV is offered before the TV answers, so it always works.

- Up/Down moves through the list; Channel Up/Down move five rows. OK switches to the input, with a "Switching to …" screen.
- Back closes the list. So does moving past the end nearest the control: Up from the first row in the Dock layout, Down from the last row in the List layout.
- Hold OK opens the input's menu: Switch to it, Add to Home or Remove from Home, and Rename. On a row with no menu (Live TV before the TV answers, or Try again) a long OK acts as OK.
- Rename offers the TV's own name and eleven presets (PlayStation, Xbox, Nintendo Switch, Apple TV, Set-top box, Blu-ray, Games console, PC, Soundbar, Chromecast, Fire TV) in three columns. OK uses the focused name; Back cancels. There is no on-screen keyboard. The chosen name is used on Home, in Inputs, All apps, Settings and in error messages. The input keeps its icon and its alphabetical place under the TV's own name.
- If the TV's list cannot be read, the list says so and offers Try again.

## All apps

All apps is a full screen with two sections, **Apps** and **Inputs**, each in alphabetical order, six to a row. The header counts both and shows how many of the nine Home places are used. Apps already on Home carry a tick.

- Arrows move through the grid without wrapping; Up and Down cross between the sections by the nearest column. Channel Up/Down move three rows. The grid scrolls to keep focus in view.
- OK opens the app or input. Back returns to Home.
- Hold OK opens the menu: Open (Switch to it for an input), Add to Home or Remove from Home, and Rename for an input. An app added back in the same session returns to its previous place; another app goes to the end.
- Known brands use bundled marks. Other apps use the TV's icon when the launch-point list provides one, with initials as a fallback.

Discovery: CleanFrame first asks for the TV's launch-point list (`listLaunchPoints`), leaving out CleanFrame itself and LG system screens. On webOS 5 a developer app is denied that list, so CleanFrame checks a fixed list of known app and input IDs in `app/device.js` with `getAppLoadStatus` and shows those that exist. An app installed later appears only if its ID is in that list. While the TV answers the screen says "Finding your apps"; any other failure shows the reason with Try again and keeps the saved Home apps; an empty answer says "No apps found".

## Settings

Settings has the categories on the left, the rows of the open category in the middle and a live preview of Home on the right. The preview is the real Home, scaled down, so a change is visible the moment it applies.

- Up/Down moves through the categories and shows each one's rows. Right or OK enters the rows; Left from the first choice of a row, or Back, returns to the categories. Back on the categories returns to Home.
- In a row of choices, Left/Right changes the value. It applies and saves at once; there is no Save button. Up/Down moves between rows, returning to the value in use.
- OK flips a switch (Show the date, Screen shift) and runs an action (Start Picture mode, LG Home, TV settings).
- A chip under the preview reports the result: Saved, Loading…, Preview, or the reason a change did not apply. After a failure, OK on the same row tries again.

| Category | Rows |
| --- | --- |
| Wallpaper | Background: Photo, Light or Dark. With Photo: the fifteen photos, and Change photo (Never, Each time Home opens, Every 5 minutes, Every 15 minutes, Every hour) |
| Layout | Home layout: Dock or List. Apps show and Controls show: Icon + name, Icon or Name, set separately |
| Style | Typeface: Manrope, Geist and Newsreader; Neue Montreal, Mori and Pangram Sans only in a private preview with local font files. Focus highlight: Glass plate or Type only. Glass: Soft, Frost or Clear |
| Clock | Time format: 24-hour or 12-hour. Show the date. Screen shift |
| Picture mode | Start Picture mode. Start by itself after: Never, 5, 15 or 30 minutes |
| Home apps | The apps on Home and their order |
| TV | LG Home (LG's Home screen) and TV settings (picture, sound and network) |

Photo rows are hidden on a Light or Dark background, with a note saying so. Glass needs the Photo background; on a plain background it is dimmed, skipped by the arrows and keeps its saved value.

The photos are a grid of three columns. Focus previews a photo in the Home preview without saving it; OK uses it. OK pressed before the preview has loaded still applies that photo once it arrives. Leaving the grid (Left from the first column, Up, Down or Back) restores the photo in use. A photo and its glass images load as one bundle; if a load fails the photo in use stays and OK tries again.

A typeface or photo applies only after its files are ready and the change is saved. A failed load or save keeps the previous look and says so. The chosen typeface sets the Home clock and app names; menus, Settings and All apps stay in Manrope. If the baseline font is slow or missing, Home stays usable with a local fallback.

## Home apps

Settings → Home apps (Yellow on Home) lists the Home apps in order, then every other app and input the TV reports, with recently removed ones first. Home holds one to nine apps.

- Reorder: OK on a Home app lifts it. Up/Down carries it, OK places it and saves, Back puts it back.
- Remove: Right from a Home app reaches Remove; OK removes it. The app stays installed and moves to the top of the other apps.
- Add: OK on another app adds it and moves focus to the next one, so several can be added in a row. An app removed in the same session returns to its previous place; another app goes to the end.
- Channel Up/Down move five rows.

Removing the last Home app or adding a tenth is refused with a message. A failed save changes nothing and says so. Saved app IDs and names survive a restart or a failed read of the TV's apps, which shows Try again under the Home apps.

## Picture mode

LG TVs have no Art Mode, so Picture mode clears Home away and shows the photo full screen with its name and a small clock that follows the Clock settings. The photo is used even when Background is Light or Dark.

- Start it with 0 on Home, with Settings → Picture mode → Start Picture mode, or by itself after 5, 15 or 30 minutes idle on Home (Off by default). The idle count runs only while Home is the open screen and CleanFrame is visible; any key, click, wheel or pointer movement starts it again.
- Left/Right changes the photo and saves it as the wallpaper, wrapping at the ends.
- Any other key, a click, the wheel or pointer movement returns to Home with its previous focus. That key does not act on Home, and its repeats are ignored until it is released. Pointer movement in the first half second is ignored, so the click that started Picture mode does not end it. Started from Settings, Picture mode closes Settings first, so leaving it always lands on Home.
- Picture mode ends when CleanFrame is hidden, for example by the remote's Home button.
- The photo changes on the Change photo schedule (Never and Each time Home opens keep one photo), on any background.

## Pointer

The Magic Remote pointer moves focus without OK: apps and controls on Home, inputs, menu items, All apps tiles, Settings categories, choices, photos and Home apps rows. Pointing at a photo previews it like remote focus and never saves it. Focus follows movement, not position, so a list that scrolls under a resting pointer keeps the remote's focus.

A click acts as OK. A long press or the secondary button opens the menu that Hold OK opens. A click outside a menu, the Inputs list or a message closes it. The wheel moves one item at a time, Left/Right on the Dock and Up/Down elsewhere; a fast flick moves one step.

## Launching apps and LG screens

Home defaults to Netflix, YouTube, Prime Video and Disney+. Launching calls `luna://com.webos.applicationManager/launch` with the app's webOS ID through `PalmServiceBridge`. Live TV opens `com.webos.app.livetv`, LG Home opens `com.webos.app.home` and TV settings opens `com.palm.app.settings`.

Every call has an 8-second limit. A missing app, refused launch or timeout shows a message with the TV's reason, Try again and Close, and leaves CleanFrame usable. When the TV's app list has loaded and no longer contains a Home app that failed to open, the message also offers Remove from Home. No web player, placeholder success page or account credential is embedded. The browser preview reports that launching needs the TV.

## Preferences and wallpaper

CleanFrame stores the look, Home order, recently removed apps, the last launched Home app, wallpaper, photo schedule, clock format and date, Picture mode idle time, screen shift and input names in the app's localStorage. The last Home app is saved only after the TV accepts the launch. Preferences saved before an option existed load unchanged and take the defaults: 12-hour, no date, idle Off, screen shift Off and no input names. Saved input names must be one of the preset names for a valid app ID; anything else is dropped on load. The `cleanframe.home.v1` key is retained, with a fallback read from `cleanframe.shore.v1`. Legacy List maps to Dark + List + Type; Glass Dock and Glass Grid map to Photo + Dock + Glass. App order, wallpaper, schedule and the last Home app are preserved.

Each time Home opens advances the photo once when CleanFrame loads, and once each time it is shown again after another app or LG Home was in front. Window focus alone does not advance it. A timed schedule counts visible Photo Home time in either layout, and Picture mode time on any background. Settings, All apps, a plain-background Home and time while CleanFrame is hidden pause it. Changing the photo or the schedule starts a new interval.

Runtime photos, materials and fonts are local assets; they need no network download.

## Clock and rendering

Home shows the TV's local time without seconds: 12-hour by default (without AM/PM) or 24-hour (zero-padded hours, for example 09:05). Show the date adds a line under the clock, for example "Tuesday 21 October", built by CleanFrame rather than the browser's locale formatting. Clock and date update at the minute boundary and on return to CleanFrame.

Screen shift (Settings → Clock, Off by default) is OLED care. When on, the whole Home layer moves together by one translate on its wrapper, cycling through six fixed offsets of at most 3.2 px, one per 30 minutes of the TV's clock. The registered glass fields counter-move by the same offset, so the glass stays aligned with the photo. Turning it off restores the exact original position.

The glass on Home is generated before packaging and stays aligned with the full-screen photo. Menus, messages, the Inputs list and the launch screen are flat dark surfaces. Navigation does not sample image pixels or apply live backdrop blur. Focus feedback uses transforms and opacity; reduced motion removes transitions and animations.
