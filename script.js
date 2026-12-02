(() => {
  "use strict";
  const content = window.edition;
  const select = (selector) => document.querySelector(selector);
  const all = (selector) => document.querySelectorAll(selector);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const svgNamespace = "http://www.w3.org/2000/svg";
  const sprayPath = "assets/illustrations/rose-spray.svg";
  const opening = select("#opening");
  const letter = select("#letter");
  let stage = "locked";

  function formatDate(iso, day) {
    const date = new Date(iso + "T12:00:00Z");
    if (Number.isNaN(date.getTime())) return iso;
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      day,
      month: "long",
      year: "numeric",
    }).format(date);
  }

  document.title = content.projectName + " · " + content.occasionTitle;
  all("[data-text]").forEach((node) => {
    node.textContent = content[node.dataset.text];
  });
  const heading = select("#letter-heading");
  if (heading.textContent.startsWith("M")) {
    const initial = document.createElement("span");
    initial.className = "illuminated";
    initial.textContent = "M";
    heading.replaceChildren(initial, document.createTextNode(heading.textContent.slice(1)));
    const initialArtwork = new Image();
    initialArtwork.onload = () => initial.classList.add("has-art");
    initialArtwork.src = "assets/illustrations/illuminated-m.webp";
  }
  select("#headline-top").textContent = content.openingHeadline[0];
  select("#headline-script").textContent = content.openingHeadline[1] || "";
  all(".occasion-date").forEach((node) => {
    node.dateTime = content.occasionDate;
    node.textContent = formatDate(content.occasionDate, "2-digit");
  });
  const startDate = select("#start-date");
  if (startDate) {
    startDate.dateTime = content.relationshipStart;
    startDate.textContent = formatDate(content.relationshipStart, "numeric");
  }

  function makePhoto(photo) {
    const frame = document.createElement("figure");
    frame.className = "print reveal";
    const image = new Image();
    image.loading = "lazy";
    image.decoding = "async";
    image.alt = photo.alt || "";
    image.addEventListener("error", () => frame.remove(), { once: true });
    image.src = photo.src;
    frame.append(image);
    if (photo.caption) {
      const caption = document.createElement("figcaption");
      caption.textContent = photo.caption;
      frame.append(caption);
    }
    return frame;
  }

  function makeVine() {
    const vine = document.createElementNS(svgNamespace, "svg");
    vine.setAttribute("viewBox", "0 0 148 40");
    vine.setAttribute("aria-hidden", "true");
    vine.classList.add("vine");
    vine.innerHTML =
      '<path class="vine-stem" pathLength="1" d="M7 33Q29 16 60 22T140 7" stroke="currentColor" fill="none"/>';
    const leaves = [
      [26, 24, 15],
      [41, 21, -28],
      [58, 22, 28],
      [74, 23, -22],
      [92, 23, 25],
      [110, 19, -26],
      [128, 12, 14],
    ];
    leaves.forEach(([x, y, angle], index) => {
      const group = document.createElementNS(svgNamespace, "g");
      group.setAttribute(
        "transform",
        "translate(" + x + " " + y + ") rotate(" + angle + ")",
      );
      const leaf = document.createElementNS(svgNamespace, "path");
      leaf.setAttribute(
        "d",
        index % 2 ? "M0 0Q-7 0-12 7Q-4 7 0 0Z" : "M0 0Q-9-1-12-10Q-3-9 0 0Z",
      );
      leaf.setAttribute("fill", "#aaae8f");
      leaf.setAttribute("stroke", "currentColor");
      leaf.setAttribute("stroke-width", ".75");
      leaf.classList.add("vine-leaf");
      leaf.style.setProperty("--d", 0.1 + index * 0.13 + "s");
      group.append(leaf);
      vine.append(group);
    });
    return vine;
  }

  const paragraphs = select("#paragraphs");
  content.paragraphs.forEach((text, index) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    paragraphs.append(paragraph);
    (content.photos || [])
      .filter((photo) => photo.src && photo.afterParagraph === index + 1)
      .forEach((photo) => paragraphs.append(makePhoto(photo)));
    // Space ornaments across the letter, reserving the final paragraphs for the signature.
    const interval = Math.max(5, Math.ceil(content.paragraphs.length / 6));
    if ((index + 1) % interval === 0 && index + 3 < content.paragraphs.length) {
      const ornament = document.createElement("div");
      ornament.className = "briar-divider";
      ornament.setAttribute("aria-hidden", "true");
      ornament.append(makeVine());
      paragraphs.append(ornament);
    }
  });

  function reveal(node) {
    node.classList.add("in-view");
    if (node.classList.contains("bouquet")) {
      const flowers = select("#closing-flowers");
      if (!motion.matches) {
        // Keep the finished arrangement intact after a viewport resize or repaint.
        flowers.addEventListener(
          "load",
          () => {
            setTimeout(() => {
              flowers.src = sprayPath + "#bloom-still";
            }, 3200);
          },
          { once: true },
        );
      }
      flowers.src = sprayPath + (motion.matches ? "#bloom-still" : "#bloom");
    }
  }

  function observeLetter() {
    const targets = all(".vine, .reveal, .bouquet");
    if (!("IntersectionObserver" in window)) {
      targets.forEach(reveal);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            reveal(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px 40px 0px" },
    );
    targets.forEach((node) => observer.observe(node));
  }

  const random = (min, max) => min + Math.random() * (max - min);
  function heartIcon() {
    const icon = document.createElementNS(svgNamespace, "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    const use = document.createElementNS(svgNamespace, "use");
    use.setAttribute("href", "#heart");
    icon.append(use);
    return icon;
  }

  function populateAmbient() {
    const layer = select(".ambient");
    const paperPetals = select(".paper-petals");
    layer.replaceChildren();
    paperPetals.replaceChildren();
    if (motion.matches) return;
    const settings = content.decoration || {};
    const colors = ["#cb9a94", "#d8a5ac", "#b88784", "#ddb99e"];
    const counts = [
      ["petal", settings.petals, 18],
      ["heart-mote", settings.hearts, 5],
      ["spark", settings.sparkles, 5],
    ];
    counts.forEach(([kind, count, limit]) => {
      for (
        let i = 0;
        i < Math.min(limit, Math.max(0, Number(count) || 0));
        i++
      ) {
        const node =
          kind === "heart-mote" ? heartIcon() : document.createElement("i");
        node.classList.add("mote", kind);
        const duration = kind === "spark" ? random(5, 12) : random(16, 37);
        const styles = {
          left: random(1, 98) + "%",
          top: random(12, 87) + "%",
          size: random(5, kind === "petal" ? 18 : 11) + "px",
          duration: duration + "s",
          delay: -random(0, duration) + "s",
          angle: random(-90, 105) + "deg",
          drift: random(-65, 65) + "px",
          alpha: random(0.24, 0.52),
          tint: colors[i % colors.length],
          fill: i % 2 ? "none" : "#d4a2aa",
        };
        Object.entries(styles).forEach(([key, value]) =>
          node.style.setProperty("--" + key, value),
        );
        layer.append(node);
        if (kind === "petal") {
          const watermark = node.cloneNode(false);
          // Keep the more visible petals in the margins of narrow screens.
          const margin = i % 3 !== 0;
          const lane = margin ? (i % 2 ? random(0, 6) : random(94, 99)) : random(15, 85);
          watermark.style.setProperty("--left", lane + "%");
          watermark.style.setProperty("--alpha", margin ? "0.68" : "0.14");
          watermark.style.setProperty("--drift", random(-18, 18) + "px");
          paperPetals.append(watermark);
        }
      }
    });
  }
  populateAmbient();
  motion.addEventListener("change", populateAmbient);

  function scatterPetals(board = select(".artboard")) {
    if (
      (stage !== "opening" && stage !== "unlocking") ||
      motion.matches ||
      document.hidden ||
      !Element.prototype.animate
    )
      return;

    const scale = Math.min(board.clientWidth / 550, 1);
    for (let i = 0; i < 10; i++) {
      const heart = i % 4 === 0;
      if (!(heart ? content.decoration?.hearts : content.decoration?.petals))
        continue;
      const node = heart ? heartIcon() : document.createElement("i");
      node.classList.add("burst");
      if (!heart) node.classList.add("burst-petal");
      node.style.setProperty("--size", random(7, 15) + "px");
      node.style.setProperty("--tint", "#c98d96");
      node.setAttribute("aria-hidden", "true");
      board.append(node);
      const dx = random(-170, 170) * scale;
      const dy = random(-185, -55) * scale;
      const animation = node.animate(
        [
          { opacity: 0, transform: "scale(.3)" },
          { opacity: 0.8, offset: 0.18 },
          {
            opacity: 0,
            transform:
              "translate(" +
              dx +
              "px," +
              dy +
              "px) rotate(" +
              random(-140, 140) +
              "deg)",
          },
        ],
        {
          duration: random(900, 1450),
          easing: "cubic-bezier(.18,.55,.45,1)",
          fill: "forwards",
        },
      );
      animation.finished.then(
        () => node.remove(),
        () => node.remove(),
      );
    }
  }

  function setupMusic(settings) {
    if (!settings?.src) return null;
    const player = new Audio();
    let audioContext = null;
    let gainNode = null;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioContext = new AudioContextClass();
        gainNode = audioContext.createGain();
        gainNode.gain.value = 0;
        audioContext.createMediaElementSource(player).connect(gainNode);
        gainNode.connect(audioContext.destination);
      }
    } catch {
      audioContext = null;
      gainNode = null;
    }
    const control = select("#music");
    const label = select("#music-label");
    const configuredVolume = Number(settings.volume);
    const configuredStart = Number(settings.startTime);
    const startTime =
      settings.startTime !== undefined &&
      Number.isFinite(configuredStart) &&
      configuredStart >= 0
        ? configuredStart
        : 0;
    const target = Number.isFinite(configuredVolume)
      ? Math.max(0, Math.min(1, configuredVolume))
      : 0.32;
    let attempt = 0;
    let minimize;
    let initialSeekDone = false;
    let initialSeekPending = false;
    let initialSeekSettled = false;
    let resumeAfterSeek = false;
    let userPaused = true;
    let fadeStarted = false;
    let fadeElapsed = 0;
    let fadeLastFrame = 0;
    let fadeFrame = 0;
    const fadeDuration = Math.max(0, Number(settings.fadeInMs) || 0);
    const title =
      settings.title ||
      settings.src
        .split("/")
        .pop()
        .replace(/\.[^.]+$/, "");
    const description = [title, settings.artist].filter(Boolean).join(" — ");
    control.querySelector("strong").textContent = title;
    control.querySelector("small").textContent = settings.artist || "";
    control.title = description;
    player.loop = false;
    player.preload = "metadata";
    player.src = settings.src;
    player.volume = gainNode ? 1 : 0;

    function setPlaybackVolume(value) {
      const volume = Math.max(0, Math.min(1, value));
      if (gainNode && audioContext) {
        gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
      } else {
        player.volume = volume;
      }
    }

    function seekToStart() {
      if (initialSeekDone || !Number.isFinite(player.duration)) return false;
      player.currentTime = Math.min(startTime, player.duration);
      initialSeekDone = true;
      initialSeekPending = player.currentTime !== 0;
      initialSeekSettled = !initialSeekPending;
      return initialSeekPending;
    }

    player.addEventListener("loadedmetadata", seekToStart);
    player.addEventListener("seeked", () => {
      if (initialSeekPending) {
        initialSeekPending = false;
        initialSeekSettled = true;
      }
      if (resumeAfterSeek && !userPaused) {
        resumeAfterSeek = false;
        const resumeContext = audioContext?.state === "suspended"
          ? audioContext.resume()
          : Promise.resolve();
        const continuePlayback = player.paused ? player.play() : Promise.resolve();
        Promise.all([resumeContext, continuePlayback]).then(
          () => {
            if (userPaused) return;
            if (!fadeStarted) startFade();
            else setPlaybackVolume(target);
            reflect(true);
          },
          () => {
            reflect(false);
            select("#announcement").textContent =
              "Tap Play music to resume the soundtrack.";
          },
        );
      }
    });
    player.addEventListener("ended", () => {
      if (userPaused) return;
      const loopPoint = startTime < player.duration ? startTime : 0;
      if (!loopPoint) {
        player.currentTime = 0;
        player.play().catch(() => {});
        return;
      }
      resumeAfterSeek = true;
      player.currentTime = loopPoint;
    });

    function reflect(playing) {
      control.setAttribute("aria-pressed", String(playing));
      clearTimeout(minimize);
      control.classList.toggle("expanded", playing);
      if (playing)
        minimize = setTimeout(() => control.classList.remove("expanded"), 3800);
      control.setAttribute(
        "aria-label",
        (playing ? "Pause " : "Play ") + description,
      );
      label.textContent = playing ? "Pause music" : "Play music";
    }
    function stop() {
      attempt++;
      userPaused = true;
      player.pause();
      cancelAnimationFrame(fadeFrame);
      reflect(false);
    }
    function startFade() {
      if (fadeStarted) return;
      fadeStarted = true;
      if (!fadeDuration) {
        setPlaybackVolume(target);
        return;
      }
      resumeFade();
    }
    function resumeFade() {
      if (!fadeDuration || fadeElapsed >= fadeDuration || userPaused) return;
      fadeLastFrame = null;
      function advanceFade(now) {
        if (userPaused) return;
        // Frame timestamps can precede performance.now() during startup.
        // Use only successive animation-frame timestamps on this clock.
        if (fadeLastFrame !== null) fadeElapsed += Math.max(0, now - fadeLastFrame);
        fadeLastFrame = now;
        setPlaybackVolume(target * Math.min(1, fadeElapsed / fadeDuration));
        if (fadeElapsed < fadeDuration)
          fadeFrame = requestAnimationFrame(advanceFade);
      }
      fadeFrame = requestAnimationFrame(advanceFade);
    }
    function unavailable() {
      stop();
      control.disabled = true;
      label.textContent = "Music unavailable";
      control.setAttribute("aria-label", "Music unavailable");
      select("#announcement").textContent =
        "The audio file is unavailable. You can still read the letter.";
    }
    player.addEventListener("error", unavailable);
    async function play() {
      if (control.disabled || !player.paused) return;
      const request = ++attempt;
      try {
        userPaused = false;
        const resumeContext = audioContext?.state === "suspended"
          ? audioContext.resume()
          : Promise.resolve();
        if (!initialSeekDone && Number.isFinite(player.duration)) seekToStart();
        if (startTime > 0 && !initialSeekSettled) {
          setPlaybackVolume(0);
          resumeAfterSeek = true;
        } else if (startTime > 0 && player.currentTime < startTime - 0.25) {
          player.currentTime = Math.min(startTime, player.duration);
          setPlaybackVolume(0);
          resumeAfterSeek = true;
        } else if (fadeStarted) {
          setPlaybackVolume(target * Math.min(1, fadeElapsed / fadeDuration));
          resumeFade();
        } else setPlaybackVolume(0);
        // Call play and resume synchronously within the user's tap.
        const playback = player.play();
        await Promise.all([resumeContext, playback]);
        if (request !== attempt) return;
        if (!fadeStarted && !resumeAfterSeek) startFade();
        if (!resumeAfterSeek) reflect(true);
      } catch (error) {
        if (request !== attempt) return;
        if (error.name === "NotAllowedError" || error.name === "AbortError") {
          reflect(false);
          select("#announcement").textContent =
            "Tap Play music to start the soundtrack.";
        } else {
          reflect(false);
          select("#announcement").textContent =
            "Playback could not start. Tap Play music to try again.";
        }
      }
    }
    control.addEventListener("click", () => {
      if (player.paused) play();
      else if (audioContext?.state === "suspended") {
        audioContext.resume().then(
          () => {
            if (!fadeStarted) startFade();
            else resumeFade();
            reflect(true);
          },
          () => {
            reflect(false);
            select("#announcement").textContent =
              "Tap Play music again to resume the soundtrack.";
          },
        );
      } else stop();
    });
    return () => {
      control.hidden = false;
      document.body.classList.add("has-track");
      play();
    };
  }
  const startMusic = setupMusic(content.music);

  const gate = select("#gate");
  const gift = select("#gift");
  const entry = content.entrance;
  const input = select("#date-key");
  const form = select("#unlock-form");
  select("#gate-title").textContent = entry.headline;
  select("#gate-instruction").textContent = entry.instruction;
  select("#unlock").textContent = entry.button;
  const vine = makeVine();
  select("#gate-vine").append(vine);
  input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    select("#gate-error").textContent = "";
  });
  function finishUnlock() {
    if (stage !== "unlocking") return;
    stage = "sealed";
    gate.remove();
    gift.hidden = false;
    gift.inert = false;
    document.body.classList.remove("locked", "unsealing");
    window.scrollTo(0, 0);
    select("#opening-heading").focus({ preventScroll: true });
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (stage !== "locked") return;
    if (input.value !== entry.passcode) {
      input.setAttribute("aria-invalid", "true");
      select("#gate-error").textContent = entry.error;
      input.focus();
      return;
    }
    stage = "unlocking";
    form.inert = true;
    input.blur();
    // Keep playback in the original submit gesture, independent of reveal timing.
    startMusic?.();
    if (motion.matches) {
      finishUnlock();
      return;
    }
    document.body.classList.add("unsealing");
    vine.classList.add("in-view");
    scatterPetals(select(".keepsake"));
    setTimeout(() => {
      if (stage === "unlocking") gift.hidden = false;
    }, 950);
    setTimeout(finishUnlock, 1650);
  });
  motion.addEventListener("change", () => {
    if (motion.matches) finishUnlock();
  });

  function showLetter() {
    if (stage !== "opening") return;
    stage = "reading";
    document.body.classList.add("reading");
    opening.hidden = true;
    document.body.classList.remove("opening-now");
    letter.hidden = false;
    window.scrollTo(0, 0);
    select("#letter-heading").focus({ preventScroll: true });
    observeLetter();
  }

  function openLetter() {
    if (stage !== "sealed") return;
    stage = "opening";
    // A deadline also opens the letter if animation events are unavailable.
    window.setTimeout(showLetter, motion.matches ? 0 : 3800);
    all("#open-letter,#open-envelope").forEach((button) => {
      button.disabled = true;
    });
    document.body.classList.add("opening-now");
    if (!motion.matches) setTimeout(scatterPetals, 825);
  }
  select("#open-letter").addEventListener("click", openLetter);
  select("#open-envelope").addEventListener("click", openLetter);
  opening.addEventListener("animationend", (event) => {
    if (event.target === opening && event.animationName === "clear-desk")
      showLetter();
  });
  motion.addEventListener("change", () => {
    if (motion.matches && stage === "opening") showLetter();
  });
  document.addEventListener("visibilitychange", () => {
    document.body.classList.toggle("paused", document.hidden);
    if (document.hidden && stage === "opening") showLetter();
  });
})();
