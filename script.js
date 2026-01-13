console.log("TFJS version:", tf.version.tfjs);

let poseCounter = 0;
const poseThresholdFrames = 15;
let alreadyTriggered = false;

// ===== KNIPPERENDE OGEN =====
function blinkEyesLoop() {
  const eyes = document.querySelectorAll(".eye");
  setInterval(() => {
    eyes.forEach((e) => e.classList.add("blink"));
    setTimeout(() => eyes.forEach((e) => e.classList.remove("blink")), 200);
  }, 3000);
}
blinkEyesLoop();

// ===== TEACHABLE MACHINE POSE =====
const URL = "./my-pose-model/";
let model, webcam;

async function initPose() {
  const modelURL = URL + "model.json";
  const metadataURL = URL + "metadata.json";

  model = await tmPose.load(modelURL, metadataURL);
  console.log("✅ Pose model geladen");

  webcam = new tmPose.Webcam(400, 400, true);
  await webcam.setup();
  await webcam.play();

  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 400;
  canvas.id = "webcam-canvas";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const overlay = document.createElement("div");
  overlay.style.position = "absolute";
  overlay.style.top = "10px";
  overlay.style.left = "10px";
  overlay.style.backgroundColor = "rgba(0,0,0,0.5)";
  overlay.style.color = "white";
  overlay.style.padding = "10px 20px";
  overlay.style.borderRadius = "8px";
  overlay.style.fontSize = "18px";
  overlay.id = "pose-overlay";
  document.body.appendChild(overlay);

  requestAnimationFrame(loop);

  async function loop() {
    webcam.update();
    ctx.drawImage(webcam.canvas, 0, 0);
    await predict(overlay);
    requestAnimationFrame(loop);
  }
}

async function predict(overlay) {
  const { posenetOutput } = await model.estimatePose(webcam.webcam);
  const predictions = await model.predict(posenetOutput);

  let highest = predictions[0];
  for (let i = 1; i < predictions.length; i++) {
    if (predictions[i].probability > highest.probability) {
      highest = predictions[i];
    }
  }

  const TARGET_POSE_1 = "Linkerhand";
  const TARGET_POSE_2 = "Rechterhand";

  overlay.innerText = `Pose: ${highest.className} (${(
    highest.probability * 100
  ).toFixed(0)}%)`;

  if (
    (highest.className === TARGET_POSE_1 ||
      highest.className === TARGET_POSE_2) &&
    highest.probability > 0.85
  ) {
    poseCounter++;
  } else {
    poseCounter = 0;
  }

  if (poseCounter >= poseThresholdFrames && !alreadyTriggered) {
    alreadyTriggered = true;
    let countdown = 3;
    overlay.innerText = `Pose herkend! ${countdown}`;
    const interval = setInterval(() => {
      countdown--;
      if (countdown > 0) {
        overlay.innerText = `Pose herkend! ${countdown}`;
      } else {
        clearInterval(interval);
        window.location.href = "volgende.html";
      }
    }, 3000);
  }
}

initPose();
