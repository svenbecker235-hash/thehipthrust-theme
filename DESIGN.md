# The Hip Thrust Club – Design-Vertrag

## Marke
Activewear für Frauen, die schwer heben und es weich mögen: „Soft aesthetic. Serious lifting.“
Community-Marke. Ton: warm, selbstbewusst, kurze Sätze, du-Form. Alle Texte über `locales` (EN, DE, ES, FR, IT, NL).

## Aufbau
- `assets/htc-lux.css` ist die Grundlage, `assets/htc-camp.css` lädt danach und trägt den aktuellen Kampagnen-Look (Header, Hero, Reihen, Kacheln, Produktseite).
- Startseite: `htc-camp-hero` (zweimal), `htc-lux-rail`, `htc-camp-tiles`, `htc-lux-split`.
- Produktseite: `htc-lux-product` mit `htc-lux-pdp.css` und `htc-lux-pdp.js`. Zwei große und drei kleinere Fotos links, mitlaufende Infospalte rechts.
- Bereiche unter dem Produkt: `htc-product-story` mit `htc-lux-story.css`. Inhalte kommen aus den Metafeldern `htc.story` und `htc.story_en`.

## Farben
Seite #FFFFFF, Text und Primärbutton #111111, Akzent #8F1D35, ruhige Fläche #F4F1EF, Rosé #F9DDE2 (Ankündigung, Newsletter).

## Schrift
Barlow Condensed fett in Versalien für Überschriften, Manrope für alles andere. Graduate und Yellowtail nur im Logo. Produktnamen auf Karten und Produktseiten in normaler Schreibweise.

## Bilder
- Kampagne: dunkle Umkleide aus rotbraunem Mahagoni oder dunkles Ziegel-Gym, Kamera auf Hüfthöhe, ein weiches Hauptlicht von der Seite, tiefe saubere Schatten, kein Orangestich. Over-Ear-Kopfhörer ohne Logo, Ton-in-Ton-Leggings, ein Knie vor, Hüfte raus.
- Kampagnenbilder heißen `htc-camp*.jpg`. Heroes sind Standbilder, keine Videos und keine Bewegung beim Laden.
- Produktkarten und Galerie: Studiofotos vor neutralem Beige. Bei Rückenprints zuerst die Rückansicht, bei Crop Tops und Baby Tees zuerst vorn.
- Die Karten finden die Fotos über den Alt-Text („Rückansicht“ / „Vorderansicht“).
- Gruppenbilder zeigen verschiedene Designs und verschiedene Frauen.
- Text im Hero verdeckt nie einen Print.
- KI-Bilder sind im Footer und auf der Produktseite gekennzeichnet.

## Regeln
- Steuer- und Versandhinweis steht direkt unter dem Preis.
- Keine erfundenen Bewertungen, Zähler, Garantien oder Knappheit.
- Keine Texte, Logos oder Bilder fremder Marken.
