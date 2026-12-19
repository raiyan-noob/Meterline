(function () {
  var currentScript = document.currentScript;
  if (!currentScript) return;

  var scriptUrl;
  try {
    scriptUrl = new URL(currentScript.src, window.location.href);
  } catch {
    return;
  }

  var origin = scriptUrl.origin;
  var iframe = document.createElement("iframe");
  iframe.src = origin + "/embed";
  iframe.title = "Meterline LLM Cost Calculator";
  iframe.loading = "lazy";
  iframe.style.width = "100%";
  iframe.style.maxWidth = "600px";
  iframe.style.minHeight = "560px";
  iframe.style.border = "0";
  iframe.style.borderRadius = "16px";
  iframe.style.display = "block";
  iframe.style.margin = "16px auto";
  iframe.style.background = "transparent";
  iframe.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-forms");

  window.addEventListener("message", function (event) {
    if (event.origin !== origin) return;
    if (!event.data || event.data.type !== "meterline:resize") return;
    var nextHeight = Number(event.data.height);
    if (Number.isFinite(nextHeight) && nextHeight >= 320 && nextHeight <= 1400) {
      iframe.style.height = Math.ceil(nextHeight) + "px";
    }
  });

  if (currentScript.parentNode) {
    currentScript.parentNode.insertBefore(iframe, currentScript.nextSibling);
  }
})();
