import React from 'react';
import { sanitizeDateline } from "stack-js/src/util/dateline.js";

/**
 * TemporalMarker - Displays time boundaries between messages
 * Uses time-distance complexity factoring from now
 */
const TemporalMarker = ({ dateline }) => {
  if (!dateline) return null;

  const sanitized = sanitizeDateline(dateline);
  const messageDate = new Date(sanitized);
  
  if (isNaN(messageDate.getTime())) return null;

  const now = new Date();
  const timeDiff = messageDate - now;
  const daysDiff = Math.abs(timeDiff / (1000 * 60 * 60 * 24));
  const yearsDiff = Math.abs(messageDate.getFullYear() - now.getFullYear());

  let displayText = '';

  // Within ~7 days: Show ONLY day name (e.g., "Tuesday")
  if (daysDiff <= 7) {
    displayText = messageDate.toLocaleString(undefined, { weekday: 'long' });
  }
  // 7-30 days: Show "Sunday, February 16"
  else if (daysDiff <= 30) {
    displayText = messageDate.toLocaleString(undefined, { 
      weekday: 'long',
      month: 'long', 
      day: 'numeric'
    });
  }
  // 30 days - 1 year: Check if it's the 1st of month (first month marker)
  else if (yearsDiff < 1) {
    const isFirstOfMonth = messageDate.getDate() === 1;
    
    if (isFirstOfMonth) {
      // First month marker: "March 1, 2026"
      displayText = messageDate.toLocaleString(undefined, { 
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      });
    } else {
      // Subsequent month markers: "April 2026"
      displayText = messageDate.toLocaleString(undefined, { 
        month: 'long',
        year: 'numeric'
      });
    }
  }
  // Beyond 1 year: Show "2027"
  else {
    displayText = messageDate.toLocaleString(undefined, { 
      year: 'numeric'
    });
  }

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      padding: '0px 0'
    }}>
      <div style={{ width: '70%' }} />
      <div style={{
        flex: 1,
        height: '1px',
        backgroundColor: '#757575'
      }} />
      <span style={{
        fontSize: '0.875em',
        color: '#757575',
        whiteSpace: 'nowrap',
        marginLeft: '8px'
      }}>
        {displayText}
      </span>
    </div>
  );
};

export default TemporalMarker;
