// Runs in the page's <head>, before anything is drawn (navbar fix,
// 2026-11-29, team request). The navbar arrives with the bell and profile
// icon hidden and "Log in" showing. If this browser holds a Lakat Iloilo
// login, this file swaps them before the first paint, so a logged-in
// traveler never sees "Log in" and the icons never pop in on a refresh.
// A logged-out visitor needs nothing: the icons stay hidden.
//
// It builds its own small style rule (a "constructed stylesheet") instead
// of relying on a rule in globals.css, so it cannot be missing from a
// stale stylesheet, and the Content-Security-Policy allows it (it is a
// file on our own site, and constructed stylesheets are not <style> tags).
//
// It only checks that a saved login exists. It reads nothing else and
// sends nothing anywhere.
try {
  var saved = JSON.parse(localStorage.getItem("lakat-login") || "null");
  if (saved && typeof saved.access_token === "string" && "adoptedStyleSheets" in document) {
    var sheet = new CSSStyleSheet();
    sheet.replaceSync(
      ".when-signed-in { display: flex !important; } .when-signed-out { display: none !important; }"
    );
    document.adoptedStyleSheets = document.adoptedStyleSheets.concat([sheet]);
  }
} catch (e) {
  // Storage blocked, the value is damaged, or an old browser: the navbar
  // shows "Log in" until the page has checked the login, as before.
}
