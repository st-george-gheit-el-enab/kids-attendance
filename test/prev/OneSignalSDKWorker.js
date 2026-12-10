// Home-screen badge: count pushes that arrive while the app is closed (the app resets the count when it opens).
self.addEventListener('push', function (e) {
  e.waitUntil((async function () {
    try {
      var c = await caches.open('att-badge');
      var r = await c.match('n');
      var n = r ? (parseInt(await r.text(), 10) || 0) : 0;
      n++;
      await c.put('n', new Response(String(n)));
      if (self.navigator && self.navigator.setAppBadge) await self.navigator.setAppBadge(n);
    } catch (err) {}
  })());
});
importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
