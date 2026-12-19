# Chrome Web Store Submission Kit — GovBid Clipper

- **Upload Package:** `dist/govbid-clipper-v1.0.0.zip` (4/4 unit tests passing, real `16x16` / `48x48` / `128x128` PNG icons included)
- **Live Storefront URL:** `https://rikester.github.io/govbid-clipper/`
- **Required Privacy Policy URL:** `https://rikester.github.io/govbid-clipper/privacy.html`

## Store Listing Copy (Paste Directly)
- **Title:** `GovBid Clipper — SAM.gov & Grants.gov Bid Tracker`
- **Short Description (132 chars max):** `1-click save SAM.gov & Grants.gov solicitations into a clean side-panel pipeline with deadline countdowns and CSV export.`
- **Category:** Productivity

## Permission Justifications (Paste into Chrome Web Store Privacy Tab)
- **`sidePanel`:** Renders the persistent GovBid Clipper bid-tracking workspace alongside the user's active SAM.gov or Grants.gov tab.
- **`storage`:** Stores the user's saved solicitations, statuses, and notes locally in `chrome.storage.local`.
- **`activeTab`:** Accesses the URL and title of the currently active tab only when the user clicks "+ Clip Current Tab".
- **`scripting`:** Extracts public solicitation fields (Notice ID, Agency, NAICS, Close Date, Award Ceiling) from the active tab only upon user click.

## 3-Minute Publish Steps ($5 One-Time Fee)
1. Go to `https://chrome.google.com/webstore/devconsole` and pay the one-time **\$5** Chrome Web Store developer registration fee.
2. Click **New Item** → upload `dist/govbid-clipper-v1.0.0.zip`.
3. Paste the listing copy, permission justifications, and Privacy Policy URL (`https://rikester.github.io/govbid-clipper/privacy.html`), then click **Submit for review**.

## Ready-to-Upload Store Graphics (`store-assets/`)
- **Small Promo Tile (440x280 RGB PNG):** `store-assets/promo-tile-440x280.png`
- **Screenshot 1 (1280x800 RGB PNG):** `store-assets/screenshot-1-pipeline-1280x800.png`
- **Screenshot 2 (1280x800 RGB PNG):** `store-assets/screenshot-2-export-1280x800.png`
