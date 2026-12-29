/* ==========================================
   PDF TELEPROMPTER
   COMPLETE JAVASCRIPT
   ========================================== */

/* 1. HTML ELEMENTS */

const pdfInput = document.getElementById("pdfInput");
const choosePdf = document.getElementById("choosePdf");

const welcome = document.getElementById("welcome");
const readerSection = document.getElementById("readerSection");

const fileName = document.getElementById("fileName");
const currentPage = document.getElementById("currentPage");
const totalPages = document.getElementById("totalPages");

const readingWindow = document.getElementById("readingWindow");
const pdfPages = document.getElementById("pdfPages");

const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");

const speedRange = document.getElementById("speedRange");
const speedValue = document.getElementById("speedValue");

const fontRange = document.getElementById("fontRange");
const fontValue = document.getElementById("fontValue");

const marginRange = document.getElementById("marginRange");
const marginValue = document.getElementById("marginValue");

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");

const status = document.getElementById("status");
const closePdfBtn = document.getElementById("closePdfBtn");

const voiceSelect = document.getElementById("voiceSelect");
const readBtn = document.getElementById("readBtn");
const stopVoiceBtn = document.getElementById("stopVoiceBtn");

const fullScreenBtn = document.getElementById("fullScreenBtn");
const exitFullScreenBtn = document.getElementById("exitFullScreenBtn");

const floatingStartBtn = document.getElementById("floatingStartBtn");
const floatingPauseBtn = document.getElementById("floatingPauseBtn");
const floatingSpeedRange = document.getElementById("floatingSpeedRange");
const floatingSpeedValue = document.getElementById("floatingSpeedValue");

const themeSelect = document.getElementById("themeSelect");

/* 2. PDF.JS SETTINGS */

pdfjsLib.GlobalWorkerOptions.workerSrc = "pdfjs/pdf.worker.min.js";

/* 3. VARIABLES */

let pdfDocument = null;
let renderedPages = 0;
let loadingVersion = 0;

let isScrolling = false;
let animationFrame = null;
let lastFrameTime = 0;
let scrollRemainder = 0;

let voices = [];
let isReadingVoice = false;
let currentSpeechText = "";
let speechPosition = 0;

/* 4. OPEN PDF */

choosePdf.addEventListener("click", function () {
  pdfInput.click();
});

pdfInput.addEventListener("change", function (event) {
  const file = event.target.files[0];

  if (!file) return;

  if (file.type !== "application/pdf") {
    status.textContent = "Please select a PDF file.";
    return;
  }

  openPDF(file);
});

/* 5. LOAD PDF */

async function openPDF(file) {
  stopScrolling();
  stopVoice();

  loadingVersion++;

  const version = loadingVersion;

  pdfDocument = null;
  renderedPages = 0;

  pdfPages.innerHTML = "";

  status.textContent = "Opening PDF...";

  fileName.textContent = file.name;

  welcome.hidden = true;
  readerSection.hidden = false;

  currentPage.textContent = "1";
  totalPages.textContent = "0";

  progressBar.style.width = "0%";
  progressText.textContent = "0% completed";

  readingWindow.scrollTop = 0;

  try {
    const arrayBuffer = await file.arrayBuffer();

    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer),
    });

    const loadedDocument = await loadingTask.promise;

    if (version !== loadingVersion) return;

    pdfDocument = loadedDocument;

    totalPages.textContent = pdfDocument.numPages;

    status.textContent = "Rendering PDF...";

    await renderPage(1, version);

    if (version !== loadingVersion) return;

    status.textContent = "PDF opened successfully.";

    renderRemainingPages(version);
  } catch (error) {
    console.error(error);
    status.textContent = "Could not open PDF. Please try another file.";
  }
}

/* 6. RENDER ONE PDF PAGE */

async function renderPage(pageNumber, version) {
  if (version !== loadingVersion) return;

  const page = await pdfDocument.getPage(pageNumber);

  if (version !== loadingVersion) return;

  const baseViewport = page.getViewport({ scale: 1 });

  const availableWidth = readingWindow.clientWidth;

  const fitScale = availableWidth / baseViewport.width;

  const outputScale = Math.min(window.devicePixelRatio || 1, 2.5);

  const cssViewport = page.getViewport({
    scale: fitScale,
  });

  const renderViewport = page.getViewport({
    scale: fitScale * outputScale,
  });

  const pageContainer = document.createElement("div");

  pageContainer.className = "pdf-page";
  pageContainer.dataset.page = pageNumber;

  pageContainer.style.width = "100%";

  pageContainer.style.aspectRatio =
    cssViewport.width + " / " + cssViewport.height;

  pageContainer.style.position = "relative";
  pageContainer.style.background = "#ffffff";
  pageContainer.style.marginBottom = "12px";

  pdfPages.appendChild(pageContainer);

  const canvas = document.createElement("canvas");

  const context = canvas.getContext("2d", {
    alpha: false,
  });

  canvas.width = Math.floor(renderViewport.width);
  canvas.height = Math.floor(renderViewport.height);

  canvas.style.width = "100%";
  canvas.style.height = "auto";
  canvas.style.display = "block";

  pageContainer.appendChild(canvas);

  await page.render({
    canvasContext: context,
    viewport: renderViewport,
  }).promise;

  if (version !== loadingVersion) return;

  const textContent = await page.getTextContent();

  if (version !== loadingVersion) return;

  let pageText = "";

  textContent.items.forEach(function (item) {
    if (item.str) {
      pageText += item.str + " ";
    }
  });

  pageContainer.dataset.text = pageText;

  renderedPages++;

  updateProgress();
  updateCurrentPage();
}

/* 7. RENDER REMAINING PAGES */

async function renderRemainingPages(version) {
  for (let pageNumber = 2; pageNumber <= pdfDocument.numPages; pageNumber++) {
    if (version !== loadingVersion) return;

    try {
      await renderPage(pageNumber, version);
    } catch (error) {
      console.error("Page rendering error:", error);
    }
  }

  if (version === loadingVersion) {
    status.textContent = "All PDF pages are ready.";
  }
}

/* 8. UPDATE PROGRESS */

function updateProgress() {
  if (!pdfDocument) return;

  const totalHeight = readingWindow.scrollHeight - readingWindow.clientHeight;

  let percentage = 0;

  if (totalHeight > 0) {
    percentage = (readingWindow.scrollTop / totalHeight) * 100;
  }

  percentage = Math.min(100, Math.max(0, percentage));

  progressBar.style.width = percentage + "%";

  progressText.textContent = Math.round(percentage) + "% completed";
}

/* 9. UPDATE CURRENT PAGE */

function updateCurrentPage() {
  const pages = document.querySelectorAll(".pdf-page");

  let visiblePage = 1;

  pages.forEach(function (page) {
    const pageTop = page.offsetTop;

    if (pageTop <= readingWindow.scrollTop + 10) {
      visiblePage = Number(page.dataset.page);
    }
  });

  currentPage.textContent = visiblePage;

  updateProgress();
}

/* 10. SMOOTH CONTINUOUS SCROLLING */

function startScrolling() {
  if (isScrolling) return;

  if (!pdfDocument) {
    status.textContent = "Please open a PDF first.";
    return;
  }

  if (readingWindow.scrollHeight <= readingWindow.clientHeight) {
    status.textContent = "There is nothing to scroll yet.";
    return;
  }

  isScrolling = true;
  lastFrameTime = 0;

  status.textContent = "Scrolling...";

  animationFrame = requestAnimationFrame(smoothScroll);
}

function smoothScroll(timestamp) {
  if (!isScrolling) return;

  if (lastFrameTime === 0) {
    lastFrameTime = timestamp;
  }

  const deltaTime = Math.min(timestamp - lastFrameTime, 32);

  lastFrameTime = timestamp;

  const speed = Number(speedRange.value);

  // Speed 1 = 4 pixels per second.
  // Speed 100 = 60 pixels per second.

  const pixelsPerSecond = 4 + (speed - 1) * (56 / 99);

  scrollRemainder += pixelsPerSecond * (deltaTime / 1000);

  const movement = Math.floor(scrollRemainder);

  if (movement > 0) {
    readingWindow.scrollTop += movement;
    scrollRemainder -= movement;
  }

  updateProgress();
  updateCurrentPage();

  const atBottom =
    readingWindow.scrollTop + readingWindow.clientHeight >=
    readingWindow.scrollHeight - 2;

  if (atBottom) {
    if (pdfDocument && renderedPages < pdfDocument.numPages) {
      animationFrame = requestAnimationFrame(smoothScroll);
      return;
    }

    stopScrolling();

    status.textContent = "Finished scrolling.";
    return;
  }

  animationFrame = requestAnimationFrame(smoothScroll);
}

/* 11. STOP SCROLLING */

function stopScrolling() {
  isScrolling = false;

  if (animationFrame !== null) {
    cancelAnimationFrame(animationFrame);
  }

  animationFrame = null;
  lastFrameTime = 0;
}

/* 12. NORMAL CONTROL BUTTONS */

startBtn.addEventListener("click", function () {
  startScrolling();
});

pauseBtn.addEventListener("click", function () {
  stopScrolling();
  status.textContent = "Scrolling paused.";
});

resetBtn.addEventListener("click", function () {
  stopScrolling();

  readingWindow.scrollTop = 0;
  scrollRemainder = 0;

  updateProgress();
  updateCurrentPage();

  status.textContent = "Reading position reset.";
});

/* 13. MANUAL SCROLLING */

readingWindow.addEventListener("scroll", function () {
  updateProgress();
  updateCurrentPage();
});

/* 14. SYNCHRONIZE AND SAVE SPEED SETTINGS */

function syncSpeed(value) {
  speedRange.value = value;
  floatingSpeedRange.value = value;

  speedValue.textContent = value;
  floatingSpeedValue.textContent = value;

  localStorage.setItem("pdfTeleprompterSpeed", value);
}

speedRange.addEventListener("input", function () {
  syncSpeed(this.value);
});

floatingSpeedRange.addEventListener("input", function () {
  syncSpeed(this.value);
});

/* 15. DOCUMENT SIZE SETTINGS */

function applyDocumentSize(size) {
  fontRange.value = size;
  fontValue.textContent = size + "%";

  pdfPages.style.width = size + "%";

  localStorage.setItem("pdfTeleprompterDocumentSize", size);
}

fontRange.addEventListener("input", function () {
  applyDocumentSize(this.value);
});

/* 16. READING MARGIN SETTINGS */

function applyReadingMargin(value) {
  marginRange.value = value;
  marginValue.textContent = value + "px";

  readingWindow.style.paddingLeft = value + "px";
  readingWindow.style.paddingRight = value + "px";

  localStorage.setItem("pdfTeleprompterMargin", value);
}

marginRange.addEventListener("input", function () {
  applyReadingMargin(this.value);
});


/* 17. VOICE READING */

/* CONNECT TO NATIVE ANDROID SPEECH */

const nativeSpeech =
  window.Capacitor?.Plugins?.PdfSpeech || null;

/* LOAD AVAILABLE VOICES */

async function loadVoices() {

  if (nativeSpeech) {

    try {

      const result = await nativeSpeech.getVoices();

      voices = result.voices || [];

      voiceSelect.innerHTML =
        '<option value="">Default Voice</option>';

      voices.forEach(function (voice) {

        const option = document.createElement("option");

        option.value = voice.name;

        option.textContent =
          voice.name + " (" + voice.language + ")";

        voiceSelect.appendChild(option);

      });

    } catch (error) {

      console.log("Native voices are not ready yet:", error);

    }

    return;
  }

  if ("speechSynthesis" in window) {

    voices = speechSynthesis.getVoices();

    voiceSelect.innerHTML =
      '<option value="">Default Voice</option>';

    voices.forEach(function (voice, index) {

      const option = document.createElement("option");

      option.value = index;

      option.textContent =
        voice.name + " (" + voice.lang + ")";

      voiceSelect.appendChild(option);

    });

  }

}

/* INITIALIZE VOICES */

if (nativeSpeech) {

  loadVoices();

} else if ("speechSynthesis" in window) {

  loadVoices();

  speechSynthesis.onvoiceschanged = loadVoices;

}

/* GET PDF TEXT */

function getDocumentText() {

  const pages = document.querySelectorAll(".pdf-page");

  let fullText = "";

  pages.forEach(function (page) {

    fullText += page.dataset.text + "\n";

  });

  return fullText.trim();

}

/* WAIT FOR ANDROID SPEECH ENGINE */

async function waitForNativeSpeech() {

  for (let attempt = 0; attempt < 20; attempt++) {

    try {

      const result = await nativeSpeech.checkReady();

      if (result.ready) {
        return true;
      }

    } catch (error) {

      console.log(error);

    }

    await new Promise(function (resolve) {

      setTimeout(resolve, 250);

    });

  }

  return false;

}

/* READ PDF USING ANDROID */

async function startNativeVoice() {

  const ready = await waitForNativeSpeech();

  if (!ready) {

    status.textContent =
      "Android speech engine is not ready.";

    return;

  }

  await stopVoice();

  currentSpeechText = getDocumentText();

  if (!currentSpeechText) {

    status.textContent = "No readable text found in this PDF.";

    return;

  }

  const selectedVoice = voiceSelect.value;

  if (selectedVoice) {

    try {

      await nativeSpeech.setVoice({
        name: selectedVoice
      });

    } catch (error) {

      console.error("Voice selection error:", error);

    }

  }

  isReadingVoice = true;

  status.textContent = "Voice reading...";

  try {

    const chunkSize = 3000;

    for (
      let position = 0;
      position < currentSpeechText.length;
      position += chunkSize
    ) {

      if (!isReadingVoice) return;

      const chunk = currentSpeechText.substring(
        position,
        position + chunkSize
      );

      await nativeSpeech.speak({
        text: chunk,
        rate: 1,
        pitch: 1
      });

    }

    if (isReadingVoice) {

      status.textContent =
        "Voice reading is in progress.";

    }

  } catch (error) {

    console.error("Android voice error:", error);

    isReadingVoice = false;

    status.textContent = "Voice reading failed.";

  }

}

/* READ PDF USING BROWSER */

function readNextChunk() {

  if (!isReadingVoice) return;

  if (speechPosition >= currentSpeechText.length) {

    isReadingVoice = false;

    status.textContent = "Voice reading completed.";

    return;

  }

  const chunk = currentSpeechText.substring(
    speechPosition,
    speechPosition + 180
  );

  speechPosition += 180;

  const utterance = new SpeechSynthesisUtterance(chunk);

  const selectedVoice = voiceSelect.value;

  if (selectedVoice !== "") {

    utterance.voice = voices[Number(selectedVoice)];

  }

  utterance.rate = 1;

  utterance.onend = function () {

    readNextChunk();

  };

  utterance.onerror = function () {

    isReadingVoice = false;

    status.textContent = "Voice reading stopped.";

  };

  speechSynthesis.speak(utterance);

}

/* START VOICE READING */

async function startVoice() {

  if (!pdfDocument) {

    status.textContent = "Please open a PDF first.";

    return;

  }

  if (renderedPages < pdfDocument.numPages) {

    status.textContent =
      "Please wait for all pages to finish loading.";

    return;

  }

  if (nativeSpeech) {

    await startNativeVoice();

    return;

  }

  if (!("speechSynthesis" in window)) {

    status.textContent = "Voice reading is not supported.";

    return;

  }

  stopVoice();

  currentSpeechText = getDocumentText();

  if (!currentSpeechText) {

    status.textContent = "No readable text found in this PDF.";

    return;

  }

  speechPosition = 0;

  isReadingVoice = true;

  status.textContent = "Voice reading...";

  readNextChunk();

}

/* STOP VOICE READING */

function stopVoice() {

  isReadingVoice = false;

  if (nativeSpeech) {

    return nativeSpeech.stop().catch(function (error) {

      console.error("Could not stop Android speech:", error);

    });

  }

  if ("speechSynthesis" in window) {

    speechSynthesis.cancel();

  }

}

/* VOICE BUTTONS */

readBtn.addEventListener("click", startVoice);

stopVoiceBtn.addEventListener("click", function () {

  stopVoice();

  status.textContent = "Voice reading stopped.";

});


/* 18. FULL-SCREEN READING */

async function enterFullScreen() {
  document.body.classList.add("fullscreen-reading");

  fullScreenBtn.hidden = true;
  exitFullScreenBtn.hidden = false;

  status.textContent = "Full screen reading mode.";

  try {
    if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
  } catch (error) {
    console.log("Using CSS full-screen mode:", error);
  }
}

async function exitFullScreen() {
  document.body.classList.remove("fullscreen-reading");

  exitFullScreenBtn.hidden = true;
  fullScreenBtn.hidden = false;

  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch (error) {
    console.log("Could not exit native full-screen:", error);
  }

  status.textContent = "Reading mode closed.";
}

fullScreenBtn.addEventListener("click", enterFullScreen);

exitFullScreenBtn.addEventListener("click", exitFullScreen);

document.addEventListener("fullscreenchange", function () {
  if (!document.fullscreenElement && !exitFullScreenBtn.hidden) {
    document.body.classList.remove("fullscreen-reading");

    exitFullScreenBtn.hidden = true;
    fullScreenBtn.hidden = false;
  }
});

/* 19. FLOATING FULL-SCREEN BUTTONS */

floatingStartBtn.addEventListener("click", function () {
  startScrolling();
});

floatingPauseBtn.addEventListener("click", function () {
  stopScrolling();

  status.textContent = "Scrolling paused.";
});

/* 20. READING THEMES */

function applyTheme(theme) {
  const allowedThemes = ["light", "dark", "sepia"];

  if (!allowedThemes.includes(theme)) {
    theme = "light";
  }

  document.body.classList.remove("theme-light", "theme-dark", "theme-sepia");

  document.body.classList.add("theme-" + theme);

  themeSelect.value = theme;

  localStorage.setItem("pdfTeleprompterTheme", theme);
}

themeSelect.addEventListener("change", function () {
  applyTheme(this.value);
});

/* 21. RESTORE SAVED SETTINGS */

const savedTheme = localStorage.getItem("pdfTeleprompterTheme") || "light";

const savedSpeed = localStorage.getItem("pdfTeleprompterSpeed") || "20";

const savedDocumentSize =
  localStorage.getItem("pdfTeleprompterDocumentSize") || "100";

const savedMargin = localStorage.getItem("pdfTeleprompterMargin") || "10";

applyTheme(savedTheme);

syncSpeed(savedSpeed);

applyDocumentSize(savedDocumentSize);

applyReadingMargin(savedMargin);

/* 22. CLOSE PDF */

closePdfBtn.addEventListener("click", async function () {
  stopScrolling();
  stopVoice();

  document.body.classList.remove("fullscreen-reading");

  fullScreenBtn.hidden = false;
  exitFullScreenBtn.hidden = true;

  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch (error) {
      console.log(error);
    }
  }

  loadingVersion++;

  pdfDocument = null;
  renderedPages = 0;

  pdfPages.innerHTML = "";

  pdfInput.value = "";

  readerSection.hidden = true;
  welcome.hidden = false;

  readingWindow.scrollTop = 0;

  progressBar.style.width = "0%";
  progressText.textContent = "0% completed";

  currentPage.textContent = "0";
  totalPages.textContent = "0";

  status.textContent = "PDF closed.";
});

/* 23. REGISTER SERVICE WORKER */

if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker
      .register("./service-worker.js")
      .then(function () {
        console.log("Offline support is ready.");
      })
      .catch(function (error) {
        console.error("Service worker registration failed:", error);
      });
  });
}
