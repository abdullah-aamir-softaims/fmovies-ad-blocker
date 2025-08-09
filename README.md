# FMovies Popup Blocker

A Chrome extension designed to block popup windows and advertisements on FMovies streaming sites.

## Features

- **Comprehensive Popup Blocking**: Blocks multiple types of popups including:
  - `window.open()` calls
  - Modal dialogs and overlays
  - Iframe-based popups
  - Event-triggered popups
  - New tab/window creation

- **Real-time Monitoring**: Continuously monitors for new popup attempts and blocks them dynamically

- **Visual Interface**: Extension popup shows:
  - Number of popups blocked on current tab
  - Session total statistics
  - Toggle to enable/disable blocking
  - Clear statistics option

- **Multi-layer Protection**:
  - Content script level blocking
  - Page injection level blocking
  - Background script level blocking
  - CSS hiding of popup elements

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" in the top right corner
3. Click "Load unpacked" and select the extension folder
4. The extension will appear in your extensions list

## Usage

1. Navigate to any FMovies site (ww4.fmovies.co, etc.)
2. The extension automatically starts blocking popups
3. Click the extension icon to see statistics and controls
4. Use the toggle switch to enable/disable blocking if needed

## How It Works

The extension uses multiple blocking techniques:

1. **Content Script**: Runs on FMovies pages to intercept popup creation
2. **Injected Script**: Overrides window methods at page level
3. **Background Worker**: Monitors for popup windows created by the browser
4. **CSS Rules**: Hides known popup element patterns

## Supported Sites

- ww4.fmovies.co
- *.fmovies.co
- *.fmovies.*

## Files Structure

- `manifest.json` - Extension configuration
- `content.js` - Main popup blocking logic
- `injected.js` - Page-level blocking script
- `background.js` - Background service worker
- `styles.css` - CSS rules to hide popups
- `popup.html` - Extension interface
- `popup.js` - Interface logic
- `icons/` - Extension icons

## Privacy

This extension:
- Only runs on FMovies sites
- Does not collect any personal data
- Does not send any information to external servers
- All blocking happens locally in your browser

## License

This extension is for educational purposes. Use responsibly and in accordance with your local laws.
