
const STATE_COLORS = {
    "Browser": { bg: "var(--accent-lt)", text: "var(--accent)", bar: "#2d5be3" },
    "Comparer": { bg: "var(--purple-lt)", text: "var(--purple)", bar: "#5b3ec8" },
    "Discount seeker": { bg: "var(--amber-lt)", text: "var(--amber)", bar: "#b45c00" },
    "Cart abandoner": { bg: "var(--red-lt)", text: "var(--red)", bar: "#c0392b" },
    "Loyal customer": { bg: "var(--green-lt)", text: "var(--green)", bar: "#0f7a55" },
    "Unknown": { bg: "var(--surface-2)", text: "var(--ink-muted)", bar: "#888" }
};

const NUDGE_LABELS = {
    show_coupon: "Show coupon",
    show_comparison: "Show comparison",
    create_urgency: "Create urgency",
    send_reminder: "Send reminder",
    reward_loyalty: "Reward loyalty",
    personalize_feed: "Personalize feed"
};

const SESSIONS = [
    { id: 1, name: "Session #A12", events: ["page_view", "product_view", "scroll_deep", "search_query", "product_view", "filter_use", "session_long"], label: "Browser" },
    { id: 2, name: "Session #B07", events: ["product_view", "price_compare", "product_view", "filter_use", "price_compare", "wishlist_add", "review_read"], label: "Comparer" },
    { id: 3, name: "Session #C44", events: ["coupon_search", "product_view", "coupon_search", "add_to_cart", "checkout_start", "checkout_abandon"], label: "Discount seeker" },
    { id: 4, name: "Session #D19", events: ["add_to_cart", "checkout_start", "checkout_abandon", "page_view", "product_view"], label: "Cart abandoner" },
    { id: 5, name: "Session #E03", events: ["purchase", "repeat_purchase", "product_view", "add_to_cart", "purchase"], label: "Loyal customer" }
];

const ALL_EVENTS = [
    "page_view", "product_view", "add_to_cart", "remove_from_cart", "checkout_start",
    "checkout_abandon", "coupon_search", "price_compare", "wishlist_add", "search_query",
    "filter_use", "purchase", "repeat_purchase", "session_long", "scroll_deep", "review_read"
];

let customStream = [];
let cache = {};

function init() {
    // render session list
    document.getElementById("sessionList").innerHTML = SESSIONS.map(s => {
        const c = STATE_COLORS[s.label] || STATE_COLORS["Unknown"];
        return `<div class="session-item" id="si-${s.id}" onclick="selectSession(${s.id})">
      <div class="si-name">${s.name}</div>
      <div class="si-meta">${s.events.length} events</div>
      <span class="si-badge" style="background:${c.bg};color:${c.text}">${s.label}</span>
    </div>`;
    }).join("");

    // render event buttons
    document.getElementById("eventButtons").innerHTML = ALL_EVENTS.map(e =>
        `<button class="ev-toggle" id="evbtn-${e}" onclick="toggleEvent('${e}')">${e.replace(/_/g, " ")}</button>`
    ).join("");

    renderStream();
}

function toggleEvent(e) {
    const idx = customStream.indexOf(e);
    if (idx >= 0) {
        customStream.splice(idx, 1);
        document.getElementById("evbtn-" + e).classList.remove("on");
    } else {
        if (customStream.length >= 12) return;
        customStream.push(e);
        document.getElementById("evbtn-" + e).classList.add("on");
    }
    renderStream();
}

function resetStream() {
    customStream = [];
    ALL_EVENTS.forEach(e => document.getElementById("evbtn-" + e)?.classList.remove("on"));
    renderStream();
}

function renderStream() {
    const el = document.getElementById("simStream");
    if (!customStream.length) {
        el.innerHTML = '<span style="font-size:12px;color:var(--ink-muted)">No events selected</span>';
    } else {
        el.innerHTML = customStream.map(e => `<span class="ev-chip">${e.replace(/_/g, " ")}</span>`).join("");
    }
}

async function selectSession(id) {
    document.querySelectorAll(".session-item").forEach(el => el.classList.remove("active"));
    document.getElementById("si-" + id)?.classList.add("active");
    const s = SESSIONS.find(x => x.id === id);
    if (cache[id]) { renderResult(cache[id], s.name, s.events); return; }
    showLoading("Classifying " + s.name + "…");
    const result = await callGemini(s.events, s.name);
    cache[id] = result;
    hideLoading();
    renderResult(result, s.name, s.events);
}

async function classifyCustom() {
    if (!customStream.length) { alert("Select some events first."); return; }
    document.querySelectorAll(".session-item").forEach(el => el.classList.remove("active"));
    showLoading("Classifying custom session…");
    document.getElementById("classifyBtn").disabled = true;
    const result = await callGemini(customStream, "Custom session");
    hideLoading();
    document.getElementById("classifyBtn").disabled = false;
    renderResult(result, "Custom session", customStream);
}

function showLoading(msg) {
    document.getElementById("loadingText").textContent = msg;
    document.getElementById("loadingOverlay").style.display = "flex";
}
function hideLoading() {
    document.getElementById("loadingOverlay").style.display = "none";
}

async function callGemini(events, sessionName) {
    const prompt = `You are an ecommerce personalization engine. Classify this shopper session into exactly one state: Browser, Comparer, Discount seeker, Cart abandoner, or Loyal customer.

    Session: ${sessionName}
    Event stream: ${events.join(", ")}

    Respond ONLY with a valid JSON object (no markdown, no backticks):
    {
        "state": "<one of the 5 states>",
    "confidence": <integer 0-100>,
    "evidence": ["<point 1, max 12 words>","<point 2, max 12 words>","<point 3, max 12 words>"],
    "nudge": "<recommended site action in 1-2 sentences>",
    "nudge_type": "<one of:show_coupon, show_comparison, create_urgency, send_reminder, reward_loyalty, personalize_feed>",
    "alt_scores": {"Browser":<0-100>,"Comparer":<0-100>,"Discount seeker":<0-100>,"Cart abandoner":<0-100>,"Loyal customer":<0-100>}
}`;
    try {

        const API_KEY = "";

        // Demo mode (Public GitHub)
        if (!API_KEY) {

            return {

                state: "Demo Mode",

                confidence: 100,

                evidence: [

                    "Gemini API key removed for security",

                    "This is a public GitHub demo",

                    "Add your own API key to enable live AI"

                ],

                nudge: "Live AI classification is disabled in this public repository. Add a valid Gemini API key to enable real-time predictions.",

                nudge_type: "personalize_feed",

                alt_scores: {

                    Browser: 20,

                    Comparer: 20,

                    "Discount seeker": 20,

                    "Cart abandoner": 20,

                    "Loyal customer": 20

                }

            };

        }

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [
                                {
                                    text: prompt
                                }
                            ]
                        }
                    ]
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error(data);
            throw new Error("Gemini API Error");
        }

        const text = data.candidates[0].content.parts[0].text;

        return JSON.parse(
            text.replace(/```json|```/g, "").trim()
        );

    } catch (error) {

        console.error(error);

        return {

            state: "Unknown",

            confidence: 0,

            evidence: [

                "Unable to classify the shopper session",

                "Gemini API request failed",

                "Please check your API key or network connection"

            ],

            nudge: "Please try again after configuring a valid Gemini API key.",

            nudge_type: "personalize_feed",

            alt_scores: {

                Browser: 0,

                Comparer: 0,

                "Discount seeker": 0,

                "Cart abandoner": 0,

                "Loyal customer": 0

            }

        };

    }   // catch khatam

}   // 👈 YE NAYA BRACE ADD KARNA HAI

function renderResult(r, name, events) {

    const c = STATE_COLORS[r.state] || STATE_COLORS["Unknown"];
    const alts = Object.entries(r.alt_scores || {}).sort((a, b) => b[1] - a[1]);
    const evHtml = events.map(e =>
        `<span class="ev-chip">${e.replace(/_/g, " ")}</span>`
    ).join("");

    document.getElementById("resultArea").innerHTML = `
    <div class="result-head">

        <div>
            <div style="font-size:11px;color:var(--ink-muted);margin-bottom:4px">
                Classified state
            </div>

            <div class="result-state">${r.state}</div>

            <span
                style="
                    font-size:12px;
                    font-weight:500;
                    padding:4px 12px;
                    border-radius:20px;
                    background:${c.bg};
                    color:${c.text};
                    display:inline-block;
                    margin-top:8px;
                ">
                ${NUDGE_LABELS[r.nudge_type] || r.nudge_type}
            </span>
        </div>

        <div class="confidence-wrap">

            <div style="font-size:11px;color:var(--ink-muted);margin-bottom:2px">
                Confidence
            </div>

            <div class="conf-pct">${r.confidence}%</div>

            <div class="conf-track">
                <div class="conf-fill-bar"
                     style="width:${r.confidence}%;background:${c.bar}">
                </div>
            </div>

        </div>

    </div>

    <div class="result-section">

        <div class="rs-label">Event stream</div>

        <div class="stream-display">
            ${evHtml}
        </div>

    </div>

    <div class="result-section">

        <div class="rs-label">Evidence</div>

        <div class="evidence-list">

            ${(r.evidence || []).map(ev => `
                <div class="ev-item">
                    <span class="ev-check" style="color:${c.bar}">✓</span>
                    <span>${ev}</span>
                </div>
            `).join("")}

        </div>

    </div>

    <div class="result-section">

        <div class="rs-label">Recommended action</div>

        <div class="nudge-card"
             style="background:${c.bg};border-color:${c.bg};color:${c.text}">

            <div class="nudge-type">
                ${NUDGE_LABELS[r.nudge_type] || r.nudge_type}
            </div>

            ${r.nudge}

        </div>

    </div>

    <div class="result-section">

        <div class="rs-label">State probabilities</div>

        <div class="alt-rows">

            ${alts.map(([st, sc]) => {

        const cc = STATE_COLORS[st] || STATE_COLORS["Unknown"];

        return `
                <div class="alt-row">

                    <span class="alt-name">${st}</span>

                    <div class="alt-track">
                        <div class="alt-fill-bar"
                             style="width:${sc}%;background:${cc.bar}">
                        </div>
                    </div>

                    <span class="alt-num">${Math.round(sc)}%</span>

                </div>
                `;

    }).join("")}

        </div>

    </div>
    `;
}