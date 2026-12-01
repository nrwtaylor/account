import React, { useState } from 'react';
import axios from 'axios';
import sha256 from 'crypto-js/sha256';
import Base64 from 'crypto-js/enc-base64';

const API_BASE_URL = "https://www.quantconnect.com/api/v2";
const USER_ID = "219629"; // Replace with your User ID
const API_TOKEN = "29c1b4198d60180533b5e2f60bc6e46c01278b3255487a84e4b98172c59aa779"; // Replace with your API Token

function QuantConnectAPIComponent() {
  const [isAuthenticated, setIsAuthenticated] = useState(null);

  const [backtestResult, setBacktestResult] = useState(null);
const [backtestError, setBacktestError] = useState(null);


  async function authenticate() {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const timeStampedToken = `${API_TOKEN}:${timestamp}`;
  
    // Use the Web Crypto API to hash the timestamped token
    const encoder = new TextEncoder();
    const data = encoder.encode(timeStampedToken);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer)); // Convert buffer to byte array
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join(''); // Convert bytes to hex string
  
    // Prepare the authentication string
    const authentication = `${USER_ID}:${hashHex}`;
    const apiToken = window.btoa(authentication); // Encode to Base64
  
    try {
      const response = await axios.post(`${API_BASE_URL}/authenticate`, {}, {
        headers: {
          'Authorization': `Basic ${apiToken}`,
          'Timestamp': timestamp
        }
      });
  
      if(response.data.success) {
        setIsAuthenticated(true);
        fetchBacktestResults(apiToken, timestamp); // Call fetchBacktestResults here with the necessary parameters
      }
    } catch (error) {
      console.error('Authentication error:', error);
      setIsAuthenticated(false);
    }
  }



// Define your project ID and backtest ID


// Function to fetch backtest results
const fetchBacktestResults = async (apiToken, timestamp) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/backtests/read`,
        { projectId: "15424368", backtestId: "8a609e8de22bf3a91fa33fb8745e8929" },
        {
          headers: {
            'Authorization': `Basic ${apiToken}`,
            'Timestamp': timestamp
          }
        }
      );
      setBacktestResult(response.data); // Adjust according to the actual response structure
    } catch (error) {
      console.error('Error fetching backtest results:', error);
      setBacktestError(error);
    }
  };

  return (
    <div>
      <button onClick={authenticate}>Authenticate with QuantConnect</button>
      {isAuthenticated !== null && (
        <div>
          {isAuthenticated ? 'Authentication Successful' : 'Authentication Failed'}
        </div>
      )}
         {backtestResult && <div>{JSON.stringify(backtestResult)}</div>}

     
    </div>
  );
}

export default QuantConnectAPIComponent;
