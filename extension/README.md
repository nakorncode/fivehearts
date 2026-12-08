# fivehearts extension

This folder packages the fivehearts userscript as an unpacked Manifest V3 extension for
Chrome and Edge. It adds 1-5 hearts to songs on YouTube Music (https://music.youtube.com).

The extension is not published to the Chrome Web Store or Edge Add-ons. Load it from this folder.

## Requirements

- Chrome 111 or later, or Edge 111 or later (the content script uses `"world": "MAIN"`).

## Load unpacked in Chrome

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Choose the `extension` folder of this repository.

## Load unpacked in Edge

1. Open `edge://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Choose the `extension` folder of this repository.

## Keeping the code in step

`extension/fivehearts.js` is a copy of `userscript/fivehearts.user.js`. The userscript is the
single source. After you change `userscript/fivehearts.user.js`, rebuild the copy:

```
node extension/build.js
```

Then reload the extension on the extensions page.

## Test

```
node --test extension/test/extension.test.js
```

The test checks the manifest fields, that the manifest version matches the userscript
`@version`, and that `extension/fivehearts.js` is identical to the userscript.
