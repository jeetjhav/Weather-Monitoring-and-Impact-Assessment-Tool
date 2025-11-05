{
  /* This file contains the settings menu which allows users to adjust risk calculation parameters */
}
import { useState, useEffect } from "react";
import "../SettingsMenu.css";

export default function SettingsMenu({ isOpen, onClose, settings, onSave }) {
  const [formData, setFormData] = useState(settings);

  useEffect(() => {
    if (isOpen) {
      setFormData(settings);
    }
  }, [isOpen, settings]);

  // Add input changes to the form data to display edited values
  const handleChange = (category, key, value) => {
    const parsedValue = parseFloat(value) || 0;
    const updatedFormData = { ...formData };
    updatedFormData[category] = { ...updatedFormData[category] };
    updatedFormData[category][key] = parsedValue;
    setFormData(updatedFormData);
  };

  const handleReset = () => {
    const defaults = {
      temperature: {
        safeMin: 5,
        safeMax: 36,
        mediumMax: 41,
        high_cold: -20,
        high_hot: 48,
      },
      wind: { low: 8, medium: 13, mediumHigh: 18 },
      gust: { low: 5, medium: 8, mediumHigh: 13 },
      weights: { low: 1, medium: 3, mediumHigh: 5, high: 8 },
      //thresholds: { medium: 4, mediumHigh: 8, high: 12 },
      zones: { us: 5, europe: 10, alaska: 5, hawaii: 5 },
    };
    setFormData(defaults);
  };

  const validateSettings = () => {
    const errors = [];

    // Temp validation
    if (formData.temperature.safeMin >= formData.temperature.safeMax) {
      errors.push("Temperature safe min must be less than safe max.");
    }
    if (formData.temperature.safeMax >= formData.temperature.mediumMax) {
      errors.push("Temperature safe max must be less than medium max.");
    }
    if (formData.temperature.high_cold >= formData.temperature.safeMin) {
      errors.push("Temperature high cold must be less than safe min.");
    }
    if (formData.temperature.high_hot <= formData.temperature.mediumMax) {
      errors.push("Temperature high hot must be greater than medium max.");
    }

    // Wind validation
    if (formData.wind.low >= formData.wind.medium) {
      errors.push("Wind low must be less than medium.");
    }
    if (formData.wind.medium >= formData.wind.mediumHigh) {
      errors.push("Wind medium must be less than medium-high.");
    }

    // Gust validation
    if (formData.gust.low >= formData.gust.medium) {
      errors.push("Gust low must be less than medium.");
    }
    if (formData.gust.medium >= formData.gust.mediumHigh) {
      errors.push("Gust medium must be less than medium-high.");
    }

    // Weights must be positive
    if (
      formData.weights.low <= 0 ||
      formData.weights.medium <= 0 ||
      formData.weights.mediumHigh <= 0 ||
      formData.weights.high <= 0
    ) {
      errors.push("All risk score weights must be positive values.");
    }

    // Zone sizes must be positive
    if (
      formData.zones.us <= 0 ||
      formData.zones.europe <= 0 ||
      formData.zones.alaska <= 0 ||
      formData.zones.hawaii <= 0
    ) {
      errors.push("All zone sizes must be positive values.");
    }

    return errors;
  };

  const handleSave = () => {
    const errors = validateSettings();

    if (errors.length > 0) {
      alert(
        "Please fix the following errors before saving:\n" + errors.join("\n")
      );
      return;
    }

    onSave(formData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>Risk Calculation Settings</h2>
          <button className="settings-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="settings-content">
          <p className="settings-note">
            WARNING: Adjusting these values will change how weather risks are
            calculated for all flights. Changes take effect immediately on Save.
          </p>

          {/* Temperature */}
          <div className="settings-section">
            <h3>Temperature (°C)</h3>
            <div className="settings-grid">
              <label>
                Safe Min:
                <input
                  type="number"
                  value={formData.temperature.safeMin}
                  onChange={(e) =>
                    handleChange("temperature", "safeMin", e.target.value)
                  }
                />
              </label>
              <label>
                Safe Max:
                <input
                  type="number"
                  value={formData.temperature.safeMax}
                  onChange={(e) =>
                    handleChange("temperature", "safeMax", e.target.value)
                  }
                />
              </label>
              <label>
                Medium Max:
                <input
                  type="number"
                  value={formData.temperature.mediumMax}
                  onChange={(e) =>
                    handleChange("temperature", "mediumMax", e.target.value)
                  }
                />
              </label>
              <label>
                High Cold:
                <input
                  type="number"
                  value={formData.temperature.high_cold}
                  onChange={(e) =>
                    handleChange("temperature", "high_cold", e.target.value)
                  }
                />
              </label>
              <label>
                High Hot:
                <input
                  type="number"
                  value={formData.temperature.high_hot}
                  onChange={(e) =>
                    handleChange("temperature", "high_hot", e.target.value)
                  }
                />
              </label>
            </div>
          </div>

          {/* Wind Speed */}
          <div className="settings-section">
            <h3>Wind Speed (m/s)</h3>
            <div className="settings-grid">
              <label>
                Low:
                <input
                  type="number"
                  value={formData.wind.low}
                  onChange={(e) => handleChange("wind", "low", e.target.value)}
                />
              </label>
              <label>
                Medium:
                <input
                  type="number"
                  value={formData.wind.medium}
                  onChange={(e) =>
                    handleChange("wind", "medium", e.target.value)
                  }
                />
              </label>
              <label>
                Medium-High:
                <input
                  type="number"
                  value={formData.wind.mediumHigh}
                  onChange={(e) =>
                    handleChange("wind", "mediumHigh", e.target.value)
                  }
                />
              </label>
            </div>
          </div>

          {/* Wind Gust */}
          <div className="settings-section">
            <h3>Wind Gust (m/s)</h3>
            <div className="settings-grid">
              <label>
                Low:
                <input
                  type="number"
                  value={formData.gust.low}
                  onChange={(e) => handleChange("gust", "low", e.target.value)}
                />
              </label>
              <label>
                Medium:
                <input
                  type="number"
                  value={formData.gust.medium}
                  onChange={(e) =>
                    handleChange("gust", "medium", e.target.value)
                  }
                />
              </label>
              <label>
                Medium-High:
                <input
                  type="number"
                  value={formData.gust.mediumHigh}
                  onChange={(e) =>
                    handleChange("gust", "mediumHigh", e.target.value)
                  }
                />
              </label>
            </div>
          </div>

          {/* Risk Score Weights */}
          <div className="settings-section">
            <h3>Risk Score Weights</h3>
            <div className="settings-grid">
              <label>
                Low:
                <input
                  type="number"
                  value={formData.weights.low}
                  onChange={(e) =>
                    handleChange("weights", "low", e.target.value)
                  }
                />
              </label>
              <label>
                Medium:
                <input
                  type="number"
                  value={formData.weights.medium}
                  onChange={(e) =>
                    handleChange("weights", "medium", e.target.value)
                  }
                />
              </label>
              <label>
                Medium-High:
                <input
                  type="number"
                  value={formData.weights.mediumHigh}
                  onChange={(e) =>
                    handleChange("weights", "mediumHigh", e.target.value)
                  }
                />
              </label>
              <label>
                High:
                <input
                  type="number"
                  value={formData.weights.high}
                  onChange={(e) =>
                    handleChange("weights", "high", e.target.value)
                  }
                />
              </label>
            </div>
          </div>

          {/* Zone Sizes */}
          <div className="settings-section">
            <h3>Zone Sizes (degrees)</h3>
            <div className="settings-grid">
              <label>
                US Mainland:
                <input
                  type="number"
                  value={formData.zones.us}
                  onChange={(e) => handleChange("zones", "us", e.target.value)}
                />
              </label>
              <label>
                Europe:
                <input
                  type="number"
                  value={formData.zones.europe}
                  onChange={(e) =>
                    handleChange("zones", "europe", e.target.value)
                  }
                />
              </label>
              <label>
                Alaska:
                <input
                  type="number"
                  value={formData.zones.alaska}
                  onChange={(e) =>
                    handleChange("zones", "alaska", e.target.value)
                  }
                />
              </label>
              <label>
                Hawaii:
                <input
                  type="number"
                  value={formData.zones.hawaii}
                  onChange={(e) =>
                    handleChange("zones", "hawaii", e.target.value)
                  }
                />
              </label>
            </div>
          </div>

          {/* Reset and Save Buttons */}
          <div className="settings-actions">
            <button className="btn-reset" onClick={handleReset}>
              Reset to Defaults
            </button>
            <button className="btn-save" onClick={handleSave}>
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
