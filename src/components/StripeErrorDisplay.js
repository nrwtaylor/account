import React from "react";

const StripeErrorDisplay = ({ error, onRetry }) => {
  const getErrorDetails = () => {
    const errorString = error?.message || error?.toString() || "";

    // Network/Fetch Error
    if (
      errorString.includes("NetworkError") ||
      errorString.includes("Failed to fetch") ||
      errorString.includes("Network request failed")
    ) {
      return {
        type: "network",
        title: "Connection Lost",
        message: "We're having trouble connecting to Stackr services.",
        suggestions: [
          "Check your internet connection",
          "Verify your firewall isn't blocking the connection",
          "Try refreshing the page",
        ],
        icon: "🌐",
      };
    }

    // Default/Unknown Error
    return {
      type: "unknown",
      title: "Something Went Wrong",
      message: "We encountered an unexpected error while loading your subscription data.",
      suggestions: [
        "Try refreshing the page",
        "Clear your browser cache",
        "Contact support if the problem persists",
      ],
      icon: "⚠️",
    };
  };

  const errorDetails = getErrorDetails();

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconContainer}>
          <span style={styles.icon}>{errorDetails.icon}</span>
        </div>
        
        <h2 style={styles.title}>{errorDetails.title}</h2>
        <p style={styles.message}>{errorDetails.message}</p>

        <div style={styles.suggestions}>
          <p style={styles.suggestionsTitle}>Try these steps:</p>
          <ul style={styles.suggestionsList}>
            {errorDetails.suggestions.map((suggestion, index) => (
              <li key={index} style={styles.suggestionItem}>
                {suggestion}
              </li>
            ))}
          </ul>
        </div>

        {onRetry && (
          <button onClick={onRetry} style={styles.retryButton}>
            Try Again
          </button>
        )}

        <div style={styles.footer}>
          <p style={styles.footerText}>
            Need help?{" "}
            <a href="mailto:nick@stackr.com" style={styles.link}>
              Contact Support
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "100vh",
    backgroundColor: "#f7f9fc",
    padding: "20px",
  },
  card: {
    backgroundColor: "white",
    borderRadius: "12px",
    boxShadow: "0 4px 6px rgba(0, 0, 0, 0.07), 0 2px 4px rgba(0, 0, 0, 0.05)",
    padding: "40px",
    maxWidth: "500px",
    width: "100%",
    textAlign: "center",
  },
  iconContainer: {
    marginBottom: "20px",
  },
  icon: {
    fontSize: "64px",
    display: "inline-block",
  },
  title: {
    fontSize: "24px",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "12px",
    marginTop: "0",
  },
  message: {
    fontSize: "16px",
    color: "#4a5568",
    lineHeight: "1.6",
    marginBottom: "24px",
  },
  suggestions: {
    textAlign: "left",
    backgroundColor: "#f7fafc",
    borderRadius: "8px",
    padding: "20px",
    marginBottom: "24px",
  },
  suggestionsTitle: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#2d3748",
    marginTop: "0",
    marginBottom: "12px",
  },
  suggestionsList: {
    margin: "0",
    paddingLeft: "20px",
  },
  suggestionItem: {
    fontSize: "14px",
    color: "#4a5568",
    marginBottom: "8px",
    lineHeight: "1.5",
  },
  retryButton: {
    backgroundColor: "#4299e1",
    color: "white",
    border: "none",
    borderRadius: "6px",
    padding: "12px 32px",
    fontSize: "16px",
    fontWeight: "500",
    cursor: "pointer",
    transition: "background-color 0.2s",
    marginBottom: "20px",
  },
  footer: {
    borderTop: "1px solid #e2e8f0",
    paddingTop: "20px",
  },
  footerText: {
    fontSize: "14px",
    color: "#718096",
    margin: "0",
  },
  link: {
    color: "#4299e1",
    textDecoration: "none",
    fontWeight: "500",
  },
};

export default StripeErrorDisplay;
