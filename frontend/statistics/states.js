// Replace with your n8n Stats Webhook Production URL
// const STATS_URL = "https://prueba010.app.n8n.cloud/webhook-test/lingua-stats";

const STATS_URL = "https://prueba010.app.n8n.cloud/webhook/lingua-stats";


async function loadStats() {
    try {
        const res = await fetch(STATS_URL);
        if (!res.ok) throw new Error("Status " + res.status);

        const data = await res.json();

        // Summary cards
        document.getElementById("totalCount").textContent = data.total;
        document.getElementById("channelCount").textContent = Object.keys(data.byCanal).length;

        // Chart: messages by channel
        renderBarChart("canalChart", data.byCanal);

        // Chart: messages per day
        const dayData = {};
        data.byDay.labels.forEach((label, i) => {
            dayData[label] = data.byDay.values[i];
        });
        renderBarChart("dayChart", dayData);

    } catch (err) {
        document.getElementById("errorText").textContent =
            "Could not load statistics. Make sure the n8n webhook is active.";
        document.getElementById("errorBox").classList.remove("hidden");
    }
}

function renderBarChart(containerId, dataObj) {
    const container = document.getElementById(containerId);
    container.innerHTML = "";

    const entries = Object.entries(dataObj);
    if (entries.length === 0) {
        container.innerHTML = "<p style='color:#5a6a7a;font-size:0.9rem'>No data yet.</p>";
        return;
    }

    const max = Math.max(...entries.map(([, v]) => v));

    for (const [label, value] of entries) {
        const pct = max > 0 ? (value / max) * 100 : 0;

        const row = document.createElement("div");
        row.className = "bar-row";
        row.innerHTML = `
      <div class="bar-label" title="${label}">${label}</div>
      <div class="bar-track">
        <div class="bar-fill" style="width: ${pct}%">
          <span>${value}</span>
        </div>
      </div>
    `;
        container.appendChild(row);
    }
}

// Load on page open
loadStats();