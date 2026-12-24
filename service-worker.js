const CACHE_VERSION = 'latest-five-markets-v1-sox-index-v1-market-gold-unit-fx-label-v1-nikkei-source-comparison-v1-economic-source-explanations-v1-economic-stories-v1-economic-overview-v1-company-reading-depth-v1-sky-reading-depth-v1-finance-beginner-results-v1-finance-navigation-v1-stock-simple-ui-v1-stock-document-guides-v1-stock-method-language-v1-stock-clear-results-v1-stock-quick-reading-v1-cycle-scope-depth-v1-sukuyo-lodge-readings-v1-profile-period-readings-v1-oracle-spread-synthesis-v1-astrology-birth-context-v1-transit-aspect-interpretation-v1-kabbalah-role-synthesis-v1-method-source-depth-v1-method-reading-visibility-v1-financial-readable-language-v6-financial-readable-evidence-v5-financial-period-evidence-v4-financial-bound-context-v3-financial-symbol-detail-v2-financial-translation-v1-financial-precision-time-v1-financial-consistent-evidence-v1-financial-method-audit-v3-financial-audit-v2-momentum-seven-v1-nikkei-opening-v1-reading-context-v1-home-dashboard-v1-shared-navigation-v1-stock-price-outlook-v1-market-outlook-v1-economic-values-v1-stock-economic-calendar-v1-stock-wareki-v1-stock-symbolic-reading-v2-distinct-ticker-financial-market-dashboard-v2-financial-auto-source-v1-financial-lead-calibration-v2-financial-month-ahead-ml-v1-financial-crash-study-v1-financial-history-worker-v2-financial-history-validation-v1-financial-market-direction-v1-financial-direct-reading-v2-financial-astrology-v1-financial-integrated-v1-financial-tarot-v1-koyomi-foundation-20260728-72-v117-20260805-73-western-suite-v1-20260806-common-reading-v5-universal-mundane-research-v1-integrated-persona-v1-adaptive-narrative-v1-western-130-v1-language-quality-v3-world-forecast-v1-h3-v2-maplibre-local-v1-globe-v2-mundane-accuracy-v1-earthquake-safety-v2-8-world-layer-v2-preview-dated-v1-outcomes-v1-catalog-v2-change-map-v1-research-signals-v1-geomagnetic-v1-narrative-v2-prefectures-v1-volcano-v7-live-data-earth-signs-v1-conflict-signs-v1-mundane-integrated-v1-blind-world-v1-adaptive-zoom-v1-explainability-v1-multi-divination-v1-simple-ui-v1-single-layer-ui-v1-event-scenarios-v1-readable-ui-v1-natural-environment-v3-stable-selection-live-earthquake-v20-readable-depth-prediction-engine-v1-development-eval-thermal-anomaly-v1-thermal-data-v1-thermal-public-v1-module-cache-hotfix-v1';
const SHELL_CACHE = `${CACHE_VERSION}-anomaly-v1-globe-failsafe-v2-shell-validation-dashboard-v1-precursor-evidence-v1-qimen-time-v1-astronomy-local-v1-qimen-clock-split-v1-time-label-v1-history-version-v12-daily-story-v3-action-pool-v1-protect-pool-v1-consultation-v1-narrative-v1-action-copy-v1-grade-headings-v1-all-copy-v1-grounded-reading-v1-readable-evidence-v1-action-alignment-v1-fallback-coherence-v1-display-clarity-v1-method-continuity-v1-method-interpretation-v1-concrete-day-copy-v1-reflective-reading-v2-reading-flow-v1-evidence-connection-v1-symbolic-story-v1-keepsake-v1-personal-lucky-v1-lifecycle-v1-reading-context-v1-precision-sync-v1-selection-context-v1-keepsake-pool-v3-character-free-v1-living-language-v1-symbol-link-v1-number-distance-v1-name-star-v1-cycle-language-v1-role-language-v1-transit-language-v1-period-day-v1-direction-alignment-v1-lifetime-daily-v32-method-perspective-v2-scene-opening-v1-fortune-voice-v1-concrete-scenes-v1-time-life-v2-natural-prose-v3-date-nav-v1-grounded-daily-prose-v1-discovery-v2-neutral-voice-v2-direct-advice-v1-traditional-calendar-v4-available-signals-v2-bazi-summary-v2-element-evidence-v1`;
const MAP_CORE_CACHE = `${CACHE_VERSION}-map-core`;
const MAP_REGION_CACHE = `${CACHE_VERSION}-map-region`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const APP_SHELL = [
  './src/reading/astrology-birth-context.js',
  './src/ui/astrology-birth-context.js',
  './src/financial/financial-interpretation-rules.js',
  './src/financial/financial-interpretation-core.js',
  './src/financial/financial-interpretation-language.js',
  './src/financial/financial-interpretation-adapters.js',
  './src/financial/code-numerology-symbols.js',
  './src/financial/financial-time.js',
  './src/financial/tarot-card-meanings.js',
  './src/financial/market-momentum.js',
  './src/financial/nikkei-opening.js',
  './data/financial/nikkei-opening.json',
  './src/ui/reading-context.js',
  './src/ui/method-reading-overview.js',
  './src/ui/method-reading-overview.css',
  './src/ui/reading-context.css',
  './src/ui/home-dashboard.js',
  './src/ui/home-dashboard.css',
  './src/ui/navigation-routes.js',
  './src/ui/shared-navigation.js',
  './src/ui/shared-navigation.css',
  './src/financial/outlook-result-view.js',
  './src/financial/stock-price-outlook.js',
  './market-outlook.html',
  './src/financial/market-outlook-core.js',
  './src/financial/market-outlook-page.js',
  './src/financial/market-outlook.css',
  './stock-reading.html',
  './src/financial/economic-calendar.js',
  './src/financial/economic-values.js',
  './src/financial/economic-calendar-view.js',
  './data/financial/economic-calendar.json',
  './src/shared/japanese-date-display.js',
  './src/financial/stock-directory.js',
  './src/financial/stock-reading-core.js',
  './src/financial/finance-navigation.js',
  './src/financial/finance-navigation.css',
  './src/financial/stock-reading-summary.js',
  './src/financial/stock-method-explanations.js',
  './src/financial/stock-document-guides.js',
  './src/financial/company-astrology-rules.js',
  './src/financial/stock-reading-page.js',
  './src/financial/stock-reading.css',
  './financial-astrology.html',
  './src/financial/astrology-core.js',
  './src/financial/market-direction.js',
  './src/financial/market-history.js',
  './src/financial/market-auto-import.js',
  './src/financial/market-history-page.js',
  './src/financial/market-history-worker.js',
  './src/financial/market-crash-research.js',
  './src/financial/market-lead-forecast.js',
  './src/financial/astrology-page.js',
  './src/financial/astrology-explanation.js',
  './src/financial/astrology-page.css',
  './src/financial/integrated-page.js',
  './src/financial/integrated-page.css',
  './financial.html',
  './src/financial/tarot.js',
  './src/ui/reading-date-navigation.js',
  './src/ui/reading-date-navigation.css',
  './src/ui/lifetime-chart.css',
  './src/ui/lifetime-chart.js',
  './src/bazi/lifetime/core.js',
  './src/bazi/lifetime/reading.js',
  './src/bazi/lifetime/story.js',
  './src/bazi/index.js',
  './src/bazi/calendar/index.js',
  './src/bazi/data.js',
  './src/bazi/chart/foundation.js',
  './src/bazi/chart/birth-time.js',
  './src/bazi/chart/time-correction.js',
  './src/bazi/settings/index.js',
  './src/bazi/chart/index.js',
  './src/bazi/chart/derived-info.js',
  './src/bazi/relations/index.js',
  './src/bazi/strength/index.js',
  './src/bazi/strength/day-master-core.js',
  './src/bazi/patterns/index.js',
  './src/bazi/patterns/pattern-core.js',
  './src/bazi/yongshen/index.js',
  './src/bazi/yongshen/yongshen-core.js',
  './src/bazi/luck/index.js',
  './src/bazi/schools/index.js',
  './src/bazi/integration/index.js',
  './src/bazi/evidence/index.js',
  './src/bazi/validation/index.js',
  './src/bazi/interpretation/index.js',
  './src/bazi/reading/index.js',
  './src/bazi/reading/adapter.js',
  './src/bazi/reading/summary-ui.js',
  './src/bazi/lifetime/cache.js',
  './src/bazi/lifetime/worker.js',
  './',
  './index.html',
  './today.html',
  './app.html',
  './src/ui/sol-theme.css',
  './src/ui/today-layer-renderer.js',
  './src/ui/today-personal-location.js',
  './src/shared/calendar-time-core.js',
  './src/shared/qimen-time-core.js',
  './src/shared/qimen-history-core.js',
  './vendor/astronomy-engine/2.1.19/astronomy.browser.min.js',
  './vendor/astronomy-engine/2.1.19/LICENSE',
  './vendor/astronomy-engine/2.1.19/KOYOMI_VENDOR.md',
  './src/shared/profile-validation-core.js',
  './src/shared/profile-normalization-core.js',
  './src/shared/profile-save-core.js',
  './src/shared/menu-routing-core.js',
  './src/shared/native-date-picker-core.js',
  './src/shared/service-worker-update.js',
  './src/mundane/western/index.js',
  './src/mundane/western/browser-global.js',
  './src/mundane/western/seasonal-ingress-core.js',
  './src/mundane/western/seasonal-interpretation-core.js',
  './src/mundane/western/monthly-trend-core.js',
  './src/mundane/western/astronomy-engine-adapter.js',
  './src/mundane/integrated/national-charts.js',
  './src/mundane/integrated/integrated-mundane-core.js',
  './src/world/index.js',
  './src/world/world-core.js',
  './src/world/spatial-grid.js',
  './src/world/mundane-earthquake-adapter.js',
  './src/world/earth-signs-core.js',
  './src/world/earth-signs-ledger.js',
  './src/world/conflict/regions.js',
  './src/world/conflict/conflict-signs-core.js',
  './src/world/conflict/conflict-event-lexicon.js',
  './src/world/conflict/conflict-event-scenario-engine.js',
  './src/world/conflict/conflict-signs-ledger.js',
  './src/world/conflict/conflict-quality-guard.js',
  './src/world/blind-mundane/blind-world-grid.js',
  './src/world/blind-mundane/spatial-clusterer.js',
  './src/world/blind-mundane/world-place-resolver.js',
  './src/world/blind-mundane/selection-bias-guard.js',
  './src/world/blind-mundane/blind-mundane-scanner.js',
  './src/world/blind-mundane/adaptive-viewport-cache.js',
  './src/world/multi-mundane/world-divination-adapters.js',
  './src/world/world-map-ui.js',
  './src/world/earthquake-anomaly-presentation.js',
  './src/world/earthquake-live-data.js',
  './src/world/live-marker-render-gate.js',
  './src/world/earthquake-depth-presentation.js',
  './src/world/natural-environment/natural-environment-core.js',
  './src/world/natural-environment/natural-environment-scanner.js',
  './src/world/world-map.css',
  './src/world/world-evaluation-cache.js',
  './src/world/validation-core.js',
  './src/world/earthquake-forecast/index.js',
  './src/world/earthquake-forecast/config.js',
  './src/world/earthquake-forecast/types.js',
  './src/world/earthquake-forecast/data.js',
  './src/world/earthquake-forecast/features.js',
  './src/world/earthquake-forecast/model.js',
  './src/world/earthquake-forecast/validation.js',
  './src/world/earthquake-forecast/display-policy.js',
  './src/world/earthquake-forecast/action-policy.js',
  './src/world/earthquake-forecast/ui.js',
  './src/world/earthquake-forecast/change-preview.js',
  './src/world/earthquake-forecast/research-signals.js',
  './src/world/earthquake-forecast/geomagnetic-data.js',
  './src/world/earthquake-forecast/thermal-data.js',
  './src/world/earthquake-forecast/depth-migration-types.js',
  './src/world/earthquake-forecast/depth-migration.js',
  './src/world/earthquake-forecast/thermal-observation-quality.js',
  './src/world/earthquake-forecast/thermal-source-exclusions.js',
  './src/world/earthquake-forecast/surface-temperature-adapter.js',
  './src/world/earthquake-forecast/thermal-transfer-hypothesis.js',
  './src/world/earthquake-forecast/prediction-schema.js',
  './src/world/earthquake-forecast/prediction-ledger.js',
  './src/world/earthquake-forecast/prediction-evaluation.js',
  './src/world/earthquake-forecast/research-validation-presenter.js',
  './src/world/earthquake-forecast/data-quality-presenter.js',
  './src/world/earthquake-forecast/research-validation-ui.js',
  './src/world/prediction-engine/index.js',
  './src/world/prediction-engine/config.js',
  './src/world/prediction-engine/seismic.js',
  './src/world/prediction-engine/factors.js',
  './src/world/prediction-engine/snapshot.js',
  './src/world/prediction-engine/backtest.js',
  './src/world/prediction-engine/prospective.js',
  './src/world/prediction-engine/thermal.js',
  './src/world/prediction-engine/power-thermal.js',
  './src/world/volcano/index.js',
  './src/world/volcano/config.js',
  './src/world/volcano/heat-transfer.js',
  './src/world/volcano/seismic-coupling.js',
  './src/world/volcano/release-gate.js',
  './src/world/volcano/display-policy.js',
  './src/world/volcano/map-layer.js',
  './src/world/volcano/alert-level.js',
  './src/world/volcano/localization.js',
  './src/world/volcano/observation-compat.js',
  './vendor/h3-js/4.5.0/h3-js.es.js',
  './vendor/h3-js/4.5.0/LICENSE',
  './vendor/h3-js/4.5.0/NOTICE',
  './vendor/h3-js/4.5.0/KOYOMI_VENDOR.md',
  './data/world/validation-events.json',
'./data/world/earthquake-research-preview-v1.json',
'./data/world/earthquake-research-catalog-v2.json',
'./data/world/geomagnetic-research-v1.json',
'./data/world/earthquake-thermal-research-v1.json',
'./data/world/volcano-catalog-v1.json',
'./data/world/volcano-catalog-v2.json',
'./data/world/volcano-observations-v1.json',
'./data/world/volcano-official-alerts-v1.json',
  './data/research/earthquake-validation-summary.json',
  './data/research/earthquake-shortterm-development-v1.json',
  './src/bazi/astronomy/solar-term-core.js',
  './src/bazi/reading/chart-interpretation.js',
  './src/reading/index.js',
  './src/reading/reading-engine.js',
  './src/reading/theme-loader.js',
  './src/reading/theme-selector.js',
  './src/reading/sentence-composer.js',
  './src/reading/question-interpreter.js',
  './src/reading/concrete-answer-composer.js',
  './src/reading/method-reading-continuity.js',
  './src/reading/method-interpretation.js',
  './src/reading/reading-keepsake.js',
  './src/reading/app-narrative-engine.js',
  './src/shared/traditional-calendar-core.js',
  './src/reading/calculation-readiness.js',
  './src/reading/universal-reading-engine.js',
  './src/reading/integrated-judgment-core.js',
  './src/reading/meaning-evidence-translator.js',
  './src/reading/output-quality-guard.js',
  './src/reading/adaptive-narrative-engine.js',
  './src/reading/daily/daily-reading-core.js',
  './src/reading/daily/daily-reading-controller.js',
  './data/reading/common_reading_themes.json',
  './data/reading/adaptive_narrative_catalog.json',
  './src/persona/conversation-adapter.js',
  './src/persona/reading-structure-planner.js',
  './src/persona/persona-policy.js',
  './src/persona/sister-renderer.js',
  './src/persona/sister-lexicon.js',
  './src/persona/beginner-explainer.js',
  './src/persona/divination-glossary.js',
  './src/data/name-strokes.js',
  './src/astrology/western-core-v1.js',
  './src/astrology/western-transits-v1.js',
  './src/astrology/western-synastry-v1.js',
  './src/astrology/western-solar-return-v1.js',
  './src/astrology/western-progressions-v1.js',
  './src/astrology/western-dignities-v1.js',
  './src/astrology/western-points-v1.js',
  './src/astrology/western-patterns-v1.js',
  './src/astrology/western-composite-v1.js',
  './src/astrology/western-professional-v1.js',
  './src/astrology/western-reading-v1.js',
  './src/astrology/western-chart-wheel-v1.js',
  './src/astrology/western-forecast-v1.js',
  './src/astrology/western-solar-arc-v1.js',
  './src/astrology/western-davison-v1.js',
  './src/astrology/western-fixed-stars-v1.js',
  './src/astrology/western-suite-loader.js',
  './src/shared/calendar-time-compat.js',
  './src/shared/profile-schema-compat.js',
  './src/shared/crypto-compat.js',
  './src/shared/indexeddb-compat.js',
  './src/shared/backup-compat.js',
  './smoke-test.html',
  './manifest.webmanifest',
  './icon.svg'
];

const MAP_CORE_ASSETS = [
  './src/world/offline-map-style.js',
  './src/world/world-graticule.js',
  './vendor/maplibre-gl/5.24.0/maplibre-gl.js',
  './vendor/maplibre-gl/5.24.0/maplibre-gl.css',
  './vendor/maplibre-gl/5.24.0/LICENSE.txt',
  './vendor/maplibre-gl/5.24.0/KOYOMI_VENDOR.md',
  './data/map/natural-earth-50m-countries.geojson',
  './data/map/natural-earth-50m-lakes.geojson',
  './data/map/NATURAL_EARTH_LICENSE.md',
  './data/map/KOYOMI_MAP_DATA.md',
  './data/map/japan-prefectures-2026.geojson',
  './data/map/JAPAN_PREFECTURE_BOUNDARIES.md'
];

async function cacheMapCore() {
  const cache = await caches.open(MAP_CORE_CACHE);
  await Promise.allSettled(MAP_CORE_ASSETS.map(asset => cache.add(asset)));
}

self.addEventListener('install', event => {
  event.waitUntil(
    Promise.all([
      caches.open(SHELL_CACHE).then(cache => Promise.allSettled(APP_SHELL.map(asset => cache.add(asset)))),
      cacheMapCore().catch(() => {})
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  const activeCaches = new Set([
    SHELL_CACHE,
    MAP_CORE_CACHE,
    MAP_REGION_CACHE,
    RUNTIME_CACHE
  ]);

  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => !activeCaches.has(key))
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isHtmlRequest(request) {
  const accept = request.headers.get('accept') || '';

  return (
    request.mode === 'navigate' ||
    accept.includes('text/html')
  );
}

function isSameOrigin(request) {
  return new URL(request.url).origin === self.location.origin;
}

function isMapCoreRequest(request) {
  const path = new URL(request.url).pathname;
  return path.includes('/vendor/maplibre-gl/') || path.includes('/data/map/') || path.endsWith('/src/world/offline-map-style.js') || path.endsWith('/src/world/world-graticule.js');
}

async function cacheFirstMapCore(request) {
  const cache = await caches.open(MAP_CORE_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    return new Response('オフライン基本地図を取得できません。', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

async function networkFirstHtml(request) {
  try {
    const response = await fetch(request, { cache: 'no-store' });

    if (response && response.ok) {
      const cache = await caches.open(RUNTIME_CACHE);

      cache
        .put(request, response.clone())
        .catch(() => {});
    }

    return response;
  } catch (error) {
    const cachedPage = await caches.match(request);

    if (cachedPage) {
      return cachedPage;
    }

    const homePage = await caches.match('./index.html');

    if (homePage) {
      return homePage;
    }

    return new Response(
      'こよみは現在オフラインです。',
      {
        status: 503,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8'
        }
      }
    );
  }
}

async function staleWhileRevalidate(request) {
  const cachedResponse = await caches.match(request);

  const networkRequest = fetch(request).then(
    async response => {
      if (response && response.ok) {
        const cache = await caches.open(RUNTIME_CACHE);

        cache
          .put(request, response.clone())
          .catch(() => {});
      }

      return response;
    }
  );

  if (cachedResponse) {
    networkRequest.catch(() => {});
    return cachedResponse;
  }

  try {
    return await networkRequest;
  } catch (error) {
    return new Response(
      'オフラインのため、このデータを取得できません。',
      {
        status: 503,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8'
        }
      }
    );
  }
}

async function networkFirstLiveData(request) {
  try {
    const response = await fetch(request, { cache: 'no-store' });
    if (response && response.ok) {
      const cache = await caches.open(RUNTIME_CACHE);
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    return cached || new Response('観測データを取得できません。', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

function isApplicationCodeRequest(request) {
  const path = new URL(request.url).pathname;
  return path.endsWith('.js') || path.endsWith('.css');
}

function isThermalResearchDataRequest(request) {
  return new URL(request.url).pathname.endsWith('/data/world/earthquake-thermal-public-v1.json');
}

async function networkFirstApplicationCode(request) {
  try {
    const response = await fetch(request, { cache: 'no-store' });
    if (response && response.ok) {
      const cache = await caches.open(RUNTIME_CACHE);
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request, { ignoreSearch: true });
    return cached || new Response('オフラインのため、アプリの更新ファイルを取得できません。', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

self.addEventListener('fetch', event => {
  const { request } = event;

  if (
    request.method !== 'GET' ||
    !isSameOrigin(request)
  ) {
    return;
  }

  if (isHtmlRequest(request)) {
    event.respondWith(networkFirstHtml(request));
    return;
  }

  if (isMapCoreRequest(request)) {
    event.respondWith(cacheFirstMapCore(request));
    return;
  }

  if (isApplicationCodeRequest(request)) {
    event.respondWith(networkFirstApplicationCode(request));
    return;
  }

  if (isThermalResearchDataRequest(request)) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  if (new URL(request.url).pathname.endsWith('/data/financial/economic-calendar.json')) {
    event.respondWith(networkFirstLiveData(request));
    return;
  }

  if (/\/data\/world\/volcano-(?:observations|official-alerts)-v1\.json$/.test(new URL(request.url).pathname)) {
    event.respondWith(networkFirstLiveData(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});
