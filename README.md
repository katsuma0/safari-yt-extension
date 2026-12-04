# Blinders

A Safari extension that strips YouTube down to the parts you came for. You decide what shows up: Shorts, the home feed, suggestions, comments, the title, the buttons, even color.

## Why it stays fast

Most YouTube cleaners watch the page and delete things as they appear. That's work on every scroll. Blinders doesn't do that. Your settings become one stylesheet, the browser hides what you switched off, and no script runs after that. Flip a switch in the popup and the open tab updates on the spot.

## What you can switch off

- **Everywhere:** Shorts, thumbnails (hidden or grayscale), promo slots, full-page grayscale
- **Homepage:** the whole feed, infinite scroll, topic chips, extra shelves
- **Video page:** title, views, description, channel, action buttons, suggestions, comments, live chat, playlist, merch
- **Player:** grayscale video, end screen wall, end cards, info cards, pause overlay, autoplay switch
- **Search and subscriptions:** filler shelves, infinite scroll
- **Header and sidebar:** the sidebar, Explore, notification bell, Create, voice search, logo

## Run it

You need a Mac with Xcode 15 or newer.

1. Build and open the app:
   ```bash
   xcodebuild -project Blinders.xcodeproj -scheme Blinders -derivedDataPath build build && open build/Build/Products/Debug/Blinders.app
   ```
2. In Safari, open Settings, go to Advanced, and turn on "Show features for web developers".
3. In Safari's Develop menu (or Settings, Developer), turn on "Allow unsigned extensions". Safari resets this each time you quit it.
4. Turn on Blinders in Settings, Extensions, and allow it on youtube.com.

To skip steps 2 and 3 for good, sign it with your own Apple Development certificate. Add your Apple ID in Xcode (Settings, Accounts, Manage Certificates), then run:

```bash
./install.sh
```

It builds, signs, and installs Blinders to Applications. Safari keeps a signed copy after a restart.

## Add a setting

Everything lives in `Blinders Extension/Resources/settings.js`. Add an entry with an `id`, a `label`, and the selectors to hide. The popup and the page pick it up on their own. Then run:

```bash
node tests/settings.test.js
```

YouTube renames things often. When a switch stops working, the fix is almost always a new selector in that one file.
