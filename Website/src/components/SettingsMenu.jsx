{
  /* This file contains the settings menu which allows users to adjust risk calculation parameters */
}
import { useState, useEffect } from "react";
import "../SettingsMenu.css";

export default function SettingsMenu({ isOpen, onClose, settings, onSave }) {
  const [formData, setFormData] = useState(settings);

  // Sync formData with settings prop when menu is opened
  useEffect(() => {
    if (isOpen) {
      setFormData(settings);
    }
  }, [isOpen, settings]);

  /**
   * Updates formData state when a form field changes.
   * @param category The category of the form field
   * @param key The specific key within the category
   * @param value The new value to set
   */
  const handleChange = (category, key, value) => {
    const parsedValue = parseFloat(value) || 0;
    const updatedFormData = { ...formData };
    updatedFormData[category] = { ...updatedFormData[category] };
    updatedFormData[category][key] = parsedValue;
    setFormData(updatedFormData);
  };

  /**
   * Resets all settings to their default values.
   */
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
      zones: {
        us: 5,
        europe: 10,
        alaska: 5,
        hawaii: 5,
        southAmerica: 5,
        northAfrica: 5,
        transAtlantic: 5,
      },
    };
    setFormData(defaults);
  };

  /**
   * Validates the current settings in formData.
   * @returns number of errors found in the settings
   */
  const validateSettings = () => {
    const errors = [];

    // Helper function to check if value is valid number
    const isValidNumber = (value, name) => {
      if (value === null || value === undefined) {
        errors.push(`${name} cannot be empty.`);
        return false;
      }
      if (isNaN(value)) {
        errors.push(`${name} must be a valid number.`);
        return false;
      }
      if (!isFinite(value)) {
        errors.push(`${name} cannot be infinity.`);
        return false;
      }
      return true;
    };

    // Validate all temperature values exist and are numbers
    if (!isValidNumber(formData.temperature.safeMin, "Temperature safe min"))
      return errors;
    if (!isValidNumber(formData.temperature.safeMax, "Temperature safe max"))
      return errors;
    if (
      !isValidNumber(formData.temperature.mediumMax, "Temperature medium max")
    )
      return errors;
    if (!isValidNumber(formData.temperature.high_cold, "Temperature high cold"))
      return errors;
    if (!isValidNumber(formData.temperature.high_hot, "Temperature high hot"))
      return errors;

    // Temp validation - logical ordering
    if (formData.temperature.high_cold >= formData.temperature.safeMin) {
      errors.push("Temperature high cold must be less than safe min.");
    }
    if (formData.temperature.safeMin >= formData.temperature.safeMax) {
      errors.push("Temperature safe min must be less than safe max.");
    }
    if (formData.temperature.safeMax >= formData.temperature.mediumMax) {
      errors.push("Temperature safe max must be less than medium max.");
    }
    if (formData.temperature.mediumMax >= formData.temperature.high_hot) {
      errors.push("Temperature medium max must be less than high hot.");
    }

    // Reasonable temperature bounds (Celsius)
    if (formData.temperature.high_cold < -100) {
      errors.push("Temperature high cold cannot be below -100°C.");
    }
    if (formData.temperature.high_hot > 100) {
      errors.push("Temperature high hot cannot exceed 100°C.");
    }

    // Validate all wind values
    if (!isValidNumber(formData.wind.low, "Wind low")) return errors;
    if (!isValidNumber(formData.wind.medium, "Wind medium")) return errors;
    if (!isValidNumber(formData.wind.mediumHigh, "Wind medium-high"))
      return errors;

    // Wind validation
    if (formData.wind.low < 0) {
      errors.push("Wind low cannot be negative.");
    }
    if (formData.wind.low >= formData.wind.medium) {
      errors.push("Wind low must be less than medium.");
    }
    if (formData.wind.medium >= formData.wind.mediumHigh) {
      errors.push("Wind medium must be less than medium-high.");
    }
    if (formData.wind.mediumHigh > 100) {
      errors.push("Wind medium-high cannot exceed 100 m/s (unrealistic).");
    }

    // Validate all gust values
    if (!isValidNumber(formData.gust.low, "Gust low")) return errors;
    if (!isValidNumber(formData.gust.medium, "Gust medium")) return errors;
    if (!isValidNumber(formData.gust.mediumHigh, "Gust medium-high"))
      return errors;

    // Gust validation
    if (formData.gust.low < 0) {
      errors.push("Gust low cannot be negative.");
    }
    if (formData.gust.low >= formData.gust.medium) {
      errors.push("Gust low must be less than medium.");
    }
    if (formData.gust.medium >= formData.gust.mediumHigh) {
      errors.push("Gust medium must be less than medium-high.");
    }
    if (formData.gust.mediumHigh > 150) {
      errors.push("Gust medium-high cannot exceed 150 m/s (unrealistic).");
    }

    // Validate all weight values
    if (!isValidNumber(formData.weights.low, "Weight low")) return errors;
    if (!isValidNumber(formData.weights.medium, "Weight medium")) return errors;
    if (!isValidNumber(formData.weights.mediumHigh, "Weight medium-high"))
      return errors;
    if (!isValidNumber(formData.weights.high, "Weight high")) return errors;

    // Weights must be positive
    if (formData.weights.low <= 0) {
      errors.push("Weight low must be greater than 0.");
    }
    if (formData.weights.medium <= 0) {
      errors.push("Weight medium must be greater than 0.");
    }
    if (formData.weights.mediumHigh <= 0) {
      errors.push("Weight medium-high must be greater than 0.");
    }
    if (formData.weights.high <= 0) {
      errors.push("Weight high must be greater than 0.");
    }

    // Weights should increase with severity
    if (formData.weights.low >= formData.weights.medium) {
      errors.push(
        "Weight low should be less than weight medium for proper risk scaling."
      );
    }
    if (formData.weights.medium >= formData.weights.mediumHigh) {
      errors.push(
        "Weight medium should be less than weight medium-high for proper risk scaling."
      );
    }
    if (formData.weights.mediumHigh >= formData.weights.high) {
      errors.push(
        "Weight medium-high should be less than weight high for proper risk scaling."
      );
    }

    // Reasonable weight bounds
    if (formData.weights.high > 100) {
      errors.push("Weight high cannot exceed 100.");
    }

    // Validate all zone values
    if (!isValidNumber(formData.zones.us, "Zone US Mainland")) return errors;
    if (!isValidNumber(formData.zones.europe, "Zone Europe")) return errors;
    if (!isValidNumber(formData.zones.alaska, "Zone Alaska")) return errors;
    if (!isValidNumber(formData.zones.hawaii, "Zone Hawaii")) return errors;
    if (!isValidNumber(formData.zones.southAmerica, "Zone South America"))
      return errors;
    if (!isValidNumber(formData.zones.northAfrica, "Zone North Africa"))
      return errors;
    if (!isValidNumber(formData.zones.transAtlantic, "Zone Trans-Atlantic"))
      return errors;

    // Zone sizes must be positive
    if (formData.zones.us <= 0) {
      errors.push("Zone US Mainland must be greater than 0.");
    }
    if (formData.zones.europe <= 0) {
      errors.push("Zone Europe must be greater than 0.");
    }
    if (formData.zones.alaska <= 0) {
      errors.push("Zone Alaska must be greater than 0.");
    }
    if (formData.zones.hawaii <= 0) {
      errors.push("Zone Hawaii must be greater than 0.");
    }
    if (formData.zones.southAmerica <= 0) {
      errors.push("Zone South America must be greater than 0.");
    }
    if (formData.zones.northAfrica <= 0) {
      errors.push("Zone North Africa must be greater than 0.");
    }
    if (formData.zones.transAtlantic <= 0) {
      errors.push("Zone Trans-Atlantic must be greater than 0.");
    }

    // Zone sizes should be reasonable (degrees)
    if (
      formData.zones.us > 180 ||
      formData.zones.europe > 180 ||
      formData.zones.alaska > 180 ||
      formData.zones.hawaii > 180 ||
      formData.zones.southAmerica > 180 ||
      formData.zones.northAfrica > 180 ||
      formData.zones.transAtlantic > 180
    ) {
      errors.push("Zone sizes cannot exceed 180 degrees.");
    }

    // Very small zones might cause performance issues
    if (
      formData.zones.us < 0.1 ||
      formData.zones.europe < 0.1 ||
      formData.zones.alaska < 0.1 ||
      formData.zones.hawaii < 0.1 ||
      formData.zones.southAmerica < 0.1 ||
      formData.zones.northAfrica < 0.1 ||
      formData.zones.transAtlantic < 0.1
    ) {
      errors.push(
        "Zone sizes should be at least 0.1 degrees to avoid performance issues."
      );
    }

    return errors;
  };

  /**
   * Handles saving the settings after validation.
   */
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

  // Don't render the menu if it's not open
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
            NOTE: Adjusting these values will change how weather risks are
            calculated for all flights. Zone size changes will take effect on
            save. Weights and Thresholds will change after the next page auto
            refresh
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
              <label>
                South America:
                <input
                  type="number"
                  value={formData.zones.southAmerica}
                  onChange={(e) =>
                    handleChange("zones", "southAmerica", e.target.value)
                  }
                />
              </label>
              <label>
                North Africa:
                <input
                  type="number"
                  value={formData.zones.northAfrica}
                  onChange={(e) =>
                    handleChange("zones", "northAfrica", e.target.value)
                  }
                />
              </label>
              <label>
                Trans-Atlantic:
                <input
                  type="number"
                  value={formData.zones.transAtlantic}
                  onChange={(e) =>
                    handleChange("zones", "transAtlantic", e.target.value)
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
