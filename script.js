const PRICE_FIX_VALUE = 120.0;
const FIX_DURATION_DAYS = 3;
const LIVE_UPDATE_INTERVAL_MS = 5000;

const START_DATE_KEY = 'gmm_demo_start_date';

const priceEl = document.getElementById('price');
const statusEl = document.getElementById('price-status');

function getStartDate() {
  let stored = localStorage.getItem(START_DATE_KEY);
  if (!stored) {
    stored = new Date().toISOString();
    localStorage.setItem(START_DATE_KEY, stored);
  }
  return new Date(stored);
}

const startDate = getStartDate();

function diffDays() {
  const now = new Date();
  return (now - startDate) / (1000 * 60 * 60 * 24);
}

// Створюємо масив дат та цін для 3 днів з фіксованою ціною 120
function generateFixedData() {
  const data = [];
  const labels = [];
  const start = new Date(startDate);
  for (let i = 0; i < FIX_DURATION_DAYS * 24; i++) {
    let hour = new Date(start.getTime() + i * 60 * 60 * 1000);
    labels.push(hour.toISOString().slice(0, 13) + ':00'); // формат YYYY-MM-DDTHH:00
    // Коливання ціни дуже малі, ±0.02$
    let price = PRICE_FIX_VALUE + (Math.random() * 0.04 - 0.02);
    data.push(+price.toFixed(2));
  }
  return { labels, data };
}

// Початкові дані
const fixedData = generateFixedData();

// Для "живих" даних — просто імітуємо невеликі коливання навколо 24-25
let liveData = [];
let liveLabels = [];

function generateLivePoint(lastTime) {
  const nextTime = new Date(lastTime.getTime() + 60 * 60 * 1000);
  const nextLabel = nextTime.toISOString().slice(0, 13) + ':00';
  // Генеруємо випадкову ціну в діапазоні 23.5 - 24.5
  const price = 23.5 + Math.random();
  return { time: nextTime, label: nextLabel, price: +price.toFixed(2) };
}

const ctx = document.getElementById('silverChart').getContext('2d');

const chartConfig = {
  type: 'line',
  data: {
    labels: fixedData.labels,
    datasets: [{
      label: 'Silver Price (XAG/USD)',
      data: fixedData.data,
      borderColor: '#2a8cff',
      backgroundColor: 'rgba(42, 140, 255, 0.3)',
      fill: true,
      pointRadius: 0,
      borderWidth: 2,
      tension: 0.2
    }]
  },
  options: {
    responsive: true,
    interaction: {
      mode: 'nearest',
      axis: 'x',
      intersect: false
    },
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: 'Date & Hour (UTC)'
        },
        ticks: {
          maxRotation: 45,
          minRotation: 45,
          maxTicksLimit: 12,
        }
      },
      y: {
        min: 110,
        max: 140,
        title: {
          display: true,
          text: 'Price (USD)'
        }
      }
    },
    plugins: {
      legend: {
        display: true,
        labels: {
          color: '#333',
          font: { weight: 'bold', size: 14 }
        }
      },
      tooltip: {
        mode: 'index',
        intersect: false,
      }
    }
  }
};

const silverChart = new Chart(ctx, chartConfig);

function updateCurrentPriceDisplay(price, status) {
  priceEl.textContent = `$${price}`;
  statusEl.textContent = status;
}

function startLiveUpdates() {
  // Після 3 днів додамо "живі" дані і будемо оновлювати графік
  let lastTime = new Date(fixedData.labels[fixedData.labels.length - 1] + ':00');

  function addLivePoint() {
    const point = generateLivePoint(lastTime);
    lastTime = point.time;

    liveLabels.push(point.label);
    liveData.push(point.price);

    // Обмежуємо довжину масиву, щоб не було занадто багато точок
    if (liveLabels.length > 50) {
      liveLabels.shift();
      liveData.shift();
    }

    // Об'єднуємо з фіксованими даними
    const combinedLabels = fixedData.labels.concat(liveLabels);
    const combinedData = fixedData.data.concat(liveData);

    silverChart.data.labels = combinedLabels;
    silverChart.data.datasets[0].data = combinedData;
    silverChart.update();

    updateCurrentPriceDisplay(point.price.toFixed(2), 'Live market price (XAG/USD)');
  }

  addLivePoint(); // перший виклик
  setInterval(addLivePoint, LIVE_UPDATE_INTERVAL_MS);
}

function startApp() {
  if (diffDays() < FIX_DURATION_DAYS) {
    // Фіксована ціна — беремо останню точку із fixedData
    const lastFixedPrice = fixedData.data[fixedData.data.length - 1].toFixed(2);
    updateCurrentPriceDisplay(lastFixedPrice, `Demo mode: fixed price near $${PRICE_FIX_VALUE}`);

    // Після закінчення 3 днів запускаємо живий графік
    const msLeft = (FIX_DURATION_DAYS - diffDays()) * 24 * 60 * 60 * 1000;
    setTimeout(() => {
      startLiveUpdates();
    }, msLeft);
  } else {
    // Якщо 3 дні вже минули — запускаємо живі дані відразу
    startLiveUpdates();
  }
}

window.onload = startApp;
