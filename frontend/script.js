// ============================================================
// HOTEL LILIATH - MODULAR SCRIPT LOADER
// Feature scripts are loaded in dependency order.
// ============================================================

(function loadHotelLiliathScripts() {
  const scriptFiles = [
    "js/01-core.js",
    "js/02-catalog.js",
    "js/03-utility.js",
    "js/04-email.js",
    "js/05-auth.js",
    "js/06-ui-membership-rewards.js",
    "js/07-booking.js",
    "js/08-modals-history.js",
    "js/09-ballroom.js",
    "js/10-helpers-init.js",
    "js/11-admin.js",
  ];

  const scriptUrl = document.currentScript?.src;
  const scriptFolder = scriptUrl
    ? scriptUrl.substring(0, scriptUrl.lastIndexOf("/") + 1)
    : "";

  scriptFiles.forEach((file) => {
    document.write(
      '<script src="' +
        scriptFolder +
        file +
        '"></' +
        "script>"
    );
  });
})();
