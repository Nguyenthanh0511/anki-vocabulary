// Entry of the Options page: each category module sets itself up on import, then core
// loads the saved settings into the form and opens the category named in the URL hash.
import { init, onShow } from "./core.js";
import "./connection.js";
import "./ai.js";
import "./voice.js";
import { onShowAppearance } from "./appearance.js";
import { renderQueue } from "./queue.js";
import { renderShortcut } from "./about.js";

onShow("giao-dien", onShowAppearance);
onShow("hang-doi", renderQueue);
onShow("gioi-thieu", renderShortcut); // the shortcut may have been changed in another tab

renderQueue(); // fills the count on the menu
init();
