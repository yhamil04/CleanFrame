# Reference TV and verification status

These results describe the original Developer Mode tests on the maintainer's LG TV. Other models, webOS versions and regions need their own checks. Repository-only work must not contact the TV.

## Reference TV

| Item | Reference setup |
| --- | --- |
| TV | LG 49NANO863NA (NANO86, 2020), UK |
| OS | webOS TV 5.6.2, firmware 04.64.00 |
| Web engine | Chrome/68.0.3440.106 |
| Access | Developer Mode app; not rooted |

The TV's network address, device identifiers and the installed app ID are private local configuration (`.local/`).

## Confirmed by the owner

- The Dock Home renders; remote arrows, OK and Back work.
- Apps open from CleanFrame; LG Home and TV settings open from CleanFrame.
- All apps lists Stremio, HBO Max, Pathé and Viaplay, and they open.
- Picture mode starts from Settings, the 0 key and the idle timer; any key, click or pointer movement returns Home; the photos crossfade and rotate. The TV's screen saver and power saving did not interrupt it.
- The 12/24-hour clock, the date line, input names, screen shift (no visible jump of the glass) and the two-column Settings overview.
- Channel Up/Down, the number and colour keys, and Magic Remote pointing and wheel scrolling.
- With Home Auto Launch off and Quick Start+ on, CleanFrame left open is back on screen after turning the TV off and on with the remote. A full power cut (unplugging) has not been checked.

The default Home app IDs, Netflix (`netflix`), YouTube (`youtube.leanback.v4`), Prime Video (`amazon`) and Disney+ (`com.disney.disneyplus-prod`), were verified on this TV. Also verified installed: Apple TV (`com.apple.appletv`), Apple Music (`com.apple.applemusic`), Stremio (`io.strem.tv`), HBO Max (`com.wbd.hbomax`), Pathé (`pathe`), Viaplay (`viaplay-lg`), Web Browser, Photo & Video, Music, Live TV and HDMI 1–4. BBC iPlayer (`bbc.iplayer.3.0`), ITVX (`com.fvp.itv`) and Spotify (`spotify-beehive`) are listed with their usual IDs but were not installed there. Videoland's ID has not been found.

## Known limits

On webOS 5 a developer app is denied the installed-app and launch-point lists, so All apps uses a fixed list of known IDs. In the original Developer Mode setup, the remote's Home button and Back inside other apps go to LG's Home; CleanFrame cannot start itself at power-on without root; with Quick Start+ the TV resumes it if it was open when the TV was turned off. See [LG webOS](webos.md).

## Separate default Home test

On a TV configured with CleanFrame as the default Home app, the owner confirmed the 0.6.2 Dock looked right and reported slow navigation. With 0.6.3, the TV reported Stremio in the foreground after the first number shortcut and CleanFrame after the Home key. This checks app switching only. The package does not set the default Home preference.

With 0.7.0 on that TV, the owner used it with the remote and reported that it works. The report was general and did not go through the list under Not yet confirmed.

Before that report, 0.7.0 was driven on the same TV with remote key codes sent through its Web Inspector. Home, the Inputs list, All apps, the Hold OK menus on a Home app and on an All apps tile, all seven Settings categories and Picture mode opened with no page errors. The settings saved by 0.6.4 were unchanged after the upgrade. Measured in the page, the second frame after each of twelve arrow presses on the Dock came 13 to 23 ms after the key. This checks that the screens render and that keys reach the page on Chromium 68. It is not an owner observation and does not show how the remote feels.

## Not yet confirmed

0.7.0 redesigns Home, Inputs, All apps and Settings. The owner has seen it working on the default Home TV (see above), and it has not been run in the Developer Mode setup. These have not been reported one by one: the Dock and List Home with each glass, Hold OK and the app menu, moving an app, the launch screen when an app opens and when a launch is refused, the Inputs list and renaming an input, All apps with the fixed-ID fallback, each Settings category with the live preview, wallpaper preview and apply, Home apps, Picture mode with Left/Right, and how responsive the arrows and the Magic Remote feel. The confirmations under Confirmed by the owner were made on 0.6.x, whose Settings, All apps and Inputs screens 0.7.0 replaces.

Record a result here only after the owner has seen it on the TV. Command success (install or launch returning without error) is not a visible result. Browser checks establish source behaviour; CPU-throttled Chromium timings are not TV benchmarks. Current browser checks are described in [testing](testing.md).

For 0.6.3, check Home Chooser discovery, relaunch from a panel, Back in List and Dock, and how responsive the Magic Remote feels on the physical TV.

Every feature added in 0.6.1 has been confirmed on the reference TV. Still to check: whether CleanFrame comes back after a full power cut.
