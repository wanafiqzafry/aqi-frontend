import { useEffect, useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend
);

//const API_BASE = "http://127.0.0.1:5056";
const API_BASE = import.meta.env.VITE_API_BASE;


/* ---------------- HELPERS ---------------- */

const toTitleCase = str =>
  str
    ? str.split(" ").map(w => w[0].toUpperCase() + w.slice(1)).join(" ")
    : "";

const formatDate = d =>
  new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });

const AQI_LEVELS = [
  {
    max: 50,
    label: "Good",
    color: "#2e7d32",
    general: "Air quality is good. Ideal for outdoor activities.",
    sensitive: "No health impacts expected."
  },
  {
    max: 100,
    label: "Moderate",
    color: "#f9a825",
    general: "Air quality is acceptable. Outdoor activities are fine.",
    sensitive: "Sensitive individuals should reduce prolonged exertion."
  },
  {
    max: 150,
    label: "Unhealthy for Sensitive Groups",
    color: "#ef6c00",
    general: "Some pollutants may affect vulnerable individuals.",
    sensitive: "Avoid prolonged or heavy outdoor activities."
  },
  {
    max: 200,
    label: "Unhealthy",
    color: "#c62828",
    general: "Everyone should reduce prolonged outdoor exertion.",
    sensitive: "Stay indoors and avoid physical activity."
  },
  {
    max: 999,
    label: "Very Unhealthy",
    color: "#6a1b9a",
    general: "Health alert: everyone may experience serious effects.",
    sensitive: "Remain indoors at all times."
  }
];

const POLLUTANTS = [
  {
    key: "pm2_5_mean",
    name: "PM2.5 (µg/m³)",
    color: "#455a64",
    limit: 15,
    desc: "Fine particles penetrate deep into the lungs.",
    epa: "Causes respiratory irritation and heart problems."
  },
  {
    key: "ozone_mean",
    name: "Ozone (µg/m³)",
    color: "#7b1fa2",
    limit: 70,
    desc: "Ground-level ozone irritates airways and reduces lung function.",
    epa: "Triggers asthma attacks and chest pain."
  },
  {
    key: "pm10_mean",
    name: "PM10 (µg/m³)",
    color: "#5d4037",
    limit: 45,
    desc: "Coarse particles affect upper respiratory tract.",
    epa: "Causes coughing and airway irritation."
  },
  {
    key: "carbon_monoxide_mean",
    name: "CO (µg/m³)",
    color: "#2e7d32",
    limit: 4000,
    desc: "Reduces oxygen delivery in the bloodstream.",
    epa: "High levels cause dizziness and fatigue."
  },
  {
    key: "sulphur_dioxide_mean",
    name: "SO₂ (µg/m³)",
    color: "#ef6c00",
    limit: 75,
    desc: "Irritates lungs and aggravates asthma.",
    epa: "Triggers bronchoconstriction and wheezing."
  },
  {
    key: "nitrogen_dioxide_mean",
    name: "NO₂ (µg/m³)",
    color: "#c62828",
    limit: 53,
    desc: "Inflames airways and reduces lung function.",
    epa: "Increases risk of respiratory infections."
  }
];

/* ---------------- APP ---------------- */

export default function App() {
  const [cities, setCities] = useState([]);
  const [city, setCity] = useState("");
  const [trend, setTrend] = useState([]);
  const [pollutants, setPollutants] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);

  /* Load cities */
  useEffect(() => {
    fetch(`${API_BASE}/api/cities`)
      .then(r => r.json())
      .then(d => {
        setCities(d);
        setCity(d[0]);
      });
  }, []);

  /* AQI trend */
  useEffect(() => {
    if (!city) return;
    fetch(`${API_BASE}/api/aqi/trend/${city}`)
      .then(r => r.json())
      .then(setTrend);
  }, [city]);

  /* Pollutant means */
  useEffect(() => {
    if (!city) return;
    fetch(`${API_BASE}/api/pollutant/mean/${city}`)
      .then(r => r.json())
      .then(setPollutants);
  }, [city]);

  /* Predict AQI */
  const predictAQI = () => {
    setLoading(true);
    setPrediction(null);

    fetch(`${API_BASE}/api/predict/${city}`, { method: "POST" })
      .then(r => r.json())
      .then(d => {
        setPrediction(Math.round(d.predicted_aqi));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  const level =
    prediction != null
      ? AQI_LEVELS.find(l => prediction <= l.max)
      : null;

  /* AQI chart */
  const aqiChart = {
    labels: trend.map(d => formatDate(d.date)),
    datasets: [
      {
        data: trend.map(d => d.aqi),
        borderColor: "#1976d2",
        tension: 0,
        pointRadius: 4
      }
    ]
  };

  const chartOptions = {
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    }
  };

  /* Pollutant chart */
  const pollutantChart = p => ({
    labels: pollutants.map(d => formatDate(d.date)),
    datasets: [
      {
        data: pollutants.map(d => d[p.key]),
        borderColor: p.color,
        tension: 0,
        pointRadius: 3
      },
      {
        data: pollutants.map(() => p.limit),
        borderColor: "#d32f2f",
        borderDash: [6, 6],
        pointRadius: 0
      }
    ]
  });

  const pollutantOptions = p => ({
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        displayColors: false,
        padding: 12,
        maxWidth: 340,
        bodyFont: { size: 11 },
        callbacks: {
          title: ctx => ctx[0].label,
          label: ctx => `Value: ${ctx.raw} µg/m³`,
          afterBody: () => [
            "",
            p.desc,
            "",
            "⚠ EPA Warning:",
            p.epa
          ]
        }
      }
    },
    scales: {
      y: { beginAtZero: true }
    }
  });

  const card = {
    background: "#fff",
    borderRadius: 12,
    padding: 20,
    boxShadow: "0 6px 14px rgba(0,0,0,0.08)"
  };

  return (
    <div style={{ padding: 24, background: "linear-gradient(#e6f2ff,#f5fbff)" }}>
      <h1>USA Cities AQI Predictor</h1>

      {/* City selector */}
      <div style={{ ...card, marginBottom: 24 }}>
        <b>City:</b>{" "}
        <select value={city} onChange={e => setCity(e.target.value)}>
          {cities.map(c => (
            <option key={c} value={c}>{toTitleCase(c)}</option>
          ))}
        </select>
      </div>

      {/* AQI + Prediction */}
      <div style={{ display: "flex", gap: 24 }}>
        <div style={{ ...card, flex: 1 }}>
          <h2>AQI Trend (Last 7 Days)</h2>
          <div style={{ height: 260 }}>
            <Line data={aqiChart} options={chartOptions} />
          </div>
        </div>

        <div style={{ ...card, width: 360 }}>
          <h2>Predict Today’s AQI</h2>
          <button onClick={predictAQI} disabled={loading}>
            {loading ? "Predicting..." : "Predict AQI"}
          </button>

          {prediction != null && (
            <div style={{ marginTop: 16 }}>
              <h3>Predicted AQI: {prediction}</h3>
              <div
                style={{
                  padding: "6px 12px",
                  borderRadius: 12,
                  background: level.color,
                  color: "#fff",
                  display: "inline-block"
                }}
              >
                {level.label}
              </div>

              <p><b>General Population:</b> {level.general}</p>
              <p><b>Sensitive Groups:</b> {level.sensitive}</p>
            </div>
          )}
        </div>
      </div>

      {/* Pollutants */}
      <h2 style={{ marginTop: 40 }}>Historical Pollutant Trend</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 24 }}>
        {POLLUTANTS.map(p => (
          <div key={p.key} style={card}>
            <h4>{p.name}</h4>
            <div style={{ height: 220 }}>
              <Line
                data={pollutantChart(p)}
                options={pollutantOptions(p)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
