import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  useThing,
  useThingWatcherBySubjectToken,
} from "./../util/ThingContext";
import { useSubscriber } from "./../util/SubscriberContext";

/*
_ChipButton.js:import { useSubscriber } from "./../util/SubscriberContext";
_ChipButton.js:  const { token: subscriberToken } = useSubscriber();

*/

/**
 * AlertManager - Component for configuring signal alerts
 * Shows active alerts immediately, with expandable inactive alerts
 *
 * @param {object} subscriberThing - The subscriber thing object
 * @param {function} onSave - Callback when alert config is saved
 * @param {object} buttonStyle - Style object for buttons (legacy)
 * @param {string} alertType - Type of alerts to show: 'numeric', 'text', 'event' (default: 'numeric')
 */
// subscriberThing
export default function AlertManager({
  signalId,
  buttonStyle,
  alertType = "numeric",
}) {
  const { token: subscriberToken } = useSubscriber();

  const { updateVariables } = useThing();

  const [hasChanges, setHasChanges] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  const subscriberResult = useThingWatcherBySubjectToken(
    signalId,
    subscriberToken
  );
  const subscriberThing = subscriberResult?.thing;

  const [showAlertConfig, setShowAlertConfig] = useState(false);
  const [showInactive, setShowInactive] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    // Numeric alerts - simplified
    high: { enabled: false, value: "" },
    low: { enabled: false, value: "" },
    zero: { enabled: false, minutes: "" },
    dataLoss: { enabled: false, minutes: "" },
    noDataChange: { enabled: false, minutes: "" },
    valueChange: { enabled: false }, 
    change: { enabled: false, percentage: "", minutes: "" },
    // Text alerts - simplified
    textContains: { enabled: false, text: "" },
    textChange: { enabled: false },
    // Event alerts - simplified
    eventDaysAway: { enabled: false, days: "" },
    eventTextChange: { enabled: false },
  });

  // ADD THESE 3 LINES:
  const alertConfigRef = useRef(alertConfig);

  // Debounced auto-save function
  const [saveStatus, setSaveStatus] = useState({}); // Add this state at top with other useState
  const saveTimeoutRef = useRef({});

  // At the top with other refs/state
  const isLoadingFromServer = useRef(false);

  useEffect(() => {
    alertConfigRef.current = alertConfig;
  }, [alertConfig]);

  // Auto-save effect - watches alertConfig and saves after 2 seconds of inactivity
  useEffect(() => {
    if (!subscriberThing?.uuid || !subscriberToken) {
      return;
    }

    if (isLoadingFromServer.current) {
      isLoadingFromServer.current = false;
      return;
    }

    // Don't auto-save if user just toggled something on but hasn't entered values
    const hasEnabledButEmpty = Object.entries(alertConfig).some(
      ([key, config]) => {
        if (!config.enabled) return false;

        // Check if enabled but missing required values
        if (key === "high" || key === "low") return config.value === "";
        //if (key === "zero" || key === "dataLoss") return config.minutes === "";
        if (key === "zero" || key === "dataLoss" || key === "noDataChange")
          return config.minutes === "";
        if (key === "change")
          return config.percentage === "" || config.minutes === "";
        if (key === "textContains") return config.text === "";
        if (key === "eventDaysAway") return config.days === "";

        return false;
      }
    );

    if (hasEnabledButEmpty) {
      console.log("Auto-save skipped: enabled alerts missing required values");
      return;
    }
    /*
  // Check if there's actually saveable data before auto-saving
  const hasSaveableData = Object.entries(alertConfig).some(([key, config]) => {
    if (!config.enabled) return false;
    
    // Check if this enabled alert has the data it needs
    if (key === "high" || key === "low") return config.value !== "";
//    if (key === "zero" || key === "dataLoss") return config.minutes !== "";
    if (key === "zero" || key === "dataLoss" || key === "noDataChange") return config.minutes !== "";
    if (key === "change") return config.percentage !== "" && config.minutes !== "";
    if (key === "textContains") return config.text !== "";
    if (key === "eventDaysAway") return config.days !== "";
    if (key === "textChange" || key === "eventTextChange") return true; // No input needed
    
    return false;
  });

  // Only auto-save if there's saveable data
  if (!hasSaveableData) {
    console.log("Auto-save skipped: no saveable data");
    return;
  }
*/

    // NEW - Replace with:
    const hasSaveableData = Object.entries(alertConfig).some(
      ([key, config]) => {
        // Disabled alerts are saveable (to persist the disabled state)
        if (!config.enabled) return true;

        // Enabled alerts need complete data
        if (key === "high" || key === "low") return config.value !== "";
        if (key === "zero" || key === "dataLoss" || key === "noDataChange")
          return config.minutes !== "";
        if (key === "change")
          return config.percentage !== "" && config.minutes !== "";
        if (key === "textContains") return config.text !== "";
        if (key === "eventDaysAway") return config.days !== "";
        if (key === "textChange" || key === "eventTextChange" || key === "valueChange") return true;

        return false;
      }
    );

    if (!hasSaveableData) {
      console.log("Auto-save skipped: no saveable data");
      return;
    }

    if (saveTimeoutRef.current.autoSave) {
      clearTimeout(saveTimeoutRef.current.autoSave);
    }

    saveTimeoutRef.current.autoSave = setTimeout(() => {
      if (hasChanges) {
        console.log("Auto-save triggered by config change");
        handleSaveAlert();
      }
    }, 2000);

    return () => {
      if (saveTimeoutRef.current.autoSave) {
        clearTimeout(saveTimeoutRef.current.autoSave);
      }
    };
  }, [alertConfig]);

  // Auto-save effect - watches alertConfig and saves after 2 seconds of inactivity
  useEffect(() => {
    // 30 dec 2025
    return;
    if (!subscriberThing?.uuid || !subscriberToken) {
      return;
    }

    if (isLoadingFromServer.current) {
      isLoadingFromServer.current = false;
      return;
    }

    // Check if there's actually saveable data before auto-saving
    const hasSaveableData = Object.entries(alertConfig).some(
      ([key, config]) => {
        if (!config.enabled) return false;

        // Check if this enabled alert has the data it needs
        if (key === "high" || key === "low") return config.value !== "";
        if (key === "zero" || key === "dataLoss") return config.minutes !== "";
        if (key === "change")
          return config.percentage !== "" && config.minutes !== "";
        if (key === "textContains") return config.text !== "";
        if (key === "eventDaysAway") return config.days !== "";
        if (key === "textChange" || key === "eventTextChange" || key === "valueChange") return true; // No input needed

        return false;
      }
    );

    // Only auto-save if there's saveable data
    if (!hasSaveableData) {
      console.log("Auto-save skipped: no saveable data");
      return;
    }

    if (saveTimeoutRef.current.autoSave) {
      clearTimeout(saveTimeoutRef.current.autoSave);
    }

    saveTimeoutRef.current.autoSave = setTimeout(() => {
      if (hasChanges) {
        console.log("Auto-save triggered by config change");
        handleSaveAlert();
      }
    }, 2000);

    return () => {
      if (saveTimeoutRef.current.autoSave) {
        clearTimeout(saveTimeoutRef.current.autoSave);
      }
    };
  }, [alertConfig]);

  // In the auto-save effect:
  useEffect(() => {
    return;
    // Don't auto-save on initial mount or if no subscriber thing yet
    if (!subscriberThing?.uuid || !subscriberToken) {
      return;
    }

    // Skip auto-save if we're loading from server
    if (isLoadingFromServer.current) {
      isLoadingFromServer.current = false; // Reset the flag
      return;
    }

    // Clear any existing timeout
    if (saveTimeoutRef.current.autoSave) {
      clearTimeout(saveTimeoutRef.current.autoSave);
    }

    // Set new timeout to save after 2 seconds
    saveTimeoutRef.current.autoSave = setTimeout(() => {
      if (hasChanges) {
        console.log("Auto-save triggered by config change");
        handleSaveAlert();
      }
    }, 2000);

    return () => {
      if (saveTimeoutRef.current.autoSave) {
        clearTimeout(saveTimeoutRef.current.autoSave);
      }
    };
  }, [alertConfig]);

  const debouncedSave = useCallback((fieldKey, currentConfig) => {
    // ADD currentConfig parameter
    // Clear existing timeout for this field
    if (saveTimeoutRef.current[fieldKey]) {
      clearTimeout(saveTimeoutRef.current[fieldKey]);
    }

    // Mark as unsaved
    setSaveStatus((prev) => ({ ...prev, [fieldKey]: "unsaved" }));

    // Set new timeout to save after 2 seconds
    saveTimeoutRef.current[fieldKey] = setTimeout(async () => {
      setSaveStatus((prev) => ({ ...prev, [fieldKey]: "saving" }));

      try {
        await handleSaveAlertWithConfig(currentConfig); // Pass config directly
        setSaveStatus((prev) => ({ ...prev, [fieldKey]: "saved" }));

        setTimeout(() => {
          setSaveStatus((prev) => {
            const newStatus = { ...prev };
            delete newStatus[fieldKey];
            return newStatus;
          });
        }, 3000);
      } catch (error) {
        console.error("Auto-save failed:", error);
        setSaveStatus((prev) => ({ ...prev, [fieldKey]: "error" }));
      }
    }, 2000);
  }, []);

  // Track if configuration has changed
  useEffect(() => {
    if (!subscriberThing?.variables?.alert) {
      // No existing config, check if any alerts are enabled with values
      const anyEnabled = Object.entries(alertConfig).some(([key, config]) => {
        if (!config.enabled) return false;
        // Check if required fields have values
        if (key === "high" || key === "low") return config.value !== "";
        //        if (key === "zero" || key === "dataLoss") return config.minutes !== "";
        if (key === "zero" || key === "dataLoss" || key === "noDataChange")
          return config.minutes !== "";
        if (key === "change")
          return config.percentage !== "" && config.minutes !== "";
        if (key === "textContains") return config.text !== "";
        if (key === "eventDaysAway") return config.days !== "";
        return true; // For alerts without input fields (textChange, eventTextChange)
      });
      setHasChanges(anyEnabled);
      return;
    }

    // Simply compare stringified versions to detect any changes
    const currentConfig = JSON.stringify(alertConfig);
    const savedConfig = JSON.stringify({
      high: {
        enabled: subscriberThing.variables.alert.high?.enabled || false,
        value:
          subscriberThing.variables.alert.high?.threshold?.toString() || "",
      },
      low: {
        enabled: subscriberThing.variables.alert.low?.enabled || false,
        value: subscriberThing.variables.alert.low?.threshold?.toString() || "",
      },
      zero: {
        enabled: subscriberThing.variables.alert.zero?.enabled || false,
        minutes:
          subscriberThing.variables.alert.zero?.duration === "5m"
            ? "5"
            : subscriberThing.variables.alert.zero?.duration === "15m"
            ? "15"
            : subscriberThing.variables.alert.zero?.duration === "30m"
            ? "30"
            : subscriberThing.variables.alert.zero?.duration === "1h"
            ? "60"
            : "",
      },
      dataLoss: {
        enabled: subscriberThing.variables.alert.dataLoss?.enabled || false,
        minutes:
          subscriberThing.variables.alert.dataLoss?.duration === "5m"
            ? "5"
            : subscriberThing.variables.alert.dataLoss?.duration === "15m"
            ? "15"
            : subscriberThing.variables.alert.dataLoss?.duration === "30m"
            ? "30"
            : subscriberThing.variables.alert.dataLoss?.duration === "1h"
            ? "60"
            : subscriberThing.variables.alert.dataLoss?.duration === "6h"
            ? "360"
            : subscriberThing.variables.alert.dataLoss?.duration === "12h"
            ? "720"
            : subscriberThing.variables.alert.dataLoss?.duration === "1d"
            ? "1440"
            : "",
      },
      noDataChange: {
        enabled: subscriberThing.variables.alert.noDataChange?.enabled || false,
        minutes:
          subscriberThing.variables.alert.noDataChange?.durationMinutes?.toString() ||
          "",
      },
      valueChange: {
        enabled: subscriberThing.variables.alert.valueChange?.enabled || false,
      },
      change: {
        enabled: subscriberThing.variables.alert.change?.enabled || false,
        percentage:
          subscriberThing.variables.alert.change?.percentage?.toString() || "",
        minutes:
          subscriberThing.variables.alert.change?.timeWindow === "5m"
            ? "5"
            : subscriberThing.variables.alert.change?.timeWindow === "15m"
            ? "15"
            : subscriberThing.variables.alert.change?.timeWindow === "1h"
            ? "60"
            : subscriberThing.variables.alert.change?.timeWindow === "6h"
            ? "360"
            : subscriberThing.variables.alert.change?.timeWindow === "1d"
            ? "1440"
            : "",
      },
      textContains: {
        enabled:
          subscriberThing.variables.alert.textContains?.enabled ||
          subscriberThing.variables.alert.textMatch?.enabled ||
          false,
        text:
          subscriberThing.variables.alert.textContains?.substring ||
          subscriberThing.variables.alert.textMatch?.pattern ||
          "",
      },
      textChange: {
        enabled: subscriberThing.variables.alert.textChange?.enabled || false,
      },
      eventDaysAway: {
        enabled:
          subscriberThing.variables.alert.eventDaysAway?.enabled || false,
        days:
          subscriberThing.variables.alert.eventDaysAway?.days?.toString() || "",
      },
      eventTextChange: {
        enabled:
          subscriberThing.variables.alert.eventTextChange?.enabled || false,
      },
    });

    setHasChanges(currentConfig !== savedConfig);
  }, [alertConfig, subscriberThing?.variables?.alert]);

  // Load existing alert configuration when subscriberThing changes
  useEffect(() => {
    console.log("AlertManager: subscriberThing changed", subscriberThing);
    console.log(
      "AlertManager: subscriberThing.variables",
      subscriberThing?.variables
    );
    console.log(
      "AlertManager: subscriberThing.variables.alert",
      subscriberThing?.variables?.alert
    );

    if (subscriberThing?.variables?.alert) {
      const existing = subscriberThing.variables.alert;

      console.log("AlertManager: Loading existing alert config", existing);

      // Convert from old format to new simplified format
      const newConfig = {
        high: {
          enabled: existing.high?.enabled || false,
          value: existing.high?.threshold?.toString() || "",
        },
        low: {
          enabled: existing.low?.enabled || false,
          value: existing.low?.threshold?.toString() || "",
        },
        zero: {
          enabled: existing.zero?.enabled || false,
          minutes: existing.zero?.duration
            ? existing.zero.duration.match(/(\d+)m/)
              ? existing.zero.duration.match(/(\d+)m/)[1]
              : existing.zero.duration.match(/(\d+)h/)
              ? (
                  parseInt(existing.zero.duration.match(/(\d+)h/)[1]) * 60
                ).toString()
              : "1"
            : "",
        },
        dataLoss: {
          enabled: existing.dataLoss?.enabled || false,
          minutes: existing.dataLoss?.duration
            ? existing.dataLoss.duration.match(/(\d+)m/)
              ? existing.dataLoss.duration.match(/(\d+)m/)[1]
              : existing.dataLoss.duration.match(/(\d+)h/)
              ? (
                  parseInt(existing.dataLoss.duration.match(/(\d+)h/)[1]) * 60
                ).toString()
              : existing.dataLoss.duration.match(/(\d+)d/)
              ? (
                  parseInt(existing.dataLoss.duration.match(/(\d+)d/)[1]) * 1440
                ).toString()
              : "1"
            : "",
        },
        noDataChange: {
          enabled: existing.noDataChange?.enabled || false,
          minutes: existing.noDataChange?.durationMinutes
            ? existing.noDataChange.durationMinutes.toString()
            : "",
        },
        valueChange: {
          enabled: existing.valueChange?.enabled || false,
        },
        change: {
          enabled: existing.change?.enabled || false,
          percentage: existing.change?.percentage?.toString() || "",
          minutes: existing.change?.timeWindow
            ? existing.change.timeWindow.match(/(\d+)m/)
              ? existing.change.timeWindow.match(/(\d+)m/)[1]
              : existing.change.timeWindow.match(/(\d+)h/)
              ? (
                  parseInt(existing.change.timeWindow.match(/(\d+)h/)[1]) * 60
                ).toString()
              : existing.change.timeWindow.match(/(\d+)d/)
              ? (
                  parseInt(existing.change.timeWindow.match(/(\d+)d/)[1]) * 1440
                ).toString()
              : "1"
            : "",
        },

        textChange: { enabled: existing.textChange?.enabled || false },
        eventDaysAway: {
          enabled: existing.eventDaysAway?.enabled || false,
          days: existing.eventDaysAway?.days?.toString() || "",
        },
        eventTextChange: {
          enabled: existing.eventTextChange?.enabled || false,
        },
      };

      console.log("AlertManager: Setting new config", newConfig);
      isLoadingFromServer.current = true; // ADD THIS
      setAlertConfig(newConfig);
    } else {
      console.log(
        "AlertManager: No existing alert config found, using defaults"
      );
      isLoadingFromServer.current = true; // ADD THIS
      // Reset to default empty state when no alert config exists
      setAlertConfig({
        high: { enabled: false, value: "" },
        low: { enabled: false, value: "" },
        zero: { enabled: false, minutes: "" },
        dataLoss: { enabled: false, minutes: "" },
        noDataChange: { enabled: false, minutes: "" },
        valueChange: { enabled: false },
        change: { enabled: false, percentage: "", minutes: "" },
        textContains: { enabled: false, text: "" },
        textChange: { enabled: false },
        eventDaysAway: { enabled: false, days: "" },
        eventTextChange: { enabled: false },
      });
    }
  }, [
    subscriberThing,
    subscriberThing?.variables,
    subscriberThing?.variables?.alert,
  ]);

  const handleSaveAlert = async () => {
    setIsSaving(true);
    const alertConfig = alertConfigRef.current;
    console.log("AlertManager: handleSaveAlert called");
    console.log("AlertManager: Current alertConfig", alertConfig);
    try {
      // Build the cleaned config in the format the backend expects
      const cleanedAlert = {
        enabled: true, // Always enabled if any alerts are configured
        updatedAt: new Date().toISOString(),
        alertType: alertType,
      };

      // Numeric alerts
      if (alertConfig.high?.enabled && alertConfig.high?.value !== "") {
        cleanedAlert.high = {
          enabled: true,
          threshold: parseFloat(alertConfig.high.value),
          operator: "gt",
        };
      } else if (
        alertConfig.high?.enabled === false &&
        subscriberThing?.variables?.alert?.high?.enabled
      ) {
        // Explicitly disable if it was previously enabled
        cleanedAlert.high = {
          enabled: false,
        };
      }

      if (alertConfig.low?.enabled && alertConfig.low?.value !== "") {
        cleanedAlert.low = {
          enabled: true,
          threshold: parseFloat(alertConfig.low.value),
          operator: "lt",
        };
      } else if (
        alertConfig.low?.enabled === false &&
        subscriberThing?.variables?.alert?.low?.enabled
      ) {
        cleanedAlert.low = {
          enabled: false,
        };
      }

      if (alertConfig.zero?.enabled && alertConfig.zero?.minutes !== "") {
        cleanedAlert.zero = {
          enabled: true,
          duration: minutesToDuration(alertConfig.zero.minutes),
        };
      } else if (
        alertConfig.zero?.enabled === false &&
        subscriberThing?.variables?.alert?.zero?.enabled
      ) {
        cleanedAlert.zero = {
          enabled: false,
        };
      }

      if (
        alertConfig.dataLoss?.enabled &&
        alertConfig.dataLoss?.minutes !== ""
      ) {
        cleanedAlert.dataLoss = {
          enabled: true,
          duration: minutesToDuration(alertConfig.dataLoss.minutes),
        };
      } else if (
        alertConfig.dataLoss?.enabled === false &&
        subscriberThing?.variables?.alert?.dataLoss?.enabled
      ) {
        cleanedAlert.dataLoss = {
          enabled: false,
        };
      }

      if (
        alertConfig.noDataChange?.enabled &&
        alertConfig.noDataChange?.minutes !== ""
      ) {
        cleanedAlert.noDataChange = {
          enabled: true,
          durationMinutes: parseInt(alertConfig.noDataChange.minutes),
        };
      } else if (
        alertConfig.noDataChange?.enabled === false &&
        subscriberThing?.variables?.alert?.noDataChange?.enabled
      ) {
        cleanedAlert.noDataChange = {
          enabled: false,
        };
      }



      if (alertConfig.valueChange?.enabled) {
        cleanedAlert.valueChange = {
          enabled: true,
        };
      } else if (
        alertConfig.valueChange?.enabled === false &&
        subscriberThing?.variables?.alert?.valueChange?.enabled
      ) {
        cleanedAlert.valueChange = {
          enabled: false,
        };
      }
      if (
        alertConfig.change?.enabled &&
        alertConfig.change?.percentage !== "" &&
        alertConfig.change?.minutes !== ""
      ) {
        cleanedAlert.change = {
          enabled: true,
          percentage: parseFloat(alertConfig.change.percentage),
          timeWindow: minutesToDuration(alertConfig.change.minutes),
        };
      } else if (
        alertConfig.change?.enabled === false &&
        subscriberThing?.variables?.alert?.change?.enabled
      ) {
        cleanedAlert.change = {
          enabled: false,
        };
      }

      // Text alerts
      if (
        alertConfig.textContains?.enabled &&
        alertConfig.textContains?.text !== ""
      ) {
        cleanedAlert.textContains = {
          enabled: true,
          substring: alertConfig.textContains.text,
          caseSensitive: false,
        };
      } else if (
        alertConfig.textContains?.enabled === false &&
        (subscriberThing?.variables?.alert?.textContains?.enabled ||
          subscriberThing?.variables?.alert?.textMatch?.enabled)
      ) {
        cleanedAlert.textContains = {
          enabled: false,
        };
      }

      if (alertConfig.textChange?.enabled) {
        cleanedAlert.textChange = {
          enabled: true,
        };
      } else if (
        alertConfig.textChange?.enabled === false &&
        subscriberThing?.variables?.alert?.textChange?.enabled
      ) {
        cleanedAlert.textChange = {
          enabled: false,
        };
      }

      // Event alerts
      if (
        alertConfig.eventDaysAway?.enabled &&
        alertConfig.eventDaysAway?.days !== ""
      ) {
        cleanedAlert.eventDaysAway = {
          enabled: true,
          days: parseInt(alertConfig.eventDaysAway.days),
          operator: "lte",
        };
      } else if (
        alertConfig.eventDaysAway?.enabled === false &&
        subscriberThing?.variables?.alert?.eventDaysAway?.enabled
      ) {
        cleanedAlert.eventDaysAway = {
          enabled: false,
        };
      }

      if (alertConfig.eventTextChange?.enabled) {
        cleanedAlert.eventTextChange = {
          enabled: true,
        };
      } else if (
        alertConfig.eventTextChange?.enabled === false &&
        subscriberThing?.variables?.alert?.eventTextChange?.enabled
      ) {
        cleanedAlert.eventTextChange = {
          enabled: false,
        };
      }

      console.log("AlertManager: Built cleanedAlert", cleanedAlert);
      console.log("AlertManager: Calling onSave with cleanedAlert");

      const updateAlert = cleanedAlert;

      const updatedThing = await updateVariables(
        subscriberThing?.uuid,
        { alert: updateAlert },
        subscriberToken
      );

      setHasChanges(false);
    } catch (error) {
      console.error("Error saving alert:", error);
    } finally {
      setIsSaving(false);
    }
  };

  // Version of handleSaveAlert that accepts config directly
  const handleSaveAlertWithConfig = async (configToSave) => {
    setIsSaving(true);
    const alertConfig = configToSave; // Use passed config
    console.log("AlertManager: handleSaveAlert called");
    console.log("AlertManager: Current alertConfig", alertConfig);

    try {
      // Build the cleaned config in the format the backend expects
      const cleanedAlert = {
        enabled: true,
        updatedAt: new Date().toISOString(),
        alertType: alertType,
      };

      // Numeric alerts
      if (alertConfig.high?.enabled && alertConfig.high?.value !== "") {
        cleanedAlert.high = {
          enabled: true,
          threshold: parseFloat(alertConfig.high.value),
          operator: "gt",
        };
      }

      if (alertConfig.low?.enabled && alertConfig.low?.value !== "") {
        cleanedAlert.low = {
          enabled: true,
          threshold: parseFloat(alertConfig.low.value),
          operator: "lt",
        };
      }

      if (alertConfig.zero?.enabled && alertConfig.zero?.minutes !== "") {
        cleanedAlert.zero = {
          enabled: true,
          duration: minutesToDuration(alertConfig.zero.minutes),
        };
      }

      if (
        alertConfig.dataLoss?.enabled &&
        alertConfig.dataLoss?.minutes !== ""
      ) {
        cleanedAlert.dataLoss = {
          enabled: true,
          duration: minutesToDuration(alertConfig.dataLoss.minutes),
        };
      }

      if (
        alertConfig.noDataChange?.enabled &&
        alertConfig.noDataChange?.minutes !== ""
      ) {
        cleanedAlert.noDataChange = {
          enabled: true,
          durationMinutes: parseInt(alertConfig.noDataChange.minutes),
        };
      }

      if (alertConfig.valueChange?.enabled) {
        cleanedAlert.valueChange = {
          enabled: true,
        };
      }

      if (
        alertConfig.change?.enabled &&
        alertConfig.change?.percentage !== "" &&
        alertConfig.change?.minutes !== ""
      ) {
        cleanedAlert.change = {
          enabled: true,
          percentage: parseFloat(alertConfig.change.percentage),
          timeWindow: minutesToDuration(alertConfig.change.minutes),
        };
      }

      // Text alerts
      if (
        alertConfig.textContains?.enabled &&
        alertConfig.textContains?.text !== ""
      ) {
        cleanedAlert.textContains = {
          enabled: true,
          substring: alertConfig.textContains.text,
          caseSensitive: false,
        };
      }

      if (alertConfig.textChange?.enabled) {
        cleanedAlert.textChange = {
          enabled: true,
        };
      }

      // Event alerts
      if (
        alertConfig.eventDaysAway?.enabled &&
        alertConfig.eventDaysAway?.days !== ""
      ) {
        cleanedAlert.eventDaysAway = {
          enabled: true,
          days: parseInt(alertConfig.eventDaysAway.days),
          operator: "lte",
        };
      }

      if (alertConfig.eventTextChange?.enabled) {
        cleanedAlert.eventTextChange = {
          enabled: true,
        };
      }

      console.log("AlertManager: Built cleanedAlert", cleanedAlert);

      const updateAlert = cleanedAlert;

      const updatedThing = await updateVariables(
        subscriberThing?.uuid,
        { alert: updateAlert },
        subscriberToken
      );

      setHasChanges(false);
    } catch (error) {
      console.error("Error saving alert:", error);
      throw error; // Re-throw so debounced save can handle it
    } finally {
      setIsSaving(false);
    }
  };

  // Debounced auto-save function

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      Object.values(saveTimeoutRef.current).forEach((timeout) =>
        clearTimeout(timeout)
      );
    };
  }, []);

  // Get active and inactive alerts based on alert type
  const getAlerts = () => {
    const alerts = {
      numeric: [
        { key: "high", emoji: "🟠", title: "High Value Alert" },
        { key: "low", emoji: "🔵", title: "Low Value Alert" },
        { key: "zero", emoji: "⭕", title: "Zero Value Alert" },
        { key: "dataLoss", emoji: "📡", title: "Data Loss Alert" },
        { key: "noDataChange", emoji: "🔒", title: "No Data Change Alert" },
        { key: "valueChange", emoji: "🔄", title: "Value Change Alert" },
        { key: "change", emoji: "🟣", title: "Change Rate Alert" },
      ],
      text: [
        { key: "textContains", emoji: "🔍", title: "Text Contains Alert" },
        { key: "textChange", emoji: "📝", title: "Text Change Alert" },
      ],
      event: [
        { key: "eventDaysAway", emoji: "📅", title: "Event Days Away Alert" },
        {
          key: "eventTextChange",
          emoji: "📋",
          title: "Event Details Change Alert",
        },
      ],
    };

    const allAlerts = alerts[alertType] || [];
    const active = allAlerts.filter((alert) => alertConfig[alert.key]?.enabled);
    const inactive = allAlerts.filter(
      (alert) => !alertConfig[alert.key]?.enabled
    );

    return { active, inactive };
  };

  // Convert minutes to duration format
  const minutesToDuration = (minutes) => {
    const m = parseInt(minutes);
    if (isNaN(m)) return "5m";
    if (m < 60) return `${m}m`;
    if (m < 1440) return `${Math.floor(m / 60)}h`;
    return `${Math.floor(m / 1440)}d`;
  };

  // Handler for clearing alert configuration
  const handleClearAlert = async () => {
    setAlertConfig({
      high: { enabled: false, value: "" },
      low: { enabled: false, value: "" },
      zero: { enabled: false, minutes: "" },
      dataLoss: { enabled: false, minutes: "" },
      noDataChange: { enabled: false, minutes: "" },
      valueChange: { enabled: false },
      change: { enabled: false, percentage: "", minutes: "" },
      textContains: { enabled: false, text: "" },
      textChange: { enabled: false },
      eventDaysAway: { enabled: false, days: "" },
      eventTextChange: { enabled: false },
    });

    if (onSave) {
      await onSave(null);
    }
  };

  const { active, inactive } = getAlerts();

  return (
    <>
      {/* Current Status Display */}
      {false && (
        <div
          style={{
            marginTop: "16px",
            padding: "12px",
            backgroundColor: subscriberThing?.variables?.alert?.enabled
              ? "#e8f5e9"
              : "#f5f5f5",
            borderRadius: "6px",
            fontSize: "14px",
            color: "#666",
            cursor: "pointer", // Add this
            transition: "background-color 0.2s",
          }}
          onClick={() => setShowAlertConfig(!showAlertConfig)} // Add this
          onMouseOver={(e) => {
            e.currentTarget.style.backgroundColor = subscriberThing?.variables
              ?.alert?.enabled
              ? "#d4edda"
              : "#eeeeee";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.backgroundColor = subscriberThing?.variables
              ?.alert?.enabled
              ? "#e8f5e9"
              : "#f5f5f5";
          }}
        >
          <div style={{ fontWeight: "600", marginBottom: "6px" }}>
            Current Status:{" "}
            {subscriberThing?.variables?.alert?.enabled
              ? "✅ Enabled"
              : "❌ No alerts configured"}
          </div>
          {subscriberThing?.variables?.alert?.updatedAt && (
            <div style={{ fontSize: "12px" }}>
              Last updated:{" "}
              {new Date(
                subscriberThing.variables.alert.updatedAt
              ).toLocaleString()}
            </div>
          )}
          {subscriberThing?.variables?.alert?.enabled && (
            <div style={{ marginTop: "8px", fontSize: "13px" }}>
              <strong>Active alerts:</strong>{" "}
              {subscriberThing.variables.alert.high?.enabled && (
                <span>🟠 High </span>
              )}
              {subscriberThing.variables.alert.low?.enabled && (
                <span>🔵 Low </span>
              )}
              {subscriberThing.variables.alert.zero?.enabled && (
                <span>⭕ Zero </span>
              )}
              {subscriberThing.variables.alert.dataLoss?.enabled && (
                <span>📡 DataLoss </span>
              )}
              {subscriberThing.variables.alert.noDataChange?.enabled && (
                <span>
                  🔒 NoChange:{" "}
                  {subscriberThing.variables.alert.noDataChange.durationMinutes}
                  m{" "}
                </span>
              )}
              {subscriberThing.variables.alert.change?.enabled && (
                <span>🟣 Change </span>
              )}
              {subscriberThing.variables.alert.textMatch?.enabled && (
                <span>🔍 TextMatch </span>
              )}
              {subscriberThing.variables.alert.textContains?.enabled && (
                <span>🔍 Contains </span>
              )}
              {subscriberThing.variables.alert.textChange?.enabled && (
                <span>📝 TextChange </span>
              )}
              {subscriberThing.variables.alert.eventDaysAway?.enabled && (
                <span>📅 DaysAway </span>
              )}
              {subscriberThing.variables.alert.eventTextChange?.enabled && (
                <span>📋 EventChange </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Current Status Display */}
      {
        <div
          style={{
            marginTop: "16px",
            padding: "8px 12px", // REDUCED from "12px"
            backgroundColor: subscriberThing?.variables?.alert?.enabled
              ? "#e8f5e9"
              : "#f5f5f5",
            borderRadius: "6px",
            fontSize: "14px",
            color: "#666",
            cursor: "pointer",
            transition: "background-color 0.2s",
          }}
          onClick={() => setShowAlertConfig(!showAlertConfig)}
          onMouseOver={(e) => {
            e.currentTarget.style.backgroundColor = subscriberThing?.variables
              ?.alert?.enabled
              ? "#d4edda"
              : "#eeeeee";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.backgroundColor = subscriberThing?.variables
              ?.alert?.enabled
              ? "#e8f5e9"
              : "#f5f5f5";
          }}
        >
          {subscriberThing?.variables?.alert?.enabled ? (
            <>
              <div style={{ fontWeight: "600", marginBottom: "6px" }}>
                ✅ Alerts Enabled
              </div>
              {/*        <div style={{ fontSize: "12px", marginBottom: "8px", color: "#999" }}>
          Last updated:{" "}
          {new Date(
            subscriberThing.variables.alert.updatedAt
          ).toLocaleString()}
        </div>
*/}
              {/*     <div style={{ fontSize: "13px", lineHeight: "1.6" }}>
          {subscriberThing.variables.alert.high?.enabled && (
            <div>🟠 High: &gt; {subscriberThing.variables.alert.high.threshold}</div>
          )}
          {subscriberThing.variables.alert.low?.enabled && (
            <div>🔵 Low: &lt; {subscriberThing.variables.alert.low.threshold}</div>
          )}
          {subscriberThing.variables.alert.zero?.enabled && (
            <div>⭕ Zero: {subscriberThing.variables.alert.zero.duration}</div>
          )}
          {subscriberThing.variables.alert.dataLoss?.enabled && (
            <div>📡 DataLoss: {subscriberThing.variables.alert.dataLoss.duration}</div>
          )}
          {subscriberThing.variables.alert.change?.enabled && (
            <div>🟣 Change: {subscriberThing.variables.alert.change.percentage}% in {subscriberThing.variables.alert.change.timeWindow}</div>
          )}
          {subscriberThing.variables.alert.textMatch?.enabled && (
            <div>🔍 Match: "{subscriberThing.variables.alert.textMatch.pattern}"</div>
          )}
          {subscriberThing.variables.alert.textContains?.enabled && (
            <div>🔍 Contains: "{subscriberThing.variables.alert.textContains.substring}"</div>
          )}
          {subscriberThing.variables.alert.textChange?.enabled && (
            <div>📝 Text changes</div>
          )}
          {subscriberThing.variables.alert.eventDaysAway?.enabled && (
            <div>📅 Event: ≤ {subscriberThing.variables.alert.eventDaysAway.days} days</div>
          )}
          {subscriberThing.variables.alert.eventTextChange?.enabled && (
            <div>📋 Event details change</div>
          )}
        </div>
*/}

              <div style={{ fontSize: "13px", lineHeight: "1.6" }}>
                {subscriberThing.variables.alert.high?.enabled && (
                  <span>
                    🟠 High: &gt;{" "}
                    {subscriberThing.variables.alert.high.threshold}{" "}
                  </span>
                )}
                {subscriberThing.variables.alert.low?.enabled && (
                  <span>
                    🔵 Low: &lt; {subscriberThing.variables.alert.low.threshold}{" "}
                  </span>
                )}
                {subscriberThing.variables.alert.zero?.enabled && (
                  <span>
                    ⭕ Zero: {subscriberThing.variables.alert.zero.duration}{" "}
                  </span>
                )}
                {subscriberThing.variables.alert.dataLoss?.enabled && (
                  <span>
                    📡 DataLoss:{" "}
                    {subscriberThing.variables.alert.dataLoss.duration}{" "}
                  </span>
                )}
                {subscriberThing.variables.alert.noDataChange?.enabled && (
                  <span>
                    🔒 NoChange:{" "}
                    {
                      subscriberThing.variables.alert.noDataChange
                        .durationMinutes
                    }
                    m{" "}
                  </span>
                )}

                {subscriberThing.variables.alert.valueChange?.enabled && (
                  <span>🔄 ValueChange </span>
                )}

                {subscriberThing.variables.alert.change?.enabled && (
                  <span>
                    🟣 Change:{" "}
                    {subscriberThing.variables.alert.change.percentage}% in{" "}
                    {subscriberThing.variables.alert.change.timeWindow}{" "}
                  </span>
                )}
                {subscriberThing.variables.alert.textMatch?.enabled && (
                  <span>
                    🔍 Match: "
                    {subscriberThing.variables.alert.textMatch.pattern}"{" "}
                  </span>
                )}
                {subscriberThing.variables.alert.textContains?.enabled && (
                  <span>
                    🔍 Contains: "
                    {subscriberThing.variables.alert.textContains.substring}"{" "}
                  </span>
                )}
                {subscriberThing.variables.alert.textChange?.enabled && (
                  <span>📝 Text changes </span>
                )}
                {subscriberThing.variables.alert.eventDaysAway?.enabled && (
                  <span>
                    📅 Event: ≤{" "}
                    {subscriberThing.variables.alert.eventDaysAway.days} days{" "}
                  </span>
                )}
                {subscriberThing.variables.alert.eventTextChange?.enabled && (
                  <span>📋 Event details change </span>
                )}
              </div>
            </>
          ) : (
            <>
              <div
                style={{
                  fontWeight: "600",
                  marginBottom: "4px",
                  color: "#999",
                }}
              >
                ❌ No alerts configured
              </div>
              <div style={{ fontSize: "12px", color: "#bbb" }}>
                Click to edit alerts
              </div>
            </>
          )}
        </div>
      }

      {/*
      <button
        style={{
          ...buttonStyle,
          fontSize: '13px',
          fontWeight: '500',
        }}
        className="thing-button"
        onClick={() => setShowAlertConfig(!showAlertConfig)}
      >
        {showAlertConfig ? '▼ Hide Alerts' : '▶ Configure Alerts'}
      </button>
*/}

      {/*{JSON.stringify(subscriberThing, null, 2)}*/}
      {showAlertConfig && (
        <div
          style={{
            marginTop: "16px",
            padding: "20px",
            backgroundColor: "#fff",
            border: "2px solid #e0e0e0",
            borderRadius: "8px",
          }}
        >
          {/* Header */}
          {/*  
        <div
            style={{
              fontSize: "18px",
              fontWeight: "700",
              color: "#d32f2f",
              marginBottom: "20px",
              paddingBottom: "16px",
              borderBottom: "2px solid #e0e0e0",
              display: "flex", // Add this
              justifyContent: "space-between", // Add this
              alignItems: "center", // Add this
            }}
          >
            <span> 🔔 Alert Configuration</span>
            <button // Add this entire button
              onClick={() => setShowAlertConfig(false)}
              style={{
                background: "none",
                border: "none",
                fontSize: "24px",
                cursor: "pointer",
                color: "#999",
                padding: "0 8px",
              }}
            >
              ×
            </button>
          </div>
*/}
          {/* Active Alerts - Always Visible */}
          {active.length > 0 && (
            <div>
              {active.map((alert) => (
                <AlertCard
                  key={alert.key}
                  alertKey={alert.key}
                  alertConfig={alertConfig}
                  setAlertConfig={setAlertConfig}
                  title={alert.title}
                  emoji={alert.emoji}
                  saveStatus={saveStatus} // ADD THIS
                  onInputChange={debouncedSave} // ADD THIS
                />
              ))}
            </div>
          )}

          {/* Show Inactive Alerts Button */}
          {inactive.length > 0 && (
            <div
              style={{
                marginTop: active.length > 0 ? "16px" : "0",
                marginBottom: "16px",
              }}
            >
              <button
                onClick={() => setShowInactive(!showInactive)}
                style={{
                  padding: "12px 20px",
                  backgroundColor: "#f5f5f5",
                  border: "2px solid #ddd",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "15px",
                  fontWeight: "600",
                  color: "#666",
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  transition: "all 0.2s",
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.backgroundColor = "#eeeeee";
                  e.currentTarget.style.borderColor = "#bbb";
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.backgroundColor = "#f5f5f5";
                  e.currentTarget.style.borderColor = "#ddd";
                }}
              >
                <span>{showInactive ? "▼" : "▶"}</span>
                <span>
                  {showInactive ? "Hide" : "Add More Alerts"} ({inactive.length}
                  )
                </span>
              </button>
            </div>
          )}

          {/* Inactive Alerts - Expandable */}
          {showInactive && inactive.length > 0 && (
            <div>
              {inactive.map((alert) => (
                <AlertCard
                  key={alert.key}
                  alertKey={alert.key}
                  alertConfig={alertConfig}
                  setAlertConfig={setAlertConfig}
                  title={alert.title}
                  emoji={alert.emoji}
                  saveStatus={saveStatus} // ADD THIS
                  onInputChange={debouncedSave} // ADD THIS
                />
              ))}
            </div>
          )}

          {/* No Active Alerts Message */}
          {active.length === 0 && !showInactive && (
            <div
              style={{
                padding: "20px",
                textAlign: "center",
                color: "#999",
                fontSize: "14px",
              }}
            >
              No active alerts. Click "Add More Alerts" to configure.
            </div>
          )}

          {/* Advanced Settings */}
          <div style={{ marginTop: "20px", marginBottom: "20px" }}>
            {/*          <div
              onClick={() => setShowAdvanced(!showAdvanced)}
              style={{
                padding: "12px",
                backgroundColor: "#f5f5f5",
                borderRadius: "6px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "14px",
                fontWeight: "600",
                color: "#666",
              }}
            >
              <span>{showAdvanced ? "▼" : "▶"}</span>
              <span>⚙️ Advanced Settings</span>
            </div>
*/}
            {showAdvanced && (
              <div
                style={{
                  marginTop: "12px",
                  padding: "16px",
                  backgroundColor: "#fafafa",
                  borderRadius: "6px",
                  fontSize: "13px",
                  color: "#666",
                }}
              >
                <div style={{ marginBottom: "8px" }}>
                  <strong>Technical Details:</strong>
                </div>
                <div>
                  • High/Low alerts use greater-than ({">"}) and less-than (
                  {"<"}) operators by default
                </div>
                <div>• Text matching is case-insensitive by default</div>
                <div>
                  • Time values are converted to appropriate units
                  (minutes/hours/days)
                </div>
                <div>
                  • Event alerts trigger when within specified days (inclusive)
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div
            style={{
              display: "flex",
              gap: "12px",
              paddingTop: "16px",
              borderTop: "2px solid #e0e0e0",
            }}
          >
            <button
              onClick={handleSaveAlert}
              disabled={!hasChanges || isSaving}
              style={{
                padding: "14px 28px",
                backgroundColor: !hasChanges || isSaving ? "#ccc" : "#4caf50",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                fontSize: "16px",
                cursor: hasChanges || !isSaving ? "pointer" : "not-allowed", // Change this
                fontWeight: "600",
                flex: 1,
                transition: "background-color 0.2s",
              }}
              onMouseOver={(e) => {
                if (hasChanges && !isSaving) {
                  e.currentTarget.style.backgroundColor = "#45a049";
                  e.currentTarget.style.cursor = "pointer"; // Add this
                } else {
                  e.currentTarget.style.cursor = "not-allowed"; // Add this
                }
              }}
              onMouseOut={(e) => {
                if (hasChanges && !isSaving) {
                  e.currentTarget.style.backgroundColor = "#4caf50";
                  e.currentTarget.style.cursor = "pointer"; // Add this
                } else {
                  e.currentTarget.style.cursor = "not-allowed"; // Add this
                }
              }}
            >
              {isSaving ? "⏳ Saving..." : "💾 Save Alert Configuration"}
            </button>
            {/*
            <button
              onClick={handleClearAlert}
              style={{
                padding: '14px 28px',
                backgroundColor: '#f44336',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer',
                minWidth: '180px',
                transition: 'background-color 0.2s',
              }}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#da190b'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#f44336'}
            >
              🗑️ Clear All Alerts
            </button>
*/}
          </div>
        </div>
      )}
    </>
  );
}

// Toggle Switch Component
function ToggleSwitch({ checked, onChange }) {
  return (
    <div
      onClick={() => onChange(!checked)}
      style={{
        width: "52px",
        height: "28px",
        backgroundColor: checked ? "#4caf50" : "#ccc",
        borderRadius: "14px",
        position: "relative",
        cursor: "pointer",
        transition: "background-color 0.3s",
        flexShrink: 0,
      }}
    >
      <div
        style={{
          width: "24px",
          height: "24px",
          backgroundColor: "#fff",
          borderRadius: "12px",
          position: "absolute",
          top: "2px",
          left: checked ? "26px" : "2px",
          transition: "left 0.3s",
          boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
        }}
      />
    </div>
  );
}

function LargeInput({
  type = "text",
  placeholder,
  value,
  onChange,
  suffix = "",
  saveStatus = null,
  fieldKey = "",
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          padding: "12px 16px",
          fontSize: "16px",
          border: "2px solid #ddd", // Always grey - card shows save status
          borderRadius: "6px",
          flex: 1,
          minWidth: 0,
          fontFamily: "inherit",
          outline: "none",
          transition: "border-color 0.2s",
          MozAppearance: "textfield",
          WebkitAppearance: "none",
          appearance: "none",
        }}
        onFocus={(e) => (e.target.style.borderColor = "#4caf50")}
        onBlur={(e) => (e.target.style.borderColor = "#ddd")}
      />
      {suffix && (
        <span
          style={{
            fontSize: "14px",
            color: "#666",
            minWidth: "fit-content",
            flexShrink: 0,
          }}
        >
          {suffix}
        </span>
      )}
    </div>
  );
}

function AlertCard({
  alertKey,
  alertConfig,
  setAlertConfig,
  title,
  emoji,
  saveStatus = {},
  onInputChange = () => {},
}) {
  const config = alertConfig[alertKey];
  const enabled = config?.enabled;

  const handleToggle = (checked) => {
    const newConfig = { ...config, enabled: checked };

    // Set default values when enabling alerts
    if (checked) {
      if (alertKey === "dataLoss" && !config.minutes) {
        newConfig.minutes = "1";
      } else if (alertKey === "zero" && !config.minutes) {
        newConfig.minutes = "1";
      } else if (alertKey === "noDataChange" && !config.minutes) {
        newConfig.minutes = "1";
      } else if (alertKey === "change" && !config.minutes) {
        newConfig.minutes = "1";
      }
    }

    const updatedConfig = {
      ...alertConfig,
      [alertKey]: newConfig,
    };

    setAlertConfig(updatedConfig);

    // Determine if we should auto-save
    let shouldAutoSave = false;

    if (!checked) {
      // Always save when toggling OFF
      shouldAutoSave = true;
    } else {
      // Toggling ON - check if we have saveable data
      switch (alertKey) {
        case "high":
        case "low":
          shouldAutoSave = newConfig.value !== "";
          break;
        case "zero":
        case "dataLoss":
        case "noDataChange":
          shouldAutoSave = newConfig.minutes !== ""; // Will be "1" from default
          break;
        case "change":
          shouldAutoSave =
            newConfig.percentage !== "" && newConfig.minutes !== ""; // minutes will be "1" from default
          break;
        case "textContains":
          shouldAutoSave = newConfig.text !== "";
          break;
        case "textChange":
        case "eventTextChange":
        case "valueChange":  // ADD THIS LINE
          shouldAutoSave = true; // No input needed
          break;
        case "eventDaysAway":
          shouldAutoSave = newConfig.days !== "";
          break;
        default:
          shouldAutoSave = false;
      }
    }

    console.log(
      `handleToggle: alertKey=${alertKey}, checked=${checked}, shouldAutoSave=${shouldAutoSave}, config=`,
      newConfig
    );
    /*
  if (shouldAutoSave) {
    onInputChange(`${alertKey}.toggle`, updatedConfig);
  }
*/

    // Only auto-save when toggling OFF, not ON
    if (!checked && shouldAutoSave) {
      onInputChange(`${alertKey}.toggle`, updatedConfig);
    }
  };

  // Determine card border color based on save status
  const getCardBorderColor = () => {
    if (!enabled) return "#e0e0e0";

    // Check if any field in this alert has a save status
    const alertFields = Object.keys(saveStatus || {}).filter((key) =>
      key.startsWith(`${alertKey}.`)
    );

    if (alertFields.some((key) => saveStatus[key] === "unsaved"))
      return "#f44336"; // Red
    if (alertFields.some((key) => saveStatus[key] === "saving"))
      return "#4caf50"; // Green
    if (alertFields.some((key) => saveStatus[key] === "saved"))
      return "#9e9e9e"; // Grey
    if (alertFields.some((key) => saveStatus[key] === "error"))
      return "#ff9800"; // Orange

    return "#4caf50"; // Default green for enabled
  };

  const renderContent = () => {
    switch (alertKey) {
      case "high":
        return (
          <>
            <div
              style={{ marginBottom: "8px", color: "#666", fontSize: "14px" }}
            >
              Alert when value exceeds:
            </div>
            <LargeInput
              type="number"
              placeholder="Enter threshold value"
              value={config.value}
              onChange={(val) => {
                const updatedConfig = {
                  ...alertConfig,
                  high: { ...config, value: val },
                };
                setAlertConfig(updatedConfig);
                onInputChange(`${alertKey}.value`, updatedConfig);
              }}
              saveStatus={saveStatus?.[`${alertKey}.value`]}
              fieldKey={`${alertKey}.value`}
            />
          </>
        );

      case "low":
        return (
          <>
            <div
              style={{ marginBottom: "8px", color: "#666", fontSize: "14px" }}
            >
              Alert when value drops below:
            </div>
            <LargeInput
              type="number"
              placeholder="Enter threshold value"
              value={config.value}
              onChange={(val) => {
                const updatedConfig = {
                  ...alertConfig,
                  low: { ...config, value: val },
                };
                setAlertConfig(updatedConfig);
                onInputChange(`${alertKey}.value`, updatedConfig);
              }}
              saveStatus={saveStatus?.[`${alertKey}.value`]}
              fieldKey={`${alertKey}.value`}
            />
          </>
        );

      case "zero":
        return (
          <>
            <div
              style={{ marginBottom: "8px", color: "#666", fontSize: "14px" }}
            >
              Alert after value stays at zero for:
            </div>
            <LargeInput
              type="number"
              placeholder="Enter number of minutes"
              value={config.minutes}
              onChange={(val) => {
                const updatedConfig = {
                  ...alertConfig,
                  zero: { ...config, minutes: val },
                };
                setAlertConfig(updatedConfig);
                onInputChange(`${alertKey}.minutes`, updatedConfig);
              }}
              suffix="minutes"
              saveStatus={saveStatus?.[`${alertKey}.minutes`]}
              fieldKey={`${alertKey}.minutes`}
            />
          </>
        );

      case "dataLoss":
        return (
          <>
            <div
              style={{ marginBottom: "8px", color: "#666", fontSize: "14px" }}
            >
              Alert after no data received for:
            </div>
            <LargeInput
              type="number"
              placeholder="Enter number of minutes"
              value={config.minutes}
              onChange={(val) => {
                const updatedConfig = {
                  ...alertConfig,
                  dataLoss: { ...config, minutes: val },
                };
                setAlertConfig(updatedConfig);
                onInputChange(`${alertKey}.minutes`, updatedConfig);
              }}
              suffix="minutes"
              saveStatus={saveStatus?.[`${alertKey}.minutes`]}
              fieldKey={`${alertKey}.minutes`}
            />
          </>
        );

      case "noDataChange":
        return (
          <>
            <div
              style={{ marginBottom: "8px", color: "#666", fontSize: "14px" }}
            >
              Alert after value stays unchanged for:
            </div>
            <LargeInput
              type="number"
              placeholder="Enter number of minutes"
              value={config.minutes}
              onChange={(val) => {
                const updatedConfig = {
                  ...alertConfig,
                  noDataChange: { ...config, minutes: val },
                };
                setAlertConfig(updatedConfig);
                onInputChange(`${alertKey}.minutes`, updatedConfig);
              }}
              suffix="minutes"
              saveStatus={saveStatus?.[`${alertKey}.minutes`]}
              fieldKey={`${alertKey}.minutes`}
            />
          </>
        );

      case "valueChange":
        return (
          <div style={{ color: "#666", fontSize: "14px" }}>
            Alert whenever the value changes (numeric or text)
          </div>
        );

      case "change":
        return (
          <>
            <div
              style={{ marginBottom: "8px", color: "#666", fontSize: "14px" }}
            >
              Alert when value changes by more than:
            </div>
            <div style={{ marginBottom: "12px" }}>
              <LargeInput
                type="number"
                placeholder="Percentage"
                value={config.percentage}
                onChange={(val) => {
                  const updatedConfig = {
                    ...alertConfig,
                    change: { ...config, percentage: val },
                  };
                  setAlertConfig(updatedConfig);
                  onInputChange(`${alertKey}.percentage`, updatedConfig);
                }}
                suffix="percent"
                saveStatus={saveStatus?.[`${alertKey}.percentage`]}
                fieldKey={`${alertKey}.percentage`}
              />
            </div>
            <div
              style={{ marginBottom: "8px", color: "#666", fontSize: "14px" }}
            >
              Within time period:
            </div>
            <LargeInput
              type="number"
              placeholder="Time period"
              value={config.minutes}
              onChange={(val) => {
                const updatedConfig = {
                  ...alertConfig,
                  change: { ...config, minutes: val },
                };
                setAlertConfig(updatedConfig);
                onInputChange(`${alertKey}.minutes`, updatedConfig);
              }}
              suffix="minutes"
              saveStatus={saveStatus?.[`${alertKey}.minutes`]}
              fieldKey={`${alertKey}.minutes`}
            />
          </>
        );

      case "textContains":
        return (
          <>
            <div
              style={{ marginBottom: "8px", color: "#666", fontSize: "14px" }}
            >
              Alert when text contains:
            </div>
            <LargeInput
              type="text"
              placeholder="Enter text to watch for"
              value={config.text}
              onChange={(val) => {
                const updatedConfig = {
                  ...alertConfig,
                  textContains: { ...config, text: val },
                };
                setAlertConfig(updatedConfig);
                onInputChange(`${alertKey}.text`, updatedConfig);
              }}
              saveStatus={saveStatus?.[`${alertKey}.text`]}
              fieldKey={`${alertKey}.text`}
            />
          </>
        );

      case "textChange":
        return (
          <div style={{ color: "#666", fontSize: "14px" }}>
            Alert whenever the text value changes
          </div>
        );

      case "eventDaysAway":
        return (
          <>
            <div
              style={{ marginBottom: "8px", color: "#666", fontSize: "14px" }}
            >
              Alert when event is within:
            </div>
            <LargeInput
              type="number"
              placeholder="Number of days"
              value={config.days}
              onChange={(val) => {
                const updatedConfig = {
                  ...alertConfig,
                  eventDaysAway: { ...config, days: val },
                };
                setAlertConfig(updatedConfig);
                onInputChange(`${alertKey}.days`, updatedConfig);
              }}
              suffix="days"
              saveStatus={saveStatus?.[`${alertKey}.days`]}
              fieldKey={`${alertKey}.days`}
            />
          </>
        );

      case "eventTextChange":
        return (
          <div style={{ color: "#666", fontSize: "14px" }}>
            Alert when event description or details change
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div
      style={{
        backgroundColor: enabled ? "#f5f5f5" : "#fafafa",
        border: `2px solid ${getCardBorderColor()}`, // Dynamic border color based on save status
        borderRadius: "8px",
        //        padding: "16px",
        padding: window.innerWidth <= 768 ? "8px" : "16px", // 8px on mobile, 12px on desktop
        marginBottom: "12px",
        transition: "all 0.3s",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          marginBottom: enabled ? "16px" : "0",
        }}
      >
        <ToggleSwitch checked={enabled} onChange={handleToggle} />
        <span style={{ fontSize: "16px", fontWeight: "600", color: "#333" }}>
          {emoji} {title}
        </span>
      </div>
      {enabled && renderContent()}
    </div>
  );
}
