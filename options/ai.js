// Category "AI": only the key/model fields of the chosen provider are shown.
import { $, onFormChange } from "./core.js";

onFormChange(() => {
  const p = $("provider").value;
  $("claudeBox").hidden = p !== "claude";
  $("deepseekBox").hidden = p !== "deepseek";
});
