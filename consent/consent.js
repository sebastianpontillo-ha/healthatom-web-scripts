(function () {
  'use strict';

  // ---------------------------------------------------------------------
  // 1) dataLayer / gtag + Consent Mode por defecto (todo denegado)
  // ---------------------------------------------------------------------
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  gtag('consent', 'default', {
    'analytics_storage': 'denied',
    'ad_storage': 'denied',
    'ad_user_data': 'denied',
    'ad_personalization': 'denied',
    'personalization_storage': 'denied',
    'functionality_storage': 'granted',
    'wait_for_update': 500
  });

  // ---------------------------------------------------------------------
  // 2) Leer la cookie que HubSpot ya escribe solo: __hs_cookie_cat_pref
  //    Formato observado en esta cuenta: "1:false,2:false,3:false"
  //    (soporta también guion bajo "_" por si cambia en otra cuenta/versión)
  // ---------------------------------------------------------------------
  function leerCookieHubSpot() {
    var match = document.cookie.match('(^|;)\\s*__hs_cookie_cat_pref\\s*=\\s*([^;]+)');
    if (!match) return null;

    var raw = decodeURIComponent(match.pop());
    var partes = {};
    raw.split(/[_,]/).forEach(function (item) {
      var kv = item.split(':');
      if (kv.length === 2) {
        partes[kv[0].trim()] = kv[1].trim() === 'true';
      }
    });

    return {
      analytics: !!partes['1'],
      advertising: !!partes['2'],
      functionality: !!partes['3']
    };
  }

  // ---------------------------------------------------------------------
  // 3) Función central: aplica el estado a Consent Mode + HubSpot doNotTrack
  // ---------------------------------------------------------------------
  window.aplicarConsentimiento = function (p) {
    if (!p) return;

    gtag('consent', 'update', {
      'analytics_storage': p.analytics ? 'granted' : 'denied',
      'ad_storage': p.advertising ? 'granted' : 'denied',
      'ad_user_data': p.advertising ? 'granted' : 'denied',
      'ad_personalization': p.advertising ? 'granted' : 'denied',
      'personalization_storage': p.functionality ? 'granted' : 'denied',
      'functionality_storage': 'granted'
    });

    var _hsq = window._hsq = window._hsq || [];
    if (p.analytics) {
      _hsq.push(['doNotTrack', { track: true }]);
    } else {
      _hsq.push(['doNotTrack']);
    }

  // --- NUEVO: evento nombrado para disparar el hit de GA4 en GTM ---
  window.dataLayer.push({
    'event': 'consent_update_hit',
    'consent_analytics': p.analytics ? 'granted' : 'denied',
    'consent_advertising': p.advertising ? 'granted' : 'denied',
    'consent_functionality': p.functionality ? 'granted' : 'denied'
  });
  };

  // ---------------------------------------------------------------------
  // 4) Si ya existe una decisión previa (visita anterior), aplicarla ya
  // ---------------------------------------------------------------------
  var previa = leerCookieHubSpot();
  if (previa) {
    window.aplicarConsentimiento(previa);
  } else {
    var _hsq = window._hsq = window._hsq || [];
    _hsq.push(['doNotTrack']);
  }

  // NOTA: se eliminó a propósito el uso de _hsp.push(['addPrivacyConsentListener', ...]).
  // HubSpot puede dispararlo con el valor cacheado del primer render en vez del
  // valor actualizado, pisando el resultado correcto que ya aplicamos abajo al
  // leer la cookie directamente tras cada clic. El paso 5 (antes acá) queda
  // cubierto por completo por el paso 6.

  // ---------------------------------------------------------------------
  // 5) Re-leer la cookie tras cada clic en los botones del banner nativo.
  //    Cubre tanto la primera respuesta como cualquier cambio posterior.
  // ---------------------------------------------------------------------
  var BOTONES = [
    'hs-eu-confirmation-button', // aceptar (banner simple)
    'hs-eu-decline-button',      // rechazar (banner simple)
    'hs-modal-save-settings',    // guardar preferencias (modal por categoría)
    'hs-modal-accept-all'        // aceptar todo (modal por categoría)
  ];

  // ---------------------------------------------------------------------
  // 6) Botón "Configurar Cookies" del footer -> reabre el banner de HubSpot
  // ---------------------------------------------------------------------
  function conectarBotonConfigurarCookies() {
    var btn = document.getElementById('hs-show-cookie-banner');
    if (btn && !btn.dataset.hsBound) {
      btn.dataset.hsBound = 'true';
      btn.addEventListener('click', function (e) {
        e.preventDefault(); // por si el Link Block trae una URL "#" por defecto
        var _hsp = window._hsp = window._hsp || [];
        _hsp.push(['showBanner']);
      });
    }
  }

  function reengancharListeners() {
    BOTONES.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && !el.dataset.consentBound) {
        el.dataset.consentBound = 'true';
        el.addEventListener('click', function () {
          // pequeño delay para dar tiempo a que HubSpot escriba la cookie
          setTimeout(function () {
            var estado = leerCookieHubSpot();
            if (estado) window.aplicarConsentimiento(estado);
          }, 300);
        });
      }
    });
    conectarBotonConfigurarCookies();
  }

  // El banner y el footer de HubSpot/Webflow se inyectan de forma
  // asíncrona, así que se observa el DOM hasta que los elementos existan.
  var observer = new MutationObserver(reengancharListeners);
  observer.observe(document.body || document.documentElement, {
    childList: true,
    subtree: true
  });

  window.addEventListener('DOMContentLoaded', reengancharListeners);

})();

