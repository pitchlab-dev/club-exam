import { AppController } from "./ui/app_controller.js?v=22";

document.addEventListener("DOMContentLoaded", () => {
  try {
    new AppController();
  } catch (err) {
    console.error("[CLUB EXAM] App boot failed:", err);
  }
});
