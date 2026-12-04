const STORAGE_KEYS = {
  entries: "nutritrack.entries",
  goals: "nutritrack.goals",
  water: "nutritrack.water",
  weight: "nutritrack.weight",
  theme: "nutritrack.theme"
};

const defaultGoals = {
  calories: 2200,
  protein: 150,
  carbs: 275,
  fat: 70,
  fibre: 30,
  water: 8
};

const foodLibrary = [
  { name: "Chicken breast", calories: 165, protein: 31, carbs: 0, fat: 3.6, fibre: 0 },
  { name: "Egg", calories: 78, protein: 6.3, carbs: 0.6, fat: 5.3, fibre: 0 },
  { name: "Boiled rice", calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fibre: 0.4 },
  { name: "Oats", calories: 389, protein: 16.9, carbs: 66.3, fat: 6.9, fibre: 10.6 },
  { name: "Banana", calories: 89, protein: 1.1, carbs: 22.8, fat: 0.3, fibre: 2.6 },
  { name: "Apple", calories: 52, protein: 0.3, carbs: 13.8, fat: 0.2, fibre: 2.4 },
  { name: "Greek yoghurt", calories: 59, protein: 10, carbs: 3.6, fat: 0.4, fibre: 0 },
  { name: "Milk", calories: 61, protein: 3.2, carbs: 4.8, fat: 3.3, fibre: 0 },
  { name: "Peanut butter", calories: 588, protein: 25, carbs: 20, fat: 50, fibre: 6 },
  { name: "Broccoli", calories: 34, protein: 2.8, carbs: 6.6, fat: 0.4, fibre: 2.6 },
  { name: "Roti", calories: 120, protein: 3, carbs: 24, fat: 1.5, fibre: 3 },
  { name: "Dal", calories: 116, protein: 9, carbs: 20, fat: 0.5, fibre: 7 }
];

const elements = {
  date: document.getElementById("selected-date"),
  entriesList: document.getElementById("entries-list"),
  quickStats: document.getElementById("quick-stats"),
  nutritionProgress: document.getElementById("nutrition-progress"),
  calorieProgress: document.getElementById("calorie-progress"),
  calorieText: document.getElementById("calorie-progress-text"),
  calorieStatus: document.getElementById("calorie-status"),
  waterProgress: document.getElementById("water-progress"),
  waterText: document.getElementById("water-text"),
  toast: document.getElementById("toast")
};

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function changeSelectedDate(days) {
  const date = parseDate(elements.date.value);
  date.setDate(date.getDate() + days);
  elements.date.value = getLocalDateString(date);
  render();
}

function read(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getEntries() {
  return read(STORAGE_KEYS.entries, []);
}

function getGoals() {
  return { ...defaultGoals, ...read(STORAGE_KEYS.goals, {}) };
}

function getWater() {
  return read(STORAGE_KEYS.water, {});
}

function getWeights() {
  return read(STORAGE_KEYS.weight, []);
}

function formatNumber(value) {
  return Number(value.toFixed(1)).toString();
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

function calculateTotals(entries) {
  return entries.reduce((totals, entry) => {
    totals.calories += Number(entry.calories) || 0;
    totals.protein += Number(entry.protein) || 0;
    totals.carbs += Number(entry.carbs) || 0;
    totals.fat += Number(entry.fat) || 0;
    totals.fibre += Number(entry.fibre) || 0;
    return totals;
  }, { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 });
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    elements.toast.classList.remove("show");
  }, 2600);
}

function getDayEntries() {
  return getEntries().filter(entry => entry.date === elements.date.value);
}

function renderDashboard() {
  const goals = getGoals();
  const totals = calculateTotals(getDayEntries());
  const caloriePercentage = goals.calories
    ? Math.round((totals.calories / goals.calories) * 100)
    : 0;

  elements.calorieText.textContent =
    `${formatNumber(totals.calories)} / ${formatNumber(goals.calories)} kcal`;
  elements.calorieStatus.textContent = `${caloriePercentage}%`;
  elements.calorieProgress.style.width =
    `${Math.min(caloriePercentage, 100)}%`;

  const remaining = goals.calories - totals.calories;
  const remainingText = remaining >= 0
    ? `${formatNumber(remaining)} kcal remaining`
    : `${formatNumber(Math.abs(remaining))} kcal over`;

  elements.quickStats.innerHTML = `
    <div class="stat-card">
      <span>Remaining</span>
      <strong>${remainingText}</strong>
    </div>
    <div class="stat-card">
      <span>Entries</span>
      <strong>${getDayEntries().length}</strong>
    </div>
    <div class="stat-card">
      <span>Protein</span>
      <strong>${formatNumber(totals.protein)} g</strong>
    </div>
    <div class="stat-card">
      <span>Fibre</span>
      <strong>${formatNumber(totals.fibre)} g</strong>
    </div>
  `;

  const nutrientConfig = [
    { key: "protein", name: "Protein", unit: "g", color: "#2563eb" },
    { key: "carbs", name: "Carbs", unit: "g", color: "#f59e0b" },
    { key: "fat", name: "Fat", unit: "g", color: "#ef4444" },
    { key: "fibre", name: "Fibre", unit: "g", color: "#10b981" }
  ];

  elements.nutritionProgress.innerHTML = nutrientConfig.map(nutrient => {
    const percentage = goals[nutrient.key]
      ? Math.round((totals[nutrient.key] / goals[nutrient.key]) * 100)
      : 0;

    return `
      <div class="nutrient-card">
        <div class="nutrient-card-header">
          <strong>${nutrient.name}</strong>
          <span>${Math.min(percentage, 999)}%</span>
        </div>
        <strong>${formatNumber(totals[nutrient.key])} / ${formatNumber(goals[nutrient.key])} ${nutrient.unit}</strong>
        <div class="progress-track" style="margin-top:12px">
          <div class="progress-fill" style="width:${Math.min(percentage, 100)}%;background:${nutrient.color}"></div>
        </div>
      </div>
    `;
  }).join("");

  const water = getWater();
  const waterCount = water[elements.date.value] || 0;
  elements.waterText.textContent =
    `${waterCount} / ${goals.water} glasses`;
  elements.waterProgress.style.width =
    `${Math.min(goals.water ? (waterCount / goals.water) * 100 : 0, 100)}%`;

  renderEntries();
}

function renderEntries() {
  const dayEntries = getDayEntries();

  if (!dayEntries.length) {
    elements.entriesList.innerHTML =
      '<p class="empty">No entries for this date.</p>';
    return;
  }

  const groups = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snack: []
  };

  dayEntries.forEach(entry => {
    if (groups[entry.meal]) {
      groups[entry.meal].push(entry);
    } else {
      groups.snack.push(entry);
    }
  });

  elements.entriesList.innerHTML = Object.entries(groups)
    .map(([meal, entries]) => {
      if (!entries.length) return "";

      const totals = calculateTotals(entries);

      return `
        <div class="meal-group">
          <div class="meal-title">
            <strong>${escapeHtml(meal === "snack" ? "Snacks" : meal)}</strong>
            <span>${formatNumber(totals.calories)} kcal</span>
          </div>
          ${entries.map(createEntryRow).join("")}
        </div>
      `;
    })
    .join("");
}

function createEntryRow(entry) {
  return `
    <div class="entry-row">
      <strong>${escapeHtml(entry.name)}</strong>
      <span>${formatNumber(entry.calories)} kcal</span>
      <span>P ${formatNumber(entry.protein)} g</span>
      <span>C ${formatNumber(entry.carbs)} g</span>
      <span>F ${formatNumber(entry.fat)} g</span>
      <span>Fi ${formatNumber(entry.fibre)} g</span>
      <button class="delete-entry" data-delete="${entry.id}" type="button">Delete</button>
    </div>
  `;
}

function renderHistory() {
  const goals = getGoals();
  const chart = document.getElementById("history-chart");
  const table = document.getElementById("history-table");
  const entries = getEntries();
  const days = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - offset);
    days.push(getLocalDateString(date));
  }

  const summaries = days.map(date => ({
    date,
    totals: calculateTotals(entries.filter(entry => entry.date === date))
  }));

  const maximumCalories = Math.max(
    goals.calories,
    ...summaries.map(summary => summary.totals.calories)
  );

  chart.innerHTML = summaries.map(summary => {
    const calories = summary.totals.calories;
    const height = maximumCalories
      ? Math.max((calories / maximumCalories) * 210, 4)
      : 4;
    const label = parseDate(summary.date).toLocaleDateString(undefined, {
      weekday: "short"
    });

    return `
      <div class="chart-column">
        <div class="chart-bar" style="height:${height}px">
          <span>${formatNumber(calories)}</span>
        </div>
        <div class="chart-label">${label}</div>
      </div>
    `;
  }).join("");

  table.innerHTML = summaries.map(summary => `
    <tr>
      <td>${summary.date}</td>
      <td>${formatNumber(summary.totals.calories)} kcal</td>
      <td>${formatNumber(summary.totals.protein)} g</td>
      <td>${formatNumber(summary.totals.carbs)} g</td>
      <td>${formatNumber(summary.totals.fat)} g</td>
      <td>${formatNumber(summary.totals.fibre)} g</td>
    </tr>
  `).reverse().join("");
}

function renderFoodLibrary(query = "") {
  const container = document.getElementById("food-library");
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = foodLibrary.filter(food =>
    food.name.toLowerCase().includes(normalizedQuery)
  );

  container.innerHTML = filtered.map(food => `
    <article class="food-card">
      <h3>${escapeHtml(food.name)}</h3>
      <p>${food.calories} kcal · P ${food.protein}g · C ${food.carbs}g</p>
      <p>F ${food.fat}g · Fibre ${food.fibre}g</p>
      <button class="secondary-button add-library-food" data-food="${escapeHtml(food.name)}">
        Add to today
      </button>
    </article>
  `).join("") || '<p class="empty">No matching foods found.</p>';
}

function renderQuickFoods() {
  const container = document.getElementById("quick-foods");

  container.innerHTML = foodLibrary.slice(0, 6).map(food => `
    <button type="button" class="quick-food" data-food="${escapeHtml(food.name)}">
      <strong>${escapeHtml(food.name)}</strong>
      <span>${food.calories} kcal</span>
    </button>
  `).join("");
}

function fillFood(food) {
  document.getElementById("food-name").value = food.name;
  document.getElementById("calories").value = food.calories;
  document.getElementById("protein").value = food.protein;
  document.getElementById("carbs").value = food.carbs;
  document.getElementById("fat").value = food.fat;
  document.getElementById("fibre").value = food.fibre;
  document.getElementById("entry-form").scrollIntoView({ behavior: "smooth" });
  document.getElementById("food-name").focus();
}

function renderGoals() {
  const goals = getGoals();
  document.getElementById("goal-calories").value = goals.calories;
  document.getElementById("goal-protein").value = goals.protein;
  document.getElementById("goal-carbs").value = goals.carbs;
  document.getElementById("goal-fat").value = goals.fat;
  document.getElementById("goal-fibre").value = goals.fibre;
  document.getElementById("goal-water").value = goals.water;
}

function renderWeights() {
  const weights = getWeights();
  const unit = weights.length ? weights[0].unit : "kg";
  document.getElementById("weight-unit").value = unit;

  document.getElementById("weight-history").innerHTML =
    [...weights].reverse().slice(0, 10).map(record => `
      <div class="weight-row">
        <strong>${record.value} ${record.unit}</strong>
        <span>${record.date}</span>
      </div>
    `).join("") || '<p class="empty">No weight records yet.</p>';
}

function addEntry(entry) {
  const entries = getEntries();
  entries.push({
    id: crypto.randomUUID(),
    date: elements.date.value,
    createdAt: new Date().toISOString(),
    ...entry
  });
  write(STORAGE_KEYS.entries, entries);
  render();
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportJSON() {
  const backup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    entries: getEntries(),
    goals: getGoals(),
    water: getWater(),
    weight: getWeights()
  };

  downloadFile(
    `nutritrack-backup-${getLocalDateString()}.json`,
    JSON.stringify(backup, null, 2),
    "application/json"
  );
  showToast("JSON backup exported.");
}

function exportCSV() {
  const entries = getEntries();
  const headers = [
    "date",
    "meal",
    "name",
    "calories",
    "protein",
    "carbs",
    "fat",
    "fibre"
  ];

  const escapeCSV = value => `"${String(value).replaceAll('"', '""')}"`;

  const lines = [
    headers.join(","),
    ...entries.map(entry => [
      entry.date,
      entry.meal,
      entry.name,
      entry.calories,
      entry.protein,
      entry.carbs,
      entry.fat,
      entry.fibre
    ].map(escapeCSV).join(","))
  ];

  downloadFile(
    `nutrition-entries-${getLocalDateString()}.csv`,
    lines.join("\n"),
    "text/csv"
  );
  showToast("CSV exported.");
}

function render() {
  renderDashboard();
  renderHistory();
  renderQuickFoods();
  renderGoals();
  renderWeights();
  renderFoodLibrary(document.getElementById("food-search").value);
}

document.querySelectorAll(".nav-button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-button").forEach(item =>
      item.classList.remove("active")
    );
    document.querySelectorAll(".view").forEach(view =>
      view.classList.remove("active")
    );

    button.classList.add("active");
    document.getElementById(`${button.dataset.view}-view`).classList.add("active");
    document.getElementById("page-title").textContent =
      button.textContent;
  });
});

document.getElementById("entry-form").addEventListener("submit", event => {
  event.preventDefault();

  addEntry({
    name: document.getElementById("food-name").value.trim(),
    meal: document.getElementById("meal-type").value,
    calories: Number(document.getElementById("calories").value),
    protein: Number(document.getElementById("protein").value),
    carbs: Number(document.getElementById("carbs").value),
    fat: Number(document.getElementById("fat").value),
    fibre: Number(document.getElementById("fibre").value)
  });

  event.target.reset();
  showToast("Entry added.");
});

elements.entriesList.addEventListener("click", event => {
  const button = event.target.closest("[data-delete]");
  if (!button) return;

  const entries = getEntries().filter(entry => entry.id !== button.dataset.delete);
  write(STORAGE_KEYS.entries, entries);
  render();
  showToast("Entry deleted.");
});

document.getElementById("quick-foods").addEventListener("click", event => {
  const button = event.target.closest("[data-food]");
  if (!button) return;
  const food = foodLibrary.find(item => item.name === button.dataset.food);
  if (food) fillFood(food);
});

document.getElementById("food-library").addEventListener("click", event => {
  const button = event.target.closest("[data-food]");
  if (!button) return;
  const food = foodLibrary.find(item => item.name === button.dataset.food);
  if (food) fillFood(food);
});

document.getElementById("food-search").addEventListener("input", event => {
  renderFoodLibrary(event.target.value);
});

document.getElementById("previous-day").addEventListener("click", () =>
  changeSelectedDate(-1)
);
document.getElementById("next-day").addEventListener("click", () =>
  changeSelectedDate(1)
);
elements.date.addEventListener("change", render);

document.getElementById("today-button").addEventListener("click", () => {
  elements.date.value = getLocalDateString();
  render();
});

document.getElementById("add-water").addEventListener("click", () => {
  const water = getWater();
  water[elements.date.value] = (water[elements.date.value] || 0) + 1;
  write(STORAGE_KEYS.water, water);
  renderDashboard();
});

document.getElementById("remove-water").addEventListener("click", () => {
  const water = getWater();
  water[elements.date.value] = Math.max(
    (water[elements.date.value] || 0) - 1,
    0
  );
  write(STORAGE_KEYS.water, water);
  renderDashboard();
});

document.getElementById("clear-day").addEventListener("click", () => {
  if (!confirm("Clear all entries and water for this date?")) return;

  write(
    STORAGE_KEYS.entries,
    getEntries().filter(entry => entry.date !== elements.date.value)
  );

  const water = getWater();
  delete water[elements.date.value];
  write(STORAGE_KEYS.water, water);

  render();
  showToast("Day cleared.");
});

document.getElementById("save-goals").addEventListener("click", () => {
  const goals = {
    calories: Number(document.getElementById("goal-calories").value),
    protein: Number(document.getElementById("goal-protein").value),
    carbs: Number(document.getElementById("goal-carbs").value),
    fat: Number(document.getElementById("goal-fat").value),
    fibre: Number(document.getElementById("goal-fibre").value),
    water: Number(document.getElementById("goal-water").value)
  };

  if (Object.values(goals).some(value => !Number.isFinite(value) || value <= 0)) {
    showToast("Every goal must be greater than zero.");
    return;
  }

  write(STORAGE_KEYS.goals, goals);
  render();
  showToast("Goals saved.");
});

document.getElementById("save-weight").addEventListener("click", () => {
  const value = Number(document.getElementById("weight-value").value);
  if (!value || value <= 0) {
    showToast("Enter a valid weight.");
    return;
  }

  const weights = getWeights();
  weights.push({
    value,
    unit: document.getElementById("weight-unit").value,
    date: getLocalDateString()
  });
  write(STORAGE_KEYS.weight, weights);
  renderWeights();
  document.getElementById("weight-value").value = "";
  showToast("Weight saved.");
});

document.getElementById("export-json").addEventListener("click", exportJSON);
document.getElementById("export-csv").addEventListener("click", exportCSV);

document.getElementById("import-json").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const backup = JSON.parse(await file.text());

    if (!Array.isArray(backup.entries)) {
      throw new Error("Invalid backup format.");
    }

    write(STORAGE_KEYS.entries, backup.entries);
    write(STORAGE_KEYS.goals, backup.goals || defaultGoals);
    write(STORAGE_KEYS.water, backup.water || {});
    write(STORAGE_KEYS.weight, backup.weight || []);
    render();
    showToast("Backup imported.");
  } catch {
    showToast("Could not import this backup.");
  }

  event.target.value = "";
});

document.getElementById("theme-button").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  write(STORAGE_KEYS.theme, document.body.classList.contains("dark") ? "dark" : "light");
});

const savedTheme = read(STORAGE_KEYS.theme, "light");
if (savedTheme === "dark") {
  document.body.classList.add("dark");
}

elements.date.value = getLocalDateString();
render();