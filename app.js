/**
 * A/B test: Pro+ "Recommended" + white CTA (B) vs. plain Pro+ (A)
 * Data collection: set DATA_ENDPOINT to your server (Google Apps Script, Formspree, etc.)
 * If empty, events are only logged to the browser console.
 */

(function () {
  "use strict";

  /** @type {string} POST URL that accepts JSON (e.g. Google Apps Script doPost). Leave empty to skip network. */
  var DATA_ENDPOINT = "";

  /** Optional: Google Analytics 4 Measurement ID, e.g. "G-XXXXXXXXXX". Leave empty to skip. */
  var GA4_MEASUREMENT_ID = "";

  var STORAGE_KEY = "pricing_ab_variant_v1";

  function getOrAssignVariant() {
    try {
      var params = new URLSearchParams(window.location.search);
      if (params.get("reset") === "1") {
        sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch (e0) {}
    try {
      var stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored === "A" || stored === "B") return stored;
    } catch (e) {}
    var v = Math.random() < 0.5 ? "A" : "B";
    try {
      sessionStorage.setItem(STORAGE_KEY, v);
    } catch (e2) {}
    return v;
  }

  function logEvent(name, payload) {
    var row = Object.assign(
      {
        event: name,
        ts: new Date().toISOString(),
        variant: document.body.getAttribute("data-ab-variant") || "",
        path: typeof location !== "undefined" ? location.pathname : "",
      },
      payload || {}
    );
    console.log("[AB]", row);

    if (typeof gtag === "function" && GA4_MEASUREMENT_ID) {
      gtag("event", name, {
        ab_variant: row.variant,
        custom_parameter_plan: payload && payload.plan ? payload.plan : undefined,
      });
    }

    if (!DATA_ENDPOINT || typeof fetch === "undefined") return;

    var body = JSON.stringify(row);
    if (navigator.sendBeacon) {
      var ok = navigator.sendBeacon(
        DATA_ENDPOINT,
        new Blob([body], { type: "application/json" })
      );
      if (ok) return;
    }
    fetch(DATA_ENDPOINT, {
      method: "POST",
      mode: "cors",
      headers: { "Content-Type": "application/json" },
      body: body,
      keepalive: true,
    }).catch(function () {});
  }

  function init() {
    var variant = getOrAssignVariant();
    document.body.setAttribute("data-ab-variant", variant);

    logEvent("page_view", { billing: getBillingMode() });

    var monthlyBtn = document.getElementById("billing-monthly");
    var yearlyBtn = document.getElementById("billing-yearly");
    if (monthlyBtn && yearlyBtn) {
      function setBilling(isYearly) {
        monthlyBtn.setAttribute("aria-pressed", !isYearly ? "true" : "false");
        yearlyBtn.setAttribute("aria-pressed", isYearly ? "true" : "false");
        document.body.setAttribute("data-billing", isYearly ? "yearly" : "monthly");
        updatePricesDisplay();
        logEvent("billing_toggle", { billing: getBillingMode() });
      }
      monthlyBtn.addEventListener("click", function () {
        setBilling(false);
      });
      yearlyBtn.addEventListener("click", function () {
        setBilling(true);
      });
    }

    document.querySelectorAll("[data-track-cta]").forEach(function (el) {
      el.addEventListener("click", function () {
        logEvent("cta_click", {
          plan: el.getAttribute("data-plan") || "",
          label: el.getAttribute("data-track-cta") || el.textContent.trim(),
          billing: getBillingMode(),
        });
      });
    });
  }

  function getBillingMode() {
    return document.body.getAttribute("data-billing") === "yearly"
      ? "yearly"
      : "monthly";
  }

  function updatePricesDisplay() {
    var yearly = getBillingMode() === "yearly";
    document.querySelectorAll("[data-price-monthly]").forEach(function (node) {
      var m = node.getAttribute("data-price-monthly");
      var y = node.getAttribute("data-price-yearly");
      if (yearly && y) node.textContent = y;
      else if (m) node.textContent = m;
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
