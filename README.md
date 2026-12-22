<div align\="center">

# Cassette J-Card Studio

### A free online studio for cassette J-cards, tape labels, and mixtape artwork.

Design it in your browser. Arrange it on the page. Print it at home.


Visit here : https://nhaloorsooraj.github.io/Cassette_J_Card_Studio/



[![Status: Work in Progress](https://img.shields.io/badge/status-work%20in%20progress-orange)](#)
[![License: CC0-1.0](https://img.shields.io/badge/License-CC0_1.0-lightgrey.svg)](https://creativecommons.org/publicdomain/zero/1.0/)
[![Runs in your browser](https://img.shields.io/badge/runs-in%20your%20browser-5265a5?style=flat-square)](#)
[![No account required](https://img.shields.io/badge/account-not%20required-8a5b9b?style=flat-square)](#)

<br>

![Illustration of a cassette and custom J-card artwork](assets/readme-banner.svg)

<br>

**Make a cassette cover worth rewinding for.**

</div>

***

A **J-card maker**, **cassette J-card template**, **cassette cover designer**, or **cassette label maker**
Create custom artwork for mixtapes, demos, independent releases, and personal collections—right in your browser.

## Make it yours

| 🎨 Design                                                                                                                               | 🧩 Arrange                                                                                                                                      | 🖨️ Print                                                                                                             |
| :-------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| Customize the J-card front and back, plus both cassette labels. Add artwork, text, tracklists, barcodes, logos, and production details. | Add colored shapes, crop and position images, reorder layers, adjust label bevels, and use canvas zoom, dark mode, grids, and alignment guides. | Preview the folded J-card and both labels on A4. Move items manually or auto-pack them, then export a multi-page PDF. |

### Made for the little details

* **Get a feel for the final piece:** inspect your design in an interactive 3D cassette and case preview.
* **Keep your layout in control:** drag artwork layers forward or backward, and use alignment guides as you position them.
* **Tune your labels:** set bevel size and choose top and/or bottom corners. Generated text is fitted so it never overlaps, and the Label panel offers a one-click fix for items you moved. Artwork automatically clips to the label outline and circular cutouts in the editor, print output, and 3D preview.
* **Match both sides:** select an image and use **Copy placement to Side B** (or Side A). Choose an existing image to keep its artwork, or add a matching copy. Position, size, rotation, flips, and crop transfer together.
* **Start quickly:** use the built-in interactive tutorial, then keep creating at your own pace.
* **Cassette styles and layouts:** choose from 20 styles, nine cover layouts, and separate spine, track list and label layouts. Edit the five style colors or take them from your cover photo.
* **Your own fonts:** add TTF, OTF, WOFF or WOFF2 files, or any Google Fonts name. Font files you use are stored inside the `.jcard` project.
* **Autosave and My designs:** the open design is saved in this browser as you work, and you can keep several designs on a shelf in the menu.
* **Song list tools:** paste a whole list, drag songs to reorder them, balance both sides, and get a warning when a side is longer than the tape. You can balance the sides, switch to a longer tape, or keep it anyway.
* **Save and open project files:** save a self-contained `.jcard` file with your design and original images. Repeated images are stored once as binary assets, without reducing image quality. **Save** updates the chosen file during the current session; **Save as…** chooses another location. **Open** restores `.jcard` files or older JSON snapshots. Browsers without direct file access download the file instead, using their download-location settings. Browser saves from earlier versions remain readable and migrate to IndexedDB.

## Start designing

If you are visiting the live GitHub Pages site, the editor is ready to use—no sign-up, installation, or paid subscription.

To run it locally:

1. Download or clone this repository.
2. Open `index.html` in a current desktop browser.
3. For the most reliable behavior, serve the project folder with a local static web server.

The app is a static site; it has no build step or application backend.

## From blank tape to print

1. Enter an album and artist name, then edit the Side A and Side B tracklists.
2. Add text, artwork, shapes, logos, or production details. Drag items on the canvas to position them.
3. Select **Save** and choose a file name and folder. Use **Open** to return to it later, or **Save as…** for a separate copy.
4. Select **Print / PDF** to open the print preview.
5. Turn on **Manual placement** to move the J-card and labels, or choose **Auto-pack page** to restore the suggested layout. **Add a copy** repeats the selected piece in the blank space, and **Add a full set** fits a second cassette on the same sheet.
6. Toggle **Show cut marks** to include or hide cut outlines in the preview and PDF, then select **Save to PDF**.

## Print it right

The PDF uses **A4 landscape** pages. Page 1 places the folded J-card and both cassette labels together; additional pages show front and back reference artwork.

For accurate sizing, choose **100% / Actual size** in your print dialog and turn off “Fit to page.” Printer margins vary, so make a test print before printing multiple copies. Check the preview for overlaps and page placement before exporting.

## Disclaimer

This project is provided **“AS IS” and “AS AVAILABLE,” without warranties of any kind**, express or implied, including, without limitation, warranties of merchantability, fitness for a particular purpose, accuracy, reliability, or non-infringement.

To the maximum extent permitted by applicable law, the authors and contributors shall not be liable for any direct, indirect, incidental, special, consequential, exemplary, or other damages, losses, claims, or liabilities arising from or related to the use, misuse, inability to use, or reliance upon this project or any information, software, data, documentation, or other materials provided through it.

Users are solely responsible for evaluating the suitability, safety, legality, and consequences of using this project.

This disclaimer does not exclude or limit liability where such exclusion or limitation is prohibited by applicable law.

Users are responsible for ensuring that any images, artwork, logos, trademarks, text, fonts, or other content they import into or use with this project are owned by them or used with appropriate authorization. The authors and contributors do not assume responsibility for user-provided content or for any infringement or other legal consequences resulting from its use.

### Project file format

`.jcard` version 1 contains the ASCII signature `JCARD001`, a 4-byte little-endian manifest length, a UTF-8 JSON manifest, and the original binary image assets in manifest order. The manifest contains `version`, project `json`, and an `assets` list of `prefix` and byte `size`. Image references use `{ "__jcardImage": index }`; duplicate images share the same index. Uploaded artwork, custom logos, and images used in layers travel with the project. Opening validates the container before replacing the active design.

Direct file pickers require a supporting browser and a secure context (HTTPS or localhost). Otherwise Save downloads a `.jcard` file and Open uses a normal file upload picker. File handles are kept only for the current session; use Open after reloading to resume editing an existing file.

### Browser checks

Run `python tests/run-project-check.py --browser /path/to/chromium` (or an Edge executable). The checks use a temporary browser profile and cover large project saves, migration, failed-save recovery, file round trips, opening invalid files, file-picker/download flows, and flip-button layout. Native picker interactions are simulated.

### Text, track lists, and image controls

Track edits keep the existing font, size, and placement. New songs inherit the preceding song’s formatting. Use **Select whole list** beside Side A or Side B to select its heading and songs together, then drag the selection in the preview. Click elsewhere to return to individual-layer selection.

Use **Load PC fonts** to add installed font families to the font list after granting browser permission. Where local font enumeration is unavailable, enter an installed family’s exact name and select **Add**. Local font choices are saved with the project; the font must also be installed on another computer to display identically.

Image zoom, rotation, opacity, flips, Fit/Fill, and Reset apply only to the selected image. Select an image first to enable these controls.

### Undo, redo, and recovering deleted items

Use **Undo** / **Redo** at the bottom left, **Ctrl+Z** to undo, and **Ctrl+Y** or **Ctrl+Shift+Z** to redo. On macOS use **⌘Z** / **⌘Shift+Z**. Text fields keep their native text-editing shortcuts. Design history covers the last 40 edits across pieces and resets when opening a different project.

Open **Deleted items** to restore an individual layer or song, or restore all deleted items with their formatting and position. The recovery list is saved inside the project. For older projects, **Restore missing labels & tracks on this piece** rebuilds missing generated text without resetting the rest of the design. Restoring items can also be undone.

### Text style panel

Choose a font using search and the family list, then use **Caption**, **Track list**, **Heading**, or **Title** to get started. **A− / A+** adjust size, named weight and spacing choices keep everyday styling simple, and the live preview reflects your selection. **Exact measurements** reveals optional numeric size and tracking controls. Formatting changes apply to selected text or the whole selected track list; with no text selected, they set the style for your next text layer. Use **Save as my default text style** to retain that preference.
