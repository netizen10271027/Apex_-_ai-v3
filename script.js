const API_URL = "https://apex-ai.1alif02191190.workers.dev";

const form = document.getElementById("chatForm");
const input = document.getElementById("messageInput");
const conversation = document.getElementById("conversation");
const welcome = document.getElementById("welcome");
const sendBtn = document.getElementById("sendBtn");
const toast = document.getElementById("toast");
const fileInput = document.getElementById("fileInput");
const attachBtn = document.getElementById("attachBtn");

let selectedImage = null;
let isSending = false;

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function addMessage(text, role) {
  const node = document.createElement("div");
  node.className = `message ${role}`;
  node.textContent = text;
  conversation.appendChild(node);
  conversation.scrollTop = conversation.scrollHeight;
  return node;
}

function resizeInput() {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 140) + "px";
  sendBtn.style.display = (input.value.trim() || selectedImage) ? "grid" : "none";
}

function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("خواندن تصویر ناموفق بود."));
    reader.readAsDataURL(file);
  });
}

async function sendMessage() {
  const message = input.value.trim();
  if ((!message && !selectedImage) || isSending) return;

  if (welcome && welcome.isConnected) welcome.remove();

  let imageData = null;
  const imageFile = selectedImage;

  if (imageFile) {
    try {
      imageData = await fileToDataURL(imageFile);
    } catch (error) {
      notify(error.message);
      return;
    }
  }

  addMessage(
    message || (imageFile ? `لطفاً این تصویر را بررسی کن: ${imageFile.name}` : ""),
    "user"
  );

  input.value = "";
  selectedImage = null;
  fileInput.value = "";
  attachBtn.classList.remove("has-file");
  resizeInput();

  isSending = true;
  sendBtn.disabled = true;
  sendBtn.style.opacity = "0.55";
  const waiting = addMessage("در حال دریافت پاسخ از APEX AI…", "assistant");

  try {
    const payload = { message };
    if (imageData) {
      payload.image = imageData;
      payload.mimeType = imageFile.type || "image/jpeg";
    }

    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.ok) {
      throw new Error(data.error || data.details || `خطای سرور (${response.status})`);
    }

    waiting.textContent = data.reply || "پاسخی دریافت نشد.";
  } catch (error) {
    waiting.textContent =
      "اتصال به APEX AI ناموفق بود: " +
      (error.message || "خطای ناشناخته") +
      "\nلطفاً اتصال اینترنت و تنظیمات Worker را بررسی کن.";
  } finally {
    isSending = false;
    sendBtn.disabled = false;
    sendBtn.style.opacity = "1";
    conversation.scrollTop = conversation.scrollHeight;
  }
}

input.addEventListener("input", resizeInput);
input.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

form.addEventListener("submit", event => {
  event.preventDefault();
  sendMessage();
});

attachBtn.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", () => {
  const file = fileInput.files && fileInput.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    notify("فعلاً فقط می‌توانی تصویر ارسال کنی.");
    fileInput.value = "";
    return;
  }

  selectedImage = file;
  attachBtn.classList.add("has-file");
  notify("تصویر انتخاب شد: " + file.name);
  resizeInput();
});

document.getElementById("upgradeBtn").addEventListener("click", () =>
  notify("بخش اشتراک هنوز فعال نشده است.")
);
document.getElementById("menuBtn").addEventListener("click", () =>
  notify("تنظیمات در نسخه بعدی اضافه می‌شود.")
);
document.getElementById("historyBtn").addEventListener("click", () =>
  notify("گفتگوها در این نسخه ذخیره نمی‌شوند.")
);

// Check the Worker when the page loads.
fetch(API_URL)
  .then(response => response.json())
  .then(data => {
    if (data.ok) console.info("APEX AI Worker connected:", data.model || data.name);
  })
  .catch(() => console.warn("APEX AI Worker status check failed."));
