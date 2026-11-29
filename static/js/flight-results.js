(function () {
  "use strict";

  var root = document.getElementById("frResults");
  if (!root) { return; }

  var apiUrl = root.dataset.apiUrl + window.location.search;


  var filtersEl = document.getElementById("frFilters");

  /* ---- Mobile / tablet filter sheet (SnappTrip-style) ---- */
  function isMobileFilters() {
    return window.matchMedia("(max-width: 1023.98px)").matches;
  }

  function ensureMobileFilterChrome() {
    var layout = document.querySelector(".fr-layout");
    if (!layout) return;

    var bar = document.getElementById("frsMobileBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "frsMobileBar";
      bar.className = "frs-mobile-bar";
      bar.hidden = true;
      bar.innerHTML =
        '<button type="button" class="frs-chip-btn" id="frsOpenFilters" data-chip="all">' +
        '<i class="fa-solid fa-sliders" aria-hidden="true"></i> Filters</button>' +
        '<button type="button" class="frs-chip-btn" id="frsOpenSort">' +
        '<i class="fa-solid fa-arrow-down-short-wide" aria-hidden="true"></i> Sort</button>' +
        '<button type="button" class="frs-chip-btn" data-chip="duration">Duration</button>' +
        '<button type="button" class="frs-chip-btn" data-chip="price">Price</button>' +
        '<button type="button" class="frs-chip-btn" data-chip="airline">Airline</button>' +
        '<button type="button" class="frs-chip-btn" data-chip="cabin">Cabin</button>' +
        '<button type="button" class="frs-chip-btn" data-chip="stops">Stops</button>' +
        '<button type="button" class="frs-chip-btn" data-chip="baggage">Baggage</button>';
      var toolbar = document.getElementById("frToolbar");
      if (toolbar && toolbar.parentNode) {
        toolbar.parentNode.insertBefore(bar, toolbar);
      } else {
        layout.insertBefore(bar, layout.firstChild);
      }
    }


    // Tablet bar: Filters + Sort left, count right (single row)
    var tbar = document.getElementById("frsTabletBar");
    if (!tbar) {
      tbar = document.createElement("div");
      tbar.id = "frsTabletBar";
      tbar.className = "frs-tablet-bar";
      tbar.hidden = true;
      tbar.innerHTML =
        '<div class="frs-tablet-bar-left">' +
          '<button type="button" class="frs-chip-btn" id="frsTabletFilters">' +
            '<i class="fa-solid fa-sliders" aria-hidden="true"></i> Filters</button>' +
          '<button type="button" class="frs-chip-btn" id="frsTabletSort">' +
            '<i class="fa-solid fa-arrow-down-short-wide" aria-hidden="true"></i> Sort</button>' +
        '</div>' +
        '<div class="frs-tablet-count" id="frsTabletCount"></div>';
      var toolbar0 = document.getElementById("frToolbar");
      if (toolbar0 && toolbar0.parentNode) {
        toolbar0.parentNode.insertBefore(tbar, toolbar0);
      } else if (bar && bar.parentNode) {
        bar.parentNode.insertBefore(tbar, bar.nextSibling);
      }
      tbar.querySelector("#frsTabletFilters").addEventListener("click", function () {
        if (window.__frOpenFiltersSheet) window.__frOpenFiltersSheet(null);
      });
      tbar.querySelector("#frsTabletSort").addEventListener("click", function () {
        var sortBtn = document.getElementById("frsOpenSort");
        if (sortBtn) sortBtn.click();
        else if (window.__frOpenFiltersSheet) {
          // fallback open sort sheet via chrome
          var s = document.getElementById("frsOpenSort");
          if (s) s.click();
        }
      });
    }

    // Results count row under chips
    var countRow = document.getElementById("frsMobileCount");
    if (!countRow) {
      countRow = document.createElement("div");
      countRow.id = "frsMobileCount";
      countRow.className = "frs-mobile-count";
      countRow.hidden = true;
      bar.parentNode.insertBefore(countRow, bar.nextSibling);
    }

    // Sort sheet (options live here on mobile)
    var sortSheet = document.getElementById("frsSortSheet");
    if (!sortSheet) {
      sortSheet = document.createElement("div");
      sortSheet.id = "frsSortSheet";
      sortSheet.className = "frs-sort-sheet";
      sortSheet.hidden = true;
      sortSheet.innerHTML =
        '<div class="frs-sort-sheet-head">' +
        "<h3>Sort by</h3>" +
        '<button type="button" class="frs-filters-close" id="frsSortClose" aria-label="Close">&times;</button>' +
        "</div>" +
        '<div class="frs-sort-sheet-body" id="frsSortSheetBody"></div>';
      document.body.appendChild(sortSheet);
    }

    var backdrop = document.getElementById("frsFilterBackdrop");
    if (!backdrop) {
      backdrop = document.createElement("button");
      backdrop.type = "button";
      backdrop.id = "frsFilterBackdrop";
      backdrop.className = "frs-filter-backdrop";
      backdrop.setAttribute("aria-label", "Close");
      backdrop.hidden = true;
      document.body.appendChild(backdrop);
    }

    function openFiltersSheet(scrollKey) {
      if (!filtersEl) return;

      // Do NOT call syncMobileFilterVisibility here — it re-hides the sheet on mobile.

      filtersEl.hidden = false;
      filtersEl.removeAttribute("hidden");
      filtersEl.style.display = "block";
      filtersEl.style.visibility = "visible";
      filtersEl.style.pointerEvents = "auto";

      if (!filtersEl.querySelector(".frs-filters-header")) {
        var head = document.createElement("div");
        head.className = "frs-filters-header";
        head.innerHTML =
          "<h3>Filters</h3>" +
          '<button type="button" class="frs-filters-close" aria-label="Close">&times;</button>';
        filtersEl.insertBefore(head, filtersEl.firstChild);
        head.querySelector(".frs-filters-close").addEventListener("click", closeAllSheets);
      }
      if (!filtersEl.querySelector(".frs-filters-actions")) {
        var acts = document.createElement("div");
        acts.className = "frs-filters-actions";
        acts.innerHTML =
          '<button type="button" class="frs-clear-btn" id="frsClearFilters">Clear</button>' +
          '<button type="button" class="frs-apply-btn" id="frsApplyFilters">Show results</button>';
        filtersEl.appendChild(acts);
        acts.querySelector("#frsApplyFilters").addEventListener("click", closeAllSheets);
        acts.querySelector("#frsClearFilters").addEventListener("click", function () {
          filtersEl.querySelectorAll("input[type=checkbox]").forEach(function (c) {
            c.checked = true;
            c.dispatchEvent(new Event("change", { bubbles: true }));
          });
        });
      }

      closeSortSheet(true);
      requestAnimationFrame(function () {
        filtersEl.classList.add("is-open");
      });
      backdrop.hidden = false;
      backdrop.removeAttribute("hidden");
      document.body.style.overflow = "hidden";

      if (scrollKey) {
        setTimeout(function () {
          var target =
            filtersEl.querySelector('[data-range-group="' + scrollKey + '"]') ||
            filtersEl.querySelector('.frs-filter-group[data-group="' + scrollKey + '"]');
          if (!target) {
            var map = {
              duration: "Duration",
              price: "Price",
              airline: "Airline",
              cabin: "Cabin",
              stops: "Stops",
              baggage: "Baggage"
            };
            filtersEl.querySelectorAll(".frs-filter-group").forEach(function (g) {
              var t = ((g.querySelector(".frs-filter-title") || {}).textContent || "").trim();
              if (map[scrollKey] && t.indexOf(map[scrollKey]) === 0) target = g;
            });
          }
          if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      } else {
        filtersEl.scrollTop = 0;
      }
    }

    function closeFiltersSheet() {
      if (!filtersEl) return;
      filtersEl.classList.remove("is-open");
      if (isMobileFilters()) {
        setTimeout(function () {
          if (filtersEl && !filtersEl.classList.contains("is-open")) {
            filtersEl.hidden = true;
            filtersEl.style.display = "";
            filtersEl.style.visibility = "";
            filtersEl.style.pointerEvents = "";
          }
        }, 280);
      } else {
        filtersEl.hidden = false;
        filtersEl.style.display = "";
        filtersEl.style.visibility = "";
        filtersEl.style.pointerEvents = "";
      }
    }

    function openSortSheet() {
      // Copy sort buttons into sheet
      var body = document.getElementById("frsSortSheetBody");
      var line = document.getElementById("frSortLine");
      if (body && line) {
        body.innerHTML = "";
        line.querySelectorAll(".fr-sort-btn").forEach(function (btn) {
          var b = btn.cloneNode(true);
          b.addEventListener("click", function () {
            btn.click();
            closeAllSheets();
          });
          body.appendChild(b);
        });
      }
      closeFiltersSheet();
      sortSheet.hidden = false;
      sortSheet.classList.add("is-open");
      backdrop.hidden = false;
      document.body.style.overflow = "hidden";
    }

    function closeSortSheet(skipBackdrop) {
      sortSheet.classList.remove("is-open");
      sortSheet.hidden = true;
      if (!skipBackdrop) {
        // only clear backdrop if filters not open
        if (!filtersEl || !filtersEl.classList.contains("is-open")) {
          backdrop.hidden = true;
          document.body.style.overflow = "";
        }
      }
    }

    function closeAllSheets() {
      closeFiltersSheet();
      closeSortSheet(true);
      backdrop.hidden = true;
      document.body.style.overflow = "";
    }

    // Bind chips once
    if (!bar.__bound) {
      bar.__bound = true;
      bar.addEventListener("click", function (e) {
        var chip = e.target.closest(".frs-chip-btn");
        if (!chip) return;
        if (chip.id === "frsOpenSort") {
          openSortSheet();
          return;
        }
        var key = chip.getAttribute("data-chip");
        if (key === "all" || chip.id === "frsOpenFilters") {
          openFiltersSheet(null);
        } else if (key) {
          openFiltersSheet(key);
        }
      });
    }
    if (backdrop && !backdrop.__bound) {
      backdrop.__bound = true;
      backdrop.addEventListener("click", closeAllSheets);
    }
    var sortClose = document.getElementById("frsSortClose");
    if (sortClose && !sortClose.__bound) {
      sortClose.__bound = true;
      sortClose.addEventListener("click", closeAllSheets);
    }

    window.__frOpenFiltersSheet = openFiltersSheet;
    window.__frCloseFiltersSheet = closeAllSheets;
    window.__frUpdateMobileCount = function (n) {
      var origin = "";
      var dest = "";
      try {
        var q = new URLSearchParams(window.location.search);
        origin = q.get("origin") || "";
        dest = q.get("destination") || "";
      } catch (e) {}
      if (state && state.params) {
        origin = state.params.origin || origin;
        dest = state.params.destination || dest;
      }
      var route = "";
      if (origin && dest) {
        route = " · " + origin + " to " + dest;
      }
      var text = n + (n === 1 ? " flight" : " flights") + route;

      var el = document.getElementById("frsMobileCount");
      if (el) {
        if (window.matchMedia("(max-width: 767.98px)").matches) {
          el.hidden = false;
          el.textContent = text;
        } else {
          el.hidden = true;
        }
      }
      var tcount = document.getElementById("frsTabletCount");
      if (tcount) tcount.textContent = text;

      var dcount = document.getElementById("frToolbarCount");
      if (dcount) dcount.textContent = text;
    };
  }

  function syncMobileFilterVisibility() {
    ensureMobileFilterChrome();
    var bar = document.getElementById("frsMobileBar");
    var countRow = document.getElementById("frsMobileCount");
    var backdrop = document.getElementById("frsFilterBackdrop");
    var sortSheet = document.getElementById("frsSortSheet");
    var toolbar = document.getElementById("frToolbar");

    var isTablet = window.matchMedia("(min-width: 768px) and (max-width: 1023.98px)").matches;
    var isPhone = window.matchMedia("(max-width: 767.98px)").matches;
    var tbar = document.getElementById("frsTabletBar");

    if (isMobileFilters()) {
      if (bar) bar.hidden = !isPhone; // phone only multi-chip bar
      if (tbar) tbar.hidden = !isTablet;
      if (countRow) countRow.hidden = !isPhone;
      if (toolbar) toolbar.classList.add("fr-toolbar--desktop-only");
      if (filtersEl && !filtersEl.classList.contains("is-open")) {
        filtersEl.hidden = true;
      }
    } else {
      // DESKTOP: restore everything
      if (bar) bar.hidden = true;
      if (tbar) tbar.hidden = true;
      if (countRow) countRow.hidden = true;
      if (backdrop) backdrop.hidden = true;
      if (sortSheet) {
        sortSheet.hidden = true;
        sortSheet.classList.remove("is-open");
      }
      document.body.style.overflow = "";
      if (toolbar) toolbar.classList.remove("fr-toolbar--desktop-only");
      if (filtersEl) {
        filtersEl.classList.remove("is-open");
        // Only show if it has content
        if (filtersEl.innerHTML.trim()) {
          filtersEl.hidden = false;
        }
      }
    }
  }

  window.addEventListener("resize", syncMobileFilterVisibility);


  var toolbarEl = document.getElementById("frToolbar");
  // Do NOT wrap toolbar children — keep Sort on the left and results title on the right.
  // (Older code moved everything into .fr-toolbar-left and broke the layout.)

  var sortLine = document.getElementById("frSortLine");
  var dateStripEl = document.getElementById("frsDateStrip");
  var dateTrackEl = document.getElementById("frsDateTrack");

  // All flights for the current search, plus the current filter/sort choices.
  var state = {
    flights: [],
    totalOffers: 0,
    sort: "price",
    filters: null,
    params: null
  };

  // Date-strip state: which 7-day window is showing, and cached prices.
  var stripAnchor = null;
  var priceCache = {};

  // ---------- small helpers ----------

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatPrice(amount, currency) {
    var number = Number(amount);

    if (isNaN(number)) {
      return esc(amount) + " " + esc(currency);
    }

    try {
      return new Intl.NumberFormat("en-GB", {
        style: "currency",
        currency: currency
      }).format(number);
    } catch (e) {
      return number.toFixed(2) + " " + esc(currency);
    }
  }

  function formatDay(isoDate) {
    var d = new Date(isoDate + "T00:00:00");

    if (isNaN(d)) {
      return isoDate;
    }

    return d.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short"
    });
  }

  function dayOffset(fromDate, toDate) {
    var ms = new Date(toDate) - new Date(fromDate);

    return isNaN(ms)
      ? 0
      : Math.round(ms / 86400000);
  }

  function safeLogo(url) {
    return typeof url === "string" &&
      url.indexOf("https://") === 0
      ? url
      : "";
  }

  function showMessage(html, extraClass) {
    root.innerHTML =
      '<div class="fr-message ' +
      (extraClass || "") +
      '">' +
      html +
      "</div>";

    if (toolbarEl) {
      toolbarEl.hidden = true;
    }

    if (dateStripEl) {
      dateStripEl.hidden = true;
    }

    if (filtersEl) {
      filtersEl.hidden = true;
      filtersEl.innerHTML = "";
    }
  }

  function totalDurationMinutes(f) {
    return f.slices.reduce(function (sum, s) {
      return sum + (s.duration_minutes || 0);
    }, 0);
  }

  function stopsCategory(f) {
    var maxStops = Math.max.apply(
      null,
      f.slices.map(function (s) {
        return s.stops;
      })
    );

    if (maxStops === 0) {
      return "Nonstop";
    }

    if (maxStops === 1) {
      return "1 stop";
    }

    return "2+ stops";
  }

  /*
   * مقدار بار (کیلوگرم)
   *
   * اول مقدار واقعی API بررسی می‌شود.
   * اگر API مقدار بار نداشته باشد، fallback فعلی پروژه حفظ می‌شود.
   */
  function baggageKg(f) {
    if (
      f.baggage_kg != null &&
      !isNaN(Number(f.baggage_kg))
    ) {
      return Number(f.baggage_kg);
    }

    if (
      f.baggage &&
      f.baggage.kg != null &&
      !isNaN(Number(f.baggage.kg))
    ) {
      return Number(f.baggage.kg);
    }

    var seed = String(
      f.id ||
      (f.airline && f.airline.name) ||
      "x"
    );

    var hash = 0;

    for (var i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) | 0;
    }

    var options = [23, 30, 32, 40, 45, 50];

    return options[Math.abs(hash) % options.length];
  }

  function baggageCategory(f) {
    return baggageKg(f) > 40
      ? "Over 40 kg"
      : "20–40 kg";
  }

  function firstDepartureKey(f) {
    var d = f.slices[0].departure;

    return (d.date || "") +
      "T" +
      (d.time || "");
  }

  // ---------- one direction (a row inside the card) ----------

  function renderSlice(slice, airline, isRound, flight) {

    var offset = dayOffset(
      slice.departure.date,
      slice.arrival.date
    );

    var logo = safeLogo(airline.logo);

    var stopsText = "Direct";
    var stopsClass = "fr-stops fr-stops--direct";

    if (slice.stops > 0) {

      var via = slice.segments
        .slice(0, -1)
        .map(function (s) {
          return s.to;
        })
        .join(", ");

      stopsText =
        slice.stops +
        (slice.stops === 1 ? " stop" : " stops") +
        (via ? " · " + esc(via) : "");

      stopsClass = "fr-stops";
    }

    /*
     * مقدار بار از همان baggageKg(f) اصلی پروژه گرفته می‌شود.
     * به این ترتیب فیلتر Baggage و مقدار نمایش داده شده در کارت
     * دقیقاً از یک منبع استفاده می‌کنند.
     */
    var baggageHtml =
      '<div class="fr-baggage">' +
        '<i class="fa-solid fa-suitcase" aria-hidden="true"></i>' +
        '<span>' +
          esc(baggageKg(flight)) +
          ' kg' +
        '</span>' +
      '</div>';

    var label = "";

    if (isRound) {
      label =
        '<div class="fr-slice-label">' +
          (
            slice.direction === "return"
              ? "Return"
              : "Outbound"
          ) +
          " · " +
          esc(formatDay(slice.departure.date)) +
        "</div>";
    }

    return (

      '<div class="fr-slice">' +

        label +

        '<div class="fr-main-row">' +

          '<div class="fr-airline">' +

            (
              logo
                ? '<img class="fr-logo" src="' +
                  esc(logo) +
                  '" alt="">'
                : ''
            ) +

            '<div>' +

              '<div class="fr-airline-name">' +
                esc(airline.name) +
              '</div>' +

              '<div class="fr-flightno">' +
                esc(slice.flight_number) +
              '</div>' +

              baggageHtml +

            '</div>' +

          '</div>' +

          '<div class="fr-route">' +

            '<div class="fr-point">' +

              '<div class="fr-time">' +
                esc(slice.departure.time) +
              '</div>' +

              '<div class="fr-code">' +
                esc(slice.departure.airport) +
                ' · ' +
                esc(slice.departure.city) +
              '</div>' +

            '</div>' +

            '<div class="fr-line">' +

              '<div>' +
                esc(slice.duration_text) +
              '</div>' +

              '<div class="fr-track"></div>' +

              '<div class="' +
                stopsClass +
              '">' +
                stopsText +
              '</div>' +

            '</div>' +

            '<div class="fr-point">' +

              '<div class="fr-time">' +
                esc(slice.arrival.time) +

                (
                  offset > 0
                    ? '<sup>+' + offset + '</sup>'
                    : ''
                ) +

              '</div>' +

              '<div class="fr-code">' +
                esc(slice.arrival.airport) +
                ' · ' +
                esc(slice.arrival.city) +
              '</div>' +

            '</div>' +

          '</div>' +

        '</div>' +

      '</div>'
    );
  }

  // ---------- one flight card ----------

  function renderCard(f) {

    var isRound = f.slices.length > 1;

    var rows = f.slices
      .map(function (slice) {
        return renderSlice(
          slice,
          f.airline,
          isRound,
          f
        );
      })
      .join("");

    // tags (Economy و ... با رنگ نارنجی)
    var chips = "";

    if (f.cabin) {
      chips +=
        '<span class="fr-chip fr-chip--tag">' +
          esc(f.cabin) +
        '</span>';
    }

    var aircraft =
      f.slices[0] &&
      f.slices[0].aircraft;

    if (aircraft) {
      chips +=
        '<span class="fr-chip fr-chip--tag">' +
          esc(aircraft) +
        '</span>';
    }

    if (f.flight_type) {
      chips +=
        '<span class="fr-chip fr-chip--tag">' +
          esc(f.flight_type) +
        '</span>';
    }

    var chipsRow =
      chips
        ? '<div class="fr-chips-row">' +
          chips +
          '</div>'
        : '';

    // seats
    var seatsHtml = "";

    if (f.seats_left != null) {
      seatsHtml =
        '<div class="fr-seats">' +
          esc(f.seats_left) +
          ' seats left' +
        '</div>';
    }

    return (

      '<article class="fr-card">' +

        '<div class="fr-left">' +

          chipsRow +

          '<div class="fr-slices">' +
            rows +
          '</div>' +

        '</div>' +

        '<div class="fr-price-col">' +

          '<div class="fr-price">' +
            formatPrice(
              f.price.amount,
              f.price.currency
            ) +
          '</div>' +

          '<div class="fr-price-note">' +
            (
              isRound
                ? 'Total · round trip'
                : 'Total price'
            ) +
          '</div>' +

          '<button type="button" ' +
            'class="fr-select-btn" ' +
            'data-offer-id="' +
            esc(f.id) +
          '">' +
            'Select flight' +
          '</button>' +

          seatsHtml +

        '</div>' +

      '</article>'
    );
  }

  // ---------- filters sidebar ----------

  function computeBounds(flights) {

    var prices = flights
      .map(function (f) {
        return Number(f.price.amount);
      })
      .filter(function (n) {
        return !isNaN(n);
      });

    var durations =
      flights.map(totalDurationMinutes);

    var airlineCounts = {};
    var cabinCounts = {};
    var stopsCounts = {};
    var baggageCounts = {};

    flights.forEach(function (f) {

      airlineCounts[f.airline.name] =
        (airlineCounts[f.airline.name] || 0) + 1;

      if (f.cabin) {
        cabinCounts[f.cabin] =
          (cabinCounts[f.cabin] || 0) + 1;
      }

      var cat = stopsCategory(f);

      stopsCounts[cat] =
        (stopsCounts[cat] || 0) + 1;

      var bag = baggageCategory(f);

      baggageCounts[bag] =
        (baggageCounts[bag] || 0) + 1;
    });

    // Fixed order: Nonstop → 1 stop → 2+ stops
    var stopsOptions =
      ["Nonstop", "1 stop", "2+ stops"]
      .filter(function (s) {
        return stopsCounts[s];
      });

    var baggageOptions =
      ["20–40 kg", "Over 40 kg"]
      .filter(function (s) {
        return baggageCounts[s];
      });

    return {

      priceMin:
        prices.length
          ? Math.floor(Math.min.apply(null, prices))
          : 0,

      priceMax:
        prices.length
          ? Math.ceil(Math.max.apply(null, prices))
          : 0,

      durationMin:
        durations.length
          ? Math.min.apply(null, durations)
          : 0,

      durationMax:
        durations.length
          ? Math.max.apply(null, durations)
          : 0,

      airlines:
        Object.keys(airlineCounts).sort(),

      airlineCounts:
        airlineCounts,

      cabins:
        Object.keys(cabinCounts).sort(),

      cabinCounts:
        cabinCounts,

      stops:
        stopsOptions,

      stopsCounts:
        stopsCounts,

      baggages:
        baggageOptions,

      baggageCounts:
        baggageCounts
    };
  }

  function formatDurationLabel(minutes) {

    var h = Math.floor(minutes / 60);
    var m = minutes % 60;

    return h + "h" +
      (m ? " " + m + "m" : "");
  }

  // ========== IMPROVED RANGE + FILTERS (Desktop) ==========

  function rangeRow(key, title, min, max, caption) {
    var safeMax = max > min ? max : min + 1;
    var captionHtml = caption
      ? '<div class="frs-section-caption">' + esc(caption) + "</div>"
      : "";

    return (
      '<div class="frs-section is-open" data-section="' + key + '" data-range-group="' + key + '">' +
        '<button type="button" class="frs-section-header" aria-expanded="true">' +
          '<span class="frs-section-title">' +
            esc(title) +
            '<span class="frs-section-dot" aria-hidden="true"></span>' +
          "</span>" +
          '<svg class="frs-section-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">' +
            '<path d="M6 9l6 6 6-6"/>' +
          "</svg>" +
        "</button>" +
        '<div class="frs-section-body-wrapper">' +
          '<div class="frs-section-body">' +
            captionHtml +
            '<div class="frs-range">' +
              '<div class="frs-range-track">' +
                '<div class="frs-range-highlight" data-range-highlight="' + key + '"></div>' +
                '<input type="range" class="frs-range-input" data-range-input="' + key + 'Min" ' +
                  'min="' + min + '" max="' + safeMax + '" value="' + min + '" step="1">' +
                '<input type="range" class="frs-range-input" data-range-input="' + key + 'Max" ' +
                  'min="' + min + '" max="' + safeMax + '" value="' + safeMax + '" step="1">' +
              "</div>" +
              '<div class="frs-range-labels">' +
                '<output data-range-label="' + key + 'Min"></output>' +
                '<output data-range-label="' + key + 'Max"></output>' +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function checkboxGroup(key, title, options, counts) {
    if (!options || options.length < 1) return "";

    var rows = options
      .map(function (opt) {
        var id = "frsChk_" + key + "_" + String(opt).replace(/[^a-z0-9]/gi, "");
        var count = counts[opt] || 0;
        var disabled = count === 0 ? " is-disabled" : "";
        return (
          '<label class="frs-checkbox-row' + disabled + '" for="' + id + '">' +
            '<input type="checkbox" id="' + id + '" data-check-group="' + key + '" value="' + esc(opt) + '" checked>' +
            '<span class="frs-checkbox-label">' + esc(opt) + "</span>" +
            '<span class="frs-checkbox-count">' + count + "</span>" +
          "</label>"
        );
      })
      .join("");

    return (
      '<div class="frs-section is-open" data-section="' + key + '" data-group="' + key + '">' +
        '<button type="button" class="frs-section-header" aria-expanded="true">' +
          '<span class="frs-section-title">' +
            esc(title) +
            '<span class="frs-section-dot" aria-hidden="true"></span>' +
          "</span>" +
          '<svg class="frs-section-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">' +
            '<path d="M6 9l6 6 6-6"/>' +
          "</svg>" +
        "</button>" +
        '<div class="frs-section-body-wrapper">' +
          '<div class="frs-section-body">' +
            rows +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function wireRange(key, min, max, formatter) {
    var group = filtersEl.querySelector('[data-range-group="' + key + '"]');
    if (!group) return;

    var minInput = group.querySelector('[data-range-input="' + key + 'Min"]');
    var maxInput = group.querySelector('[data-range-input="' + key + 'Max"]');
    var minLabel = group.querySelector('[data-range-label="' + key + 'Min"]');
    var maxLabel = group.querySelector('[data-range-label="' + key + 'Max"]');
    var highlight = group.querySelector('[data-range-highlight="' + key + '"]');

    var debounceTimer = null;

    function refresh() {
      var lo = Math.min(Number(minInput.value), Number(maxInput.value));
      var hi = Math.max(Number(minInput.value), Number(maxInput.value));

      // Prevent crossing
      if (Number(minInput.value) > Number(maxInput.value)) {
        if (document.activeElement === minInput) {
          maxInput.value = minInput.value;
        } else {
          minInput.value = maxInput.value;
        }
        lo = hi = Number(minInput.value);
      }

      minLabel.textContent = formatter(lo);
      maxLabel.textContent = formatter(hi);

      var pctLo = max > min ? ((lo - min) / (max - min)) * 100 : 0;
      var pctHi = max > min ? ((hi - min) / (max - min)) * 100 : 100;

      highlight.style.left = pctLo + "%";
      highlight.style.right = (100 - pctHi) + "%";

      if (key === "duration") {
        state.filters.durationMin = lo;
        state.filters.durationMax = hi;
      }
      if (key === "price") {
        state.filters.priceMin = lo;
        state.filters.priceMax = hi;
      }
    }

    function onInput() {
      refresh();
      if (typeof updateResetVisibility === "function") updateResetVisibility();
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(function () {
        renderList();
      }, 280);
    }

    minInput.addEventListener("input", onInput);
    maxInput.addEventListener("input", onInput);

    // Keyboard support
    [minInput, maxInput].forEach(function (inp) {
      inp.addEventListener("keydown", function (e) {
        var step = Number(inp.step) || 1;
        if (e.shiftKey) step *= 10;
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          inp.value = Math.max(Number(inp.min), Number(inp.value) - step);
          onInput();
        } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          inp.value = Math.min(Number(inp.max), Number(inp.value) + step);
          onInput();
        } else if (e.key === "Home") {
          e.preventDefault();
          inp.value = inp.min;
          onInput();
        } else if (e.key === "End") {
          e.preventDefault();
          inp.value = inp.max;
          onInput();
        }
      });
    });

    refresh();
  }

  function wireAccordions() {
    if (!filtersEl) return;
    filtersEl.querySelectorAll(".frs-section-header").forEach(function (btn) {
      if (btn.__bound) return;
      btn.__bound = true;
      btn.addEventListener("click", function () {
        var section = btn.closest(".frs-section");
        if (!section) return;
        var isOpen = section.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", isOpen ? "true" : "false");

        // Scroll into view if needed
        if (isOpen && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          setTimeout(function () {
            section.scrollIntoView({ block: "nearest", behavior: "smooth" });
          }, 50);
        }
      });
    });
  }

  function wireResetButton() {
    var resetBtn = filtersEl && filtersEl.querySelector(".frs-reset-btn");
    if (!resetBtn || resetBtn.__bound) return;
    resetBtn.__bound = true;
    resetBtn.addEventListener("click", function () {
      // Reset all ranges
      filtersEl.querySelectorAll("[data-range-input]").forEach(function (inp) {
        if (inp.dataset.rangeInput.endsWith("Min")) {
          inp.value = inp.min;
        } else {
          inp.value = inp.max;
        }
        inp.dispatchEvent(new Event("input", { bubbles: true }));
      });
      // Check all checkboxes
      filtersEl.querySelectorAll('input[type="checkbox"]').forEach(function (c) {
        c.checked = true;
      });
      // Re-apply
      if (typeof wireCheckboxes === "function") {
        ["airline", "cabin", "stops", "baggage"].forEach(function (k) {
          try { wireCheckboxes(k); } catch (e) {}
        });
      }
      renderList();
      updateResetVisibility();
    });
  }

  function updateResetVisibility() {
    var resetBtn = filtersEl && filtersEl.querySelector(".frs-reset-btn");
    if (!resetBtn) return;

    var activeCount = 0;

    // Each modified range counts as 1 active filter
    var rangeGroups = {};
    filtersEl.querySelectorAll("[data-range-input]").forEach(function (inp) {
      var key = (inp.dataset.rangeInput || "").replace(/Min$|Max$/, "");
      if (!key) return;
      if (!rangeGroups[key]) rangeGroups[key] = { min: null, max: null, elMin: null, elMax: null };
      if (inp.dataset.rangeInput.endsWith("Min")) {
        rangeGroups[key].min = Number(inp.value);
        rangeGroups[key].elMin = inp;
      } else {
        rangeGroups[key].max = Number(inp.value);
        rangeGroups[key].elMax = inp;
      }
    });
    Object.keys(rangeGroups).forEach(function (key) {
      var g = rangeGroups[key];
      if (!g.elMin || !g.elMax) return;
      var fullMin = Number(g.elMin.min);
      var fullMax = Number(g.elMax.max);
      if (g.min > fullMin || g.max < fullMax) activeCount += 1;
    });

    // Each unchecked checkbox group that has any unchecked option counts as 1
    // (or count each unchecked option — SnappTrip style counts groups/actions)
    var groups = {};
    filtersEl.querySelectorAll('input[type="checkbox"][data-check-group]').forEach(function (c) {
      var g = c.getAttribute("data-check-group");
      if (!groups[g]) groups[g] = { total: 0, checked: 0 };
      groups[g].total += 1;
      if (c.checked) groups[g].checked += 1;
    });
    Object.keys(groups).forEach(function (g) {
      if (groups[g].checked < groups[g].total) activeCount += 1;
    });

    var countEl = resetBtn.querySelector(".frs-reset-count");
    if (countEl) {
      countEl.textContent = activeCount > 0 ? "(" + activeCount + ")" : "";
    }
    resetBtn.classList.toggle("is-visible", activeCount > 0);

    // Mark sections that have active filters with a dot
    filtersEl.querySelectorAll(".frs-section").forEach(function (sec) {
      var has = false;
      var rangeKey = sec.getAttribute("data-range-group");
      if (rangeKey && rangeGroups[rangeKey]) {
        var g = rangeGroups[rangeKey];
        if (g.elMin && g.elMax) {
          if (g.min > Number(g.elMin.min) || g.max < Number(g.elMax.max)) has = true;
        }
      }
      var groupKey = sec.getAttribute("data-group");
      if (groupKey && groups[groupKey] && groups[groupKey].checked < groups[groupKey].total) {
        has = true;
      }
      sec.classList.toggle("has-active", has);
    });
  }


  function wireCheckboxes(key) {

    var boxes =
      filtersEl.querySelectorAll(
        '[data-check-group="' +
        key +
        '"]'
      );

    if (!boxes.length) {
      return;
    }

    // کلید state:
    // airline → airlines
    // cabin → cabins
    // stops → stops
    // baggage → baggages

    var stateKey =
      (key === "stops")
        ? "stops"
        : (key + "s");

    Array.prototype.forEach.call(
      boxes,
      function (box) {

        box.addEventListener(
          "change",
          function () {

            var checked =
              Array.prototype
                .filter.call(
                  boxes,
                  function (b) {
                    return b.checked;
                  }
                )
                .map(function (b) {
                  return b.value;
                });

            state.filters[stateKey] =
              checked;

            renderList();
            if (typeof updateResetVisibility === "function") {
              updateResetVisibility();
            }
          }
        );
      }
    );
  }

  function buildFilters() {
    var b = computeBounds(state.flights);

    state.filters = {
      priceMin: b.priceMin,
      priceMax: b.priceMax,
      durationMin: b.durationMin,
      durationMax: b.durationMax,
      airlines: b.airlines.slice(),
      cabins: b.cabins.slice(),
      stops: b.stops.slice(),
      baggages: b.baggages.slice()
    };

    if (!filtersEl) return;

    var html =
      '<div class="frs-filters-header">' +
        '<h3 class="frs-filters-title">Filters</h3>' +
        '<button type="button" class="frs-reset-btn" aria-label="Clear filters">' +
          '<i class="fa-solid fa-trash-can frs-reset-icon" aria-hidden="true"></i>' +
          '<span class="frs-reset-label">Clear filters</span> ' +
          '<span class="frs-reset-count"></span>' +
        '</button>' +
      "</div>" +
      '<div class="frs-filters-body" tabindex="0" role="region" aria-label="Filter options">';

    // Duration
    if (b.durationMax > b.durationMin) {
      html += rangeRow("duration", "Duration", b.durationMin, b.durationMax);
    }

    // Price
    if (b.priceMax > b.priceMin) {
      html += rangeRow("price", "Price", b.priceMin, b.priceMax);
    }

    // Airline
    html += checkboxGroup("airline", "Airline", b.airlines, b.airlineCounts);

    // Cabin
    html += checkboxGroup("cabin", "Cabin class", b.cabins, b.cabinCounts);

    // Stops
    html += checkboxGroup("stops", "Stops", b.stops, b.stopsCounts);

    // Baggage
    html += checkboxGroup("baggage", "Baggage allowance", b.baggages, b.baggageCounts);

    html += "</div>"; // close body

    filtersEl.innerHTML = html;
    filtersEl.hidden = false;
    filtersEl.classList.add("frs-filters"); // ensure class

    // Wire ranges
    if (b.durationMax > b.durationMin) {
      wireRange("duration", b.durationMin, b.durationMax, formatDurationLabel);
    }
    if (b.priceMax > b.priceMin) {
      wireRange("price", b.priceMin, b.priceMax, function (v) {
        return formatPrice(v, (state.flights[0] && state.flights[0].price.currency) || "");
      });
    }

    wireCheckboxes("airline");
    wireCheckboxes("cabin");
    wireCheckboxes("stops");
    wireCheckboxes("baggage");

    wireAccordions();
    wireResetButton();
    updateResetVisibility();

    // Scroll shadow for header + keep wheel scroll inside the panel
    var body = filtersEl.querySelector(".frs-filters-body");
    if (body) {
      body.addEventListener("scroll", function () {
        filtersEl.classList.toggle("is-scrolled", body.scrollTop > 0);
      });
      // Ensure mouse wheel always scrolls the filter body when hovering it
      body.addEventListener("wheel", function (e) {
        var el = body;
        var atTop = el.scrollTop <= 0;
        var atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
        if ((e.deltaY < 0 && atTop) || (e.deltaY > 0 && atBottom)) {
          // allow page scroll only when already at edge
          return;
        }
        // otherwise consume the wheel so the panel scrolls
        e.stopPropagation();
      }, { passive: true });
    }
  }
  // ---------- filter + sort + render ----------

  function applyFiltersAndSort() {

    var f =
      state.filters;

    var list =
      state.flights.filter(
        function (flight) {

          var price =
            Number(flight.price.amount);

          var duration =
            totalDurationMinutes(flight);

          if (f) {

            if (
              f.priceMin != null &&
              price < f.priceMin
            ) {
              return false;
            }

            if (
              f.priceMax != null &&
              price > f.priceMax
            ) {
              return false;
            }

            if (
              f.durationMin != null &&
              duration < f.durationMin
            ) {
              return false;
            }

            if (
              f.durationMax != null &&
              duration > f.durationMax
            ) {
              return false;
            }

            if (
              f.stops &&
              f.stops.length &&
              f.stops.indexOf(
                stopsCategory(flight)
              ) === -1
            ) {
              return false;
            }

            if (
              f.airlines &&
              f.airlines.length &&
              f.airlines.indexOf(
                flight.airline.name
              ) === -1
            ) {
              return false;
            }

            if (
              f.cabins &&
              f.cabins.length &&
              flight.cabin &&
              f.cabins.indexOf(
                flight.cabin
              ) === -1
            ) {
              return false;
            }

            if (
              f.baggages &&
              f.baggages.length &&
              f.baggages.indexOf(
                baggageCategory(flight)
              ) === -1
            ) {
              return false;
            }
          }

          return true;
        }
      );

    list.sort(
      function (a, b) {

        if (
          state.sort === "duration"
        ) {
          return (
            totalDurationMinutes(a) -
            totalDurationMinutes(b)
          );
        }

        if (
          state.sort === "departure"
        ) {
          return firstDepartureKey(a) <
            firstDepartureKey(b)
            ? -1
            : 1;
        }

        if (
          state.sort === "departure_desc"
        ) {
          return firstDepartureKey(a) >
            firstDepartureKey(b)
            ? -1
            : 1;
        }

        if (
          state.sort === "price_desc"
        ) {
          return (
            Number(b.price.amount) -
            Number(a.price.amount)
          );
        }

        return (
          Number(a.price.amount) -
          Number(b.price.amount)
        );
      }
    );

    return list;
  }

  function renderList() {

    var visible =
      applyFiltersAndSort();

    var countEl =
      document.getElementById(
        "frsFiltersCount"
      );

    if (countEl) {

      countEl.textContent =
        "Results: " +
        visible.length +
        (
          visible.length !==
          state.flights.length
            ? " of " +
              state.flights.length
            : ""
        );
    }

    if (window.__frUpdateMobileCount) {
      window.__frUpdateMobileCount(visible.length);
    }

    if (window.__frUpdateResultsTitle) {
      var origin = (state.params && state.params.origin) || "";
      var dest = (state.params && state.params.destination) || "";
      window.__frUpdateResultsTitle(visible.length, origin, dest);
    }

    if (!visible.length) {

      root.innerHTML =
        '<div class="fr-message">' +
          '<strong>' +
            'No flights match these filters.' +
          '</strong>' +

          "<p>" +
            "Try widening the price or duration range." +
          "</p>" +

        "</div>";

      return;
    }

    root.innerHTML =
      visible
        .map(renderCard)
        .join("");
  }
  // ---------- Open Flight Details Modal ----------
  root.addEventListener("click", function (e) {
    var btn = e.target.closest(".fr-select-btn");
    if (!btn) return;

    e.preventDefault();
    e.stopPropagation();

    var offerId = btn.getAttribute("data-offer-id");
    if (!offerId) return;

    // پیدا کردن آبجکت کامل پرواز از state
    var offer = state.flights.find(function (f) {
      return f.id === offerId;
    });

    if (offer && typeof window.openFlightDetails === "function") {
      window.openFlightDetails(offer);
    }
  });
  if (sortLine) {

    sortLine.addEventListener(
      "click",
      function (e) {

        var btn =
          e.target.closest(
            ".fr-sort-btn"
          );

        if (!btn) {
          return;
        }

        sortLine
          .querySelectorAll(
            ".fr-sort-btn"
          )
          .forEach(
            function (b) {
              b.classList.remove(
                "is-active"
              );
            }
          );

        btn.classList.add(
          "is-active"
        );

        state.sort =
          btn.dataset.sort;

        renderList();
      }
    );
  }


  // ---------- New Results + Sort Panel (Desktop) ----------
  (function initSortPanel() {
    var trigger = document.getElementById("frSortTrigger");
    var panel = document.getElementById("frSortPanel");
    var closeBtn = document.getElementById("frSortClose");
    var labelEl = document.getElementById("frSortLabel");
    var countEl = document.getElementById("frResultsCount");
    var titleEl = document.getElementById("frResultsTitle");

    if (!trigger || !panel) return;

    var sortLabels = {
      recommended: "Recommended",
      price: "Cheapest",
      price_desc: "Most expensive",
      duration: "Shortest duration",
      departure: "Earliest departure",
      departure_desc: "Latest departure"
    };

    function openPanel() {
      panel.hidden = false;
      panel.classList.add("is-open");
      trigger.setAttribute("aria-expanded", "true");
    }
    function closePanel() {
      panel.classList.remove("is-open");
      trigger.setAttribute("aria-expanded", "false");
      setTimeout(function () { panel.hidden = true; }, 200);
    }

    trigger.addEventListener("click", function (e) {
      e.stopPropagation();
      if (panel.classList.contains("is-open")) closePanel();
      else openPanel();
    });

    if (closeBtn) closeBtn.addEventListener("click", closePanel);

    document.addEventListener("click", function (e) {
      if (!panel.classList.contains("is-open")) return;
      if (!panel.contains(e.target) && e.target !== trigger && !trigger.contains(e.target)) {
        closePanel();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && panel.classList.contains("is-open")) closePanel();
    });

    panel.querySelectorAll(".fr-sort-option").forEach(function (opt) {
      opt.addEventListener("click", function () {
        var sort = opt.dataset.sort;
        panel.querySelectorAll(".fr-sort-option").forEach(function (o) {
          o.classList.remove("is-selected");
          o.setAttribute("aria-checked", "false");
        });
        opt.classList.add("is-selected");
        opt.setAttribute("aria-checked", "true");

        if (labelEl) labelEl.textContent = sortLabels[sort] || sort;
        state.sort = sort;

        // Also sync old buttons if present
        if (sortLine) {
          sortLine.querySelectorAll(".fr-sort-btn").forEach(function (b) {
            b.classList.toggle("is-active", b.dataset.sort === sort);
          });
        }

        setTimeout(closePanel, 120);
        renderList();
      });
    });

    // Expose a helper to update the results count title
    window.__frUpdateResultsTitle = function (count, origin, dest) {
      if (countEl) countEl.textContent = count;
      if (titleEl && origin && dest) {
        titleEl.innerHTML = '<span class="count">' + count + '</span> flights ' + origin + ' to ' + dest;
      } else if (titleEl) {
        titleEl.innerHTML = '<span class="count">' + count + '</span> flights';
      }
    };
  })();

  // ---------- date/price strip (one-way searches only) ----------

  function isoPlusDays(
    iso,
    days
  ) {

    var d =
      new Date(
        iso + "T00:00:00"
      );

    d.setDate(
      d.getDate() + days
    );

    return (
      d.getFullYear() +
      "-" +
      String(
        d.getMonth() + 1
      ).padStart(2, "0") +
      "-" +
      String(
        d.getDate()
      ).padStart(2, "0")
    );
  }

  function todayIso() {

    var d = new Date();

    return (
      d.getFullYear() +
      "-" +
      String(
        d.getMonth() + 1
      ).padStart(2, "0") +
      "-" +
      String(
        d.getDate()
      ).padStart(2, "0")
    );
  }

  function clampAnchor(iso) {

    var today =
      todayIso();

    return iso < today
      ? today
      : iso;
  }

  function computeStripDates(
    anchorIso
  ) {

    var dates = [];

    for (
      var i = 0;
      i < 7;
      i++
    ) {
      dates.push(
        isoPlusDays(
          anchorIso,
          i
        )
      );
    }

    return dates;
  }

  function fetchStripPrice(date) {

    var q =
      new URLSearchParams(
        window.location.search
      );

    q.set(
      "travel_date",
      date
    );

    fetch(
      root.dataset.apiUrl +
      "?" +
      q.toString(),
      {
        headers: {
          "Accept":
            "application/json"
        }
      }
    )
      .then(
        function (r) {
          return r.json();
        }
      )
      .then(
        function (data) {

          var text =
            (
              data.ok &&
              data.flights.length
            )
              ? formatPrice(
                  data.flights[0].price.amount,
                  data.flights[0].price.currency
                )
              : "No fares";

          priceCache[date] =
            text;

          if (!dateTrackEl) {
            return;
          }

          var cell =
            dateTrackEl.querySelector(
              '[data-price-for="' +
              date +
              '"]'
            );

          if (cell) {
            cell.textContent =
              text;
          }
        }
      )
      .catch(
        function () {

          if (!dateTrackEl) {
            return;
          }

          var cell =
            dateTrackEl.querySelector(
              '[data-price-for="' +
              date +
              '"]'
            );

          if (cell) {
            cell.textContent =
              "\u2014";
          }
        }
      );
  }

  function paintStrip(
    selectedIso
  ) {

    if (!dateTrackEl) {
      return;
    }

    var dates =
      computeStripDates(
        stripAnchor
      );

    if (!priceCache[selectedIso]) {

      priceCache[selectedIso] =
        formatPrice(
          state.flights[0].price.amount,
          state.flights[0].price.currency
        );
    }

    dateTrackEl.innerHTML =
      dates
        .map(
          function (d) {

            var isActive =
              d === selectedIso;

            var priceHtml =
              priceCache[d] ||
              "&hellip;";

            return (

              '<button type="button" ' +
                'class="frs-date-cell' +
                (
                  isActive
                    ? " is-active"
                    : ""
                ) +
                '" ' +
                'data-date="' +
                d +
              '">' +

                '<span class="frs-date-day">' +
                  esc(formatDay(d)) +
                "</span>" +

                '<span class="frs-date-price" ' +
                  'data-price-for="' +
                  d +
                '">' +
                  priceHtml +
                "</span>" +

              "</button>"
            );
          }
        )
        .join("");

    dates.forEach(
      function (d) {

        if (!priceCache[d]) {
          fetchStripPrice(d);
        }
      }
    );

    dateTrackEl
      .querySelectorAll(
        ".frs-date-cell"
      )
      .forEach(
        function (btn) {

          btn.addEventListener(
            "click",
            function () {

              if (
                btn.classList.contains(
                  "is-active"
                )
              ) {
                return;
              }

              var q =
                new URLSearchParams(
                  window.location.search
                );

              q.set(
                "travel_date",
                btn.dataset.date
              );

              window.history.pushState(
                null,
                "",
                window.location.pathname +
                "?" +
                q.toString()
              );

              document.dispatchEvent(
                new CustomEvent(
                  "flightsearch:update"
                )
              );
            }
          );
        }
      );
  }

  function renderDateStrip() {

    if (!dateStripEl) {
      return;
    }

    if (
      !state.params ||
      state.params.trip_type !==
      "oneway"
    ) {

      dateStripEl.hidden =
        true;

      return;
    }

    dateStripEl.hidden =
      false;

    if (!stripAnchor) {

      stripAnchor =
        clampAnchor(
          isoPlusDays(
            state.params.travel_date,
            -3
          )
        );
    }

    paintStrip(
      state.params.travel_date
    );
  }

  var stripPrevBtn =
    document.getElementById(
      "frsDatePrev"
    );

  var stripNextBtn =
    document.getElementById(
      "frsDateNext"
    );

  if (stripPrevBtn) {

    stripPrevBtn.addEventListener(
      "click",
      function () {

        var next =
          clampAnchor(
            isoPlusDays(
              stripAnchor,
              -1
            )
          );

        if (
          next === stripAnchor
        ) {
          return;
        }

        stripAnchor =
          next;

        paintStrip(
          state.params.travel_date
        );
      }
    );
  }

  if (stripNextBtn) {

    stripNextBtn.addEventListener(
      "click",
      function () {

        stripAnchor =
          isoPlusDays(
            stripAnchor,
            1
          );

        paintStrip(
          state.params.travel_date
        );
      }
    );
  }

  // ---------- inline search bar ----------

  var pillBtn =
    document.getElementById(
      "frsPillBtn"
    );

  var editor =
    document.getElementById(
      "frsEditor"
    );

  var closeBtn =
    document.getElementById(
      "frsEditorClose"
    );

  var pillText =
    document.getElementById(
      "frsPillText"
    );

  function openEditor() {
    if (editor) {
      editor.hidden = false;
    }
    if (pillBtn) {
      pillBtn.setAttribute("aria-expanded", "true");
      pillBtn.hidden = true; // hide oval when editor is open
    }
  }

  function closeEditor() {
    if (editor) {
      editor.hidden = true;
    }
    if (pillBtn) {
      pillBtn.setAttribute("aria-expanded", "false");
      pillBtn.hidden = false; // show oval again
    }
  }

  if (
    pillBtn &&
    editor
  ) {

    pillBtn.addEventListener(
      "click",
      function () {

        editor.hidden
          ? openEditor()
          : closeEditor();
      }
    );
  }

  if (closeBtn) {
    closeBtn.addEventListener(
      "click",
      closeEditor
    );
  }

  function updatePillText(
    params
  ) {

    if (!pillText) {
      return;
    }

    var travellers =
      params.adults +
      params.children +
      params.infants;

    function formatShortDate(iso) {
      if (!iso) return "";
      try {
        var d = new Date(iso + "T00:00:00");
        if (isNaN(d.getTime())) return iso;
        return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      } catch (e) {
        return iso;
      }
    }

    var route =
      "Flight ticket " +
      (params.origin || "—") +
      " to " +
      (params.destination || "—");

    var datePart = formatShortDate(params.travel_date);
    if (params.trip_type === "roundtrip" && params.return_date) {
      datePart += " – " + formatShortDate(params.return_date);
    }

    var paxPart =
      travellers + (travellers === 1 ? " traveller" : " travellers");

    // SnappTrip-style: route | date | passengers
    pillText.textContent = route + "  |  " + datePart + "  |  " + paxPart;
  }

  document.addEventListener(
    "flightsearch:update",
    function () {

      closeEditor();

      apiUrl =
        root.dataset.apiUrl +
        window.location.search;

      loadFlights();
    }
  );

  // ---------- main flow ----------

  async function loadFlights() {

    if (toolbarEl) {
      toolbarEl.hidden = true;
    }

    var countEl = document.getElementById("frResultsCount");
    if (countEl) countEl.textContent = "0";

    var sortPanel = document.getElementById("frSortPanel");
    if (sortPanel) {
      sortPanel.classList.remove("is-open");
      sortPanel.hidden = true;
    }

    if (dateStripEl) {
      dateStripEl.hidden = true;
    }

    if (filtersEl) {
      filtersEl.hidden = true;
      filtersEl.innerHTML = "";
    }

    root.innerHTML =
      '<div class="fr-loading-wrap">' +
        '<div class="fr-loading-hero">' +
          '<div class="fr-loading-plane-card">' +
            (root.dataset.loadingImg
              ? '<img class="fr-loading-plane" src="' + root.dataset.loadingImg + '" alt="Searching flights">'
              : '<div class="fr-loading-plane-fallback" aria-hidden="true">✈</div>') +
          '</div>' +
          '<p class="fr-loading-title">Searching for flights…</p>' +
          '<p class="fr-loading-sub">Finding the best fares for you.</p>' +
        '</div>' +
      '</div>';

    // Toolbar: show searching label
    if (toolbarEl) {
      toolbarEl.hidden = false;
      var titleEl = document.getElementById("frResultsTitle");
      if (titleEl) {
        var q = new URLSearchParams(window.location.search);
        var o = q.get("origin") || q.get("from") || "";
        var d = q.get("destination") || q.get("to") || "";
        var route = (o && d) ? (o + " to " + d) : "your route";
        titleEl.innerHTML = 'Searching for flights ' + route + '…';
      }
      var sortTrigger = document.getElementById("frSortTrigger");
      if (sortTrigger) sortTrigger.style.visibility = "hidden";
    }

    // Filters skeleton
    if (filtersEl) {
      filtersEl.hidden = false;
      filtersEl.innerHTML =
        '<div class="frs-filters-header"><h3 class="frs-filters-title">Filters</h3></div>' +
        '<div class="frs-filters-body frs-filters-skeleton">' +
          '<div class="fr-skel-line fr-skel-line--title"></div>' +
          '<div class="fr-skel-line"></div>' +
          '<div class="fr-skel-line fr-skel-line--short"></div>' +
          '<div class="fr-skel-line fr-skel-line--title"></div>' +
          '<div class="fr-skel-line"></div>' +
          '<div class="fr-skel-line fr-skel-line--short"></div>' +
          '<div class="fr-skel-line fr-skel-line--title"></div>' +
          '<div class="fr-skel-line"></div>' +
          '<div class="fr-skel-line"></div>' +
          '<div class="fr-skel-line fr-skel-line--short"></div>' +
        '</div>';
    }

    // Date strip skeleton
    if (dateStripEl) {
      dateStripEl.hidden = false;
      if (dateTrackEl) {
        dateTrackEl.innerHTML = [0,1,2,3,4,5,6].map(function () {
          return '<div class="frs-date-cell frs-date-cell--skel"><span class="fr-skel-line"></span><span class="fr-skel-line fr-skel-line--short"></span></div>';
        }).join("");
      }
    }


    var data;

    try {

      var response =
        await fetch(
          apiUrl,
          {
            headers: {
              "Accept":
                "application/json"
            }
          }
        );

      data =
        await response.json();

    } catch (error) {

      showMessage(
        "<strong>Something went wrong.</strong>" +
        "<p>" +
          "We could not reach the server. " +
          "Please try again." +
        "</p>",
        "fr-message--error"
      );

      return;
    }

    if (!data.ok) {

      var messages =
        Object.keys(
          data.errors || {}
        )
        .map(
          function (key) {

            return (
              "<li>" +
                esc(
                  data.errors[key]
                ) +
              "</li>"
            );
          }
        )
        .join("");

      showMessage(
        "<strong>" +
          "We could not complete this search:" +
        "</strong>" +

        "<ul>" +
          messages +
        "</ul>",

        "fr-message--error"
      );

      return;
    }

    state.params =
      data.params;

    stripAnchor =
      null;

    priceCache =
      {};

    updatePillText(
      data.params
    );

    if (
      data.flights.length === 0
    ) {

      showMessage(
        "<strong>No flights found</strong>" +
        "<p>" +
          "Try other dates or a different route." +
        "</p>"
      );

      return;
    }

    state.flights =
      data.flights;

    state.totalOffers =
      data.total_offers;

    state.sort =
      "price";

    if (sortLine) {

      sortLine
        .querySelectorAll(
          ".fr-sort-btn"
        )
        .forEach(
          function (b) {

            b.classList.toggle(
              "is-active",
              b.dataset.sort ===
              "price"
            );
          }
        );
    }

    renderDateStrip();

    buildFilters();

    if (toolbarEl) {
      toolbarEl.hidden = false;
    }
    var sortTrigger = document.getElementById("frSortTrigger");
    if (sortTrigger) sortTrigger.style.visibility = "";

    renderList();
  }

  loadFlights();

})();
