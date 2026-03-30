(function () {
  const imagePlayer = document.getElementById("image-player");
  const videoPlayer = document.getElementById("video-player");

  let config = {
    mode: "all",
    selected: null,
    loopCount: 3,
    mediaList: [],
  };
  let playlist = [];
  let currentIndex = 0;
  let currentLoops = 0;
  let gifTimer = null;
  let playbackToken = 0;
  const gifDurationCache = new Map();

  function clearTimer() {
    if (gifTimer) {
      window.clearTimeout(gifTimer);
      gifTimer = null;
    }
  }

  function buildPlaylist() {
    if (config.mode === "single" && config.selected) {
      playlist = [config.selected];
      return;
    }

    playlist = Array.isArray(config.mediaList)
      ? config.mediaList.map(function (item) {
          return typeof item === "string" ? item : item && item.src;
        }).filter(Boolean)
      : [];
  }

  function isVideo(src) {
    return /\.(mp4|webm|ogg)$/i.test(src);
  }

  function isGif(src) {
    return /\.gif$/i.test(src);
  }

  function isImage(src) {
    return /\.(gif|jpg|jpeg|png)$/i.test(src);
  }

  async function getGifDuration(src) {
    if (gifDurationCache.has(src)) {
      return gifDurationCache.get(src);
    }

    const response = await fetch(src, { cache: "no-store" });

    if (!response.ok) {
      throw new Error("Failed to load GIF");
    }

    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let offset = 13;
    let totalDelay = 0;

    if ((bytes[10] & 0x80) !== 0) {
      offset += 3 * Math.pow(2, (bytes[10] & 0x07) + 1);
    }

    while (offset < bytes.length) {
      const blockId = bytes[offset];

      if (blockId === 0x21 && bytes[offset + 1] === 0xf9) {
        const delay = bytes[offset + 4] | (bytes[offset + 5] << 8);
        totalDelay += Math.max(delay, 2) * 10;
        offset += 8;
        continue;
      }

      if (blockId === 0x21) {
        offset += 2;

        while (offset < bytes.length) {
          const size = bytes[offset];
          offset += 1;

          if (size === 0) {
            break;
          }

          offset += size;
        }

        continue;
      }

      if (blockId === 0x2c) {
        const packed = bytes[offset + 9];
        offset += 10;

        if ((packed & 0x80) !== 0) {
          offset += 3 * Math.pow(2, (packed & 0x07) + 1);
        }

        offset += 1;

        while (offset < bytes.length) {
          const size = bytes[offset];
          offset += 1;

          if (size === 0) {
            break;
          }

          offset += size;
        }

        continue;
      }

      if (blockId === 0x3b) {
        break;
      }

      offset += 1;
    }

    const duration = Math.max(totalDelay, 100);
    gifDurationCache.set(src, duration);
    return duration;
  }

  function showCurrent() {
    clearTimer();
    playbackToken += 1;

    if (!playlist.length) {
      imagePlayer.style.display = "none";
      videoPlayer.style.display = "none";
      return;
    }

    const src = playlist[currentIndex % playlist.length];
    currentLoops = 0;

    if (isVideo(src)) {
      imagePlayer.style.display = "none";
      videoPlayer.style.display = "block";
      videoPlayer.src = src;
      videoPlayer.currentTime = 0;
      void videoPlayer.play().catch(() => {});
      return;
    }

    videoPlayer.pause();
    videoPlayer.removeAttribute("src");
    videoPlayer.style.display = "none";
    imagePlayer.style.display = "block";

    if (isGif(src)) {
      void playGif(src, playbackToken);
      return;
    }

    playImage(src, playbackToken);
  }

  function advance() {
    if (!playlist.length) {
      return;
    }

    currentIndex = (currentIndex + 1) % playlist.length;
    showCurrent();
  }

  async function playGif(src, token) {
    imagePlayer.src = "";
    imagePlayer.src = src;

    let duration = 4000;

    try {
      duration = await getGifDuration(src);
    } catch (_error) {
      duration = 4000;
    }

    if (token !== playbackToken) {
      return;
    }

    gifTimer = window.setTimeout(() => {
      currentLoops += 1;

      if (currentLoops >= config.loopCount) {
        advance();
        return;
      }

      void playGif(src, token);
    }, duration);
  }

  function playImage(src, token) {
    imagePlayer.src = src;

    gifTimer = window.setTimeout(function () {
      if (token !== playbackToken) {
        return;
      }

      currentLoops += 1;

      if (currentLoops >= config.loopCount) {
        advance();
        return;
      }

      playImage(src, token);
    }, 4000);
  }

  videoPlayer.addEventListener("ended", function () {
    currentLoops += 1;

    if (currentLoops >= config.loopCount) {
      advance();
      return;
    }

    videoPlayer.currentTime = 0;
    void videoPlayer.play().catch(() => {});
  });

  videoPlayer.addEventListener("error", function () {
    advance();
  });

  imagePlayer.addEventListener("error", function () {
    advance();
  });

  window.addEventListener("message", function (event) {
    if (event.origin !== window.location.origin) {
      return;
    }

    config = {
      mode: event.data?.mode === "single" ? "single" : "all",
      selected: event.data?.selected ?? null,
      loopCount: Math.max(1, Number(event.data?.loopCount) || 1),
      mediaList: Array.isArray(event.data?.mediaList) ? event.data.mediaList : [],
    };

    currentIndex = 0;
    buildPlaylist();
    showCurrent();
  });
})();
