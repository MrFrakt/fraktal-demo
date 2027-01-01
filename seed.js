// Fraktal demo: a first-time visitor starts in the simulated plant.
// Settings live in this browser only; "Reset demo" clears them.
(function () {
  try {
    var key = "fraktal.line.connection.v1";
    if (!localStorage.getItem(key)) {
      var settings = {"schemaVersion":4,"transport":"simulation","endpoint":"","everConnected":true,"selectedUnitPaths":["Conveyor","Station800","Station900","Station1000"],"unitSelectionComplete":true,"enabledLanguageCodes":["en","es"],"activeLanguageCode":"en","languageSelectionComplete":true,"themeIndex":28,"floatingKeyboard":false,"controlScaleIndex":0,"themeMinLevelIndex":0,"closeAppMinLevelIndex":2,"manualMinLevelIndex":0,"alarmResetMinLevelIndex":0,"appearanceSetupComplete":true};
      if (String(navigator.language || '').slice(0, 2).toLowerCase() === 'es') settings.activeLanguageCode = 'es';
      localStorage.setItem(key, JSON.stringify(settings));
    }
    document.getElementById('reset').addEventListener('click', function () {
      for (var i = localStorage.length - 1; i >= 0; i--) {
        var k = localStorage.key(i);
        if (k && k.indexOf('fraktal.line.') === 0) localStorage.removeItem(k);
      }
      location.reload();
    });
  } catch (e) {}
})();
