/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-957bde9c'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "d8c344708a237395504514092247b64f"
  }, {
    "url": "pwa-512x512.png",
    "revision": "7cfee26a44544ae348e7262446d15789"
  }, {
    "url": "pwa-192x192.png",
    "revision": "49bfbb394f0fe8f80bebcc6a5ef38d8d"
  }, {
    "url": "index.html",
    "revision": "fe153f29d30168d9dadeec622284675c"
  }, {
    "url": "icon.svg",
    "revision": "6f5862cda0c04b3401bf6aae096cb7dd"
  }, {
    "url": "favicon.ico",
    "revision": "e62e0fbd29846e723166012e1bc83ee3"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "f5cc9cb2ad304274fce00cb1d37e117f"
  }, {
    "url": "apple-touch-icon-precomposed.png",
    "revision": "f5cc9cb2ad304274fce00cb1d37e117f"
  }, {
    "url": "src/assets/images/hero_farmland_dawn_1795261297830.jpg",
    "revision": "b948d5bf6dd1bb958e5f0bf19cc9c332"
  }, {
    "url": "src/assets/images/crop_tomato_field_1795261298066.jpg",
    "revision": "f595ad8f3022933c0143a6659fead7f5"
  }, {
    "url": "src/assets/images/crop_rice_leaf_sample_1795261298022.jpg",
    "revision": "055e590cf70fdc829a0ac0578a2943ce"
  }, {
    "url": "src/assets/images/crop_potato_harvest_1795261297721.jpg",
    "revision": "eb2f1a929ff2d43eb288e6c96b01c89a"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/rolldown-runtime-WkwZ5CU-.js",
    "revision": null
  }, {
    "url": "assets/react-vendor-ybJ1K_iO.js",
    "revision": null
  }, {
    "url": "assets/qr-engine-CXHAcuVq.js",
    "revision": null
  }, {
    "url": "assets/lucide-icons-BShIhC7x.js",
    "revision": null
  }, {
    "url": "assets/index-p18_k3y5.js",
    "revision": null
  }, {
    "url": "assets/index-BE1ziUbu.css",
    "revision": null
  }, {
    "url": "assets/hero_farmland_dawn_1795261297830-Bl3SH4kv.jpg",
    "revision": null
  }, {
    "url": "assets/firebase-vendor-tDdyky70.js",
    "revision": null
  }, {
    "url": "assets/crop_tomato_field_1795261298066-B62ZBEbM.jpg",
    "revision": null
  }, {
    "url": "assets/crop_rice_leaf_sample_1795261298022-zaEKdh4-.jpg",
    "revision": null
  }, {
    "url": "assets/crop_potato_harvest_1795261297721-BkBA18R6.jpg",
    "revision": null
  }, {
    "url": "assets/catalog-data-DC-VLUQe.js",
    "revision": null
  }, {
    "url": "assets/YieldAndPestIntelligenceSection-CJYVhKMe.js",
    "revision": null
  }, {
    "url": "assets/OfflineSyncDrawer-CwrI2lZN.js",
    "revision": null
  }, {
    "url": "assets/FarmerProfileSection-Cp61JlWK.js",
    "revision": null
  }, {
    "url": "assets/DiseaseScannerSection-2cHCp3sH.js",
    "revision": null
  }, {
    "url": "assets/CropTipsSection-DiTHSVZQ.js",
    "revision": null
  }, {
    "url": "assets/CropCalendarSection-CUrLnsZ4.js",
    "revision": null
  }, {
    "url": "assets/AgroServiceHubSection-B1M9RN6C.js",
    "revision": null
  }, {
    "url": "apple-touch-icon-precomposed.png",
    "revision": "f5cc9cb2ad304274fce00cb1d37e117f"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "f5cc9cb2ad304274fce00cb1d37e117f"
  }, {
    "url": "favicon.ico",
    "revision": "e62e0fbd29846e723166012e1bc83ee3"
  }, {
    "url": "icon.svg",
    "revision": "6f5862cda0c04b3401bf6aae096cb7dd"
  }, {
    "url": "pwa-192x192.png",
    "revision": "49bfbb394f0fe8f80bebcc6a5ef38d8d"
  }, {
    "url": "pwa-512x512.png",
    "revision": "7cfee26a44544ae348e7262446d15789"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "d8c344708a237395504514092247b64f"
  }, {
    "url": "robots.txt",
    "revision": "e0c0a2e756a19b54a2d4de5aa7850fab"
  }, {
    "url": "manifest.webmanifest",
    "revision": "3da17a0731e0c44ddb63831b2ef35c02"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/\/api\//, /^\/_vercel\//, /^\/assets\//, /\/[^/?]+\.[^/]+$/]
  }));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/api\.open-meteo\.com\/.*/i, new workbox.NetworkFirst({
    "cacheName": "weather-api-cache",
    "networkTimeoutSeconds": 4,
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 20,
      maxAgeSeconds: 43200
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/air-quality-api\.open-meteo\.com\/.*/i, new workbox.NetworkFirst({
    "cacheName": "aqi-api-cache",
    "networkTimeoutSeconds": 4,
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 20,
      maxAgeSeconds: 43200
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^\/_vercel\/.*/i, new workbox.NetworkOnly(), 'GET');

}));
