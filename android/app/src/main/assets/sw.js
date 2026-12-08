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
define(['./workbox-f1065c73'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "52d88832834e9c00f8cbc75ca6802226"
  }, {
    "url": "pwa-512x512.png",
    "revision": "d421ed6c55657506bd6f32fdd1c4e2ae"
  }, {
    "url": "pwa-192x192.png",
    "revision": "d1290f3a792ea93e66a3a2baf4367a18"
  }, {
    "url": "index.html",
    "revision": "61b5d3954cb8fae3530e64c8f90ed160"
  }, {
    "url": "icon.svg",
    "revision": "e7002aa7adc58c1f151f2501298cc8fd"
  }, {
    "url": "favicon-32x32.png",
    "revision": "aab4a907589f8761e2b9cbc7c6f9972d"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "541b51a156340acbbf41cc2f716eccb7"
  }, {
    "url": "src/assets/images/gleeful_world_icon_1796497137537.jpg",
    "revision": "7cde693b00ef6916498af875979a3e04"
  }, {
    "url": "assets/index-BRQ-9Z7G.js",
    "revision": null
  }, {
    "url": "assets/index-BNKK6IhH.css",
    "revision": null
  }, {
    "url": "assets/aistudio/file_00000000017881fa9aef3abb090b91d7-3000x3000_42982025.jpg",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "541b51a156340acbbf41cc2f716eccb7"
  }, {
    "url": "favicon-32x32.png",
    "revision": "aab4a907589f8761e2b9cbc7c6f9972d"
  }, {
    "url": "icon.svg",
    "revision": "e7002aa7adc58c1f151f2501298cc8fd"
  }, {
    "url": "pwa-192x192.png",
    "revision": "d1290f3a792ea93e66a3a2baf4367a18"
  }, {
    "url": "pwa-512x512.png",
    "revision": "d421ed6c55657506bd6f32fdd1c4e2ae"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "52d88832834e9c00f8cbc75ca6802226"
  }, {
    "url": "manifest.webmanifest",
    "revision": "04406cdf45fc5fbf1706f77e8ed5970e"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.StaleWhileRevalidate({
    "cacheName": "google-fonts-stylesheets",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-webfonts",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 30,
      maxAgeSeconds: 31536000
    })]
  }), 'GET');

}));
