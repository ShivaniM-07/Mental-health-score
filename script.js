const API_URL = "https://mental-health-score-k4yd.onrender.com/predict"; // Change this to your FastAPI endpoint if needed.

const $ = id => document.getElementById(id);
const form = $("form"), button = $("submit"), panel = $("panel"), arc = $("arc");

// [value sent to API, label]. Values must match StudentData exactly.
const same = (...items) => items.map(v => [v, v]);
const options = {
  Gender: same("Female", "Male"),
  Academic_Level: same("High School", "Undergraduate", "Graduate"),
  Most_Used_Platform: [...same("Instagram", "Facebook", "Twitter", "Snapchat", "TikTok", "LinkedIn"),
    ["Youtube", "YouTube"], ["Whatsapp", "WhatsApp"], ["Wechat", "WeChat"], ["LINE", "LINE"], ["KakaoTalk", "KakaoTalk"], ["VKontake", "VKontakte"]],
  Purpose_Of_Use: same("Education", "Entertainment", "Networking", "News")
};
for (const [name, list] of Object.entries(options)) {
  const select = form.elements[name];
  select.add(new Option("Select", ""));
  list.forEach(([value, label]) => select.add(new Option(label, value)));
}

const numberFields = ["Age", "Avg_Daily_Usage_Hours", "Daily_Unlocks", "Study_Hours", "Physical_Activity_Hours", "Sleep_Hours_Per_Night"];

function show(title, message, value = 0, state = "") {
  panel.className = state;
  $("title").textContent = title;
  $("message").textContent = message;
  $("score").textContent = value.toFixed(value ? 2 : 1);
  arc.style.opacity = value ? 1 : 0;
  arc.style.strokeDashoffset = 100 - Math.min(10, Math.max(0, value)) * 10;
}

// Ignore a reply that arrives after the form has been edited or cleared.
let version = 0;
function clearResult() {
  version++;
  show("Your score will appear here", "Fill in the form and select “Predict my score”.");
}
form.addEventListener("input", clearResult);
form.addEventListener("reset", clearResult);

form.addEventListener("submit", async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  numberFields.forEach(name => data[name] = Number(data[name]));

  // Match the backend's country spelling, whatever the person typed.
  const typed = data.Country.trim();
  const known = [...$("countries").options].map(o => o.value);
  data.Country = known.find(c => c.toLowerCase() === typed.toLowerCase()) || typed;

  const sent = ++version;
  button.disabled = true;
  show("Reading your signal…", "Sending your answers to the model.", 0, "loading");

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(15000)
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(`The server returned ${response.status}. Check the FastAPI terminal.`);
    const value = body?.predicted_mental_health_score;
    if (typeof value !== "number") throw new Error("The server reply did not include a score.");
    if (sent === version) {
      show("Your predicted score", "This is the model’s estimate for the day you described.", value);
      if (window.innerWidth <= 800) panel.scrollIntoView({ behavior: "smooth" });
    }
  } catch (error) {
    if (sent !== version) return;
    const offline = error.name === "TypeError" || error.name === "TimeoutError";
    show("Prediction failed", offline
      ? "No readable reply from the API. Check the FastAPI terminal on port 8000 for errors."
      : error.message, 0, "error");
  } finally {
    button.disabled = false;
  }
});
