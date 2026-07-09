# healthatom-web-scripts

Scripts compartidos entre los proyectos Web de Healthatom

## consent/consent.js
Consent Mode v2 (Google) sincronizado con el banner nativo de HubSpot.
Lee la cookie `__hs_cookie_cat_pref` y traduce el estado a `gtag('consent', 'update', ...)`
más `_hsq.push(['doNotTrack', ...])`.

### Changelog
- v1.0.0 — Versión inicial: lectura de cookie, botón de reapertura desde footer, Consent Mode v2

