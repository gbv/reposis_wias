function loadBootstrapSelect() {
  const cssUrl = 'https://cdn.jsdelivr.net/npm/bootstrap-select@1.13.18/dist/css/bootstrap-select.min.css';
  const jsUrl = 'https://cdn.jsdelivr.net/npm/bootstrap-select@1.13.18/dist/js/bootstrap-select.min.js';

  function loadCSS(url) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`link[href="${url}"]`)) {
        resolve();
        return;
      }

      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      link.onload = resolve;
      link.onerror = reject;
      document.head.appendChild(link);
    });
  }

  function loadJS(url) {
    return new Promise((resolve, reject) => {
      if ($.fn.selectpicker) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = url;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  return Promise.all([
    loadCSS(cssUrl),
    loadJS(jsUrl)
  ]);
}

async function loadWiasConfig() {
  const response = await fetch(
    new URL("doi/config.json", webApplicationBaseURL)
  );
  if (!response.ok) {
    throw new Error("Failed to load DOI configuration: " + response.status);
  }
  return response.json();
}

function getRelatedItemId(genre, config) {
  switch (genre) {
    case "preprint":
      return config["WIAS.PostProcessor.PreprintSeriesId"];
    case "report":
      return config["MCR.PI.Generator.DOIGenerator.ReportSeriesId"];
    case "technical_report":
      return config["MCR.PI.Generator.DOIGenerator.TechReportSeriesId"];
    default:
      return null;
  }
}

function addRelatedItem(form, relatedItemId) {
  if (!relatedItemId) {
    return;
  }
  for (const [name, value] of Object.entries({
    relatedItemId,
    relatedItemType: "series"
  })) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    input.dataset.wiasRelatedItem = "true";
    form.appendChild(input);
  }
}

function updateVolumeForSeries(seriesId, preprintSeriesId) {
  const seriesInput = document.querySelector("#relItem-series");
  const fieldset = seriesInput?.closest("fieldset.mir-relatedItem");
  const volumeInput = fieldset?.querySelector(
    ".mir-modspart input[type='text']"
  );
  if (!volumeInput) {
    return;
  }
  const isPreprintSeries = seriesId === preprintSeriesId;
  if (isPreprintSeries) {
    volumeInput.value = "";
  }
  volumeInput.disabled = isPreprintSeries;
}

function initSeriesVolume(config) {
  if (typeof fillFieldset !== "function") {
    return;
  }
  const originalFillFieldset = fillFieldset;
  fillFieldset = function(fieldset, xml) {
    originalFillFieldset.apply(this, arguments);
    const seriesInput = fieldset.find("#relItem-series");
    if (seriesInput.length > 0) {
      updateVolumeForSeries(
        seriesInput.val(),
        config["WIAS.PostProcessor.PreprintSeriesId"]
      );
    }
  };
}

async function initPublicationForm() {
  const form = document.getElementById("submit_publication");
  if (!form) {
    return;
  }
  const config = await loadWiasConfig();
  form.addEventListener("submit", () => {
    const genre = form.querySelector("#genre")?.value;
    const relatedItemId = getRelatedItemId(genre, config);
    form.querySelectorAll("[data-wias-related-item]").forEach(input => {
      input.remove();
    });
    addRelatedItem(form, relatedItemId);
  });
  initSeriesVolume(config);
}

document.addEventListener("DOMContentLoaded", () => {
  initPublicationForm().catch(console.error);
});

$(document).ready(function() {

// spam protection for mails
  $('span.madress').each(function(i) {
      var text = $(this).text();
      var address = text.replace(" [at] ", "@");
      $(this).after('<a href="mailto:'+address+'">'+ address +'</a>')
      $(this).remove();
  });

  if ($('select[class*="autocomplete"]').length > 0) {
    loadBootstrapSelect().then(() => {
      $('select[class*="autocomplete"]').selectpicker({
        liveSearch: true,
        liveSearchNormalize: true,
        virtualScroll: true,
        showSubtext: true,
        size: 10,
        dropupAuto: false
      });
    });
  }

});
