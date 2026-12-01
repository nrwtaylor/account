import React, { useState } from 'react';
import { createItem } from 'util/db';// Adjust the import path as needed

function UploadJSON( {onProcessData } ) {
  const [textData, setTextData] = useState('');

  const handleTextChange = (event) => {
    const textData = event.target.value;
    setTextData(textData); // Update local state
    const jsonData = processDataToJSON(textData);
    if (onProcessData) { // Check if onProcessData is a function before calling
      onProcessData(jsonData); // Pass the processed JSON data to the parent component
    }
  };
console.log(onProcessData)
  const processDataToJSON = (text) => {
    const patterns = [
      { key: 'PSR', regex: /PSR(\d+\.\d+)%/ },
      { key: 'Sharpe_Ratio', regex: /Sharpe Ratio(\d+\.\d+)/ },
      { key: 'Total_Trades', regex: /Total Trades(\d+)/ },
      { key: 'Average_Win', regex: /Average Win(\d+\.\d+)%/ },
      { key: 'Average_Loss', regex: /Average Loss(-\d+\.\d+)%/ },
      { key: 'Compounding_Annual_Return', regex: /Compounding Annual Return(\d+\.\d+)%/ },
      { key: 'Drawdown', regex: /Drawdown(\d+\.\d+)%/ },
      { key: 'Expectancy', regex: /Expectancy(\d+\.\d+)/ },
      { key: 'Net_Profit', regex: /Net Profit(\d+\.\d+)%/ },
      { key: 'Sortino_Ratio', regex: /Sortino Ratio(\d+\.\d+)/ },
      { key: 'Loss_Rate', regex: /Loss Rate(\d+)%/ },
      { key: 'Win_Rate', regex: /Win Rate(\d+)%/ },
      { key: 'Profit_Loss_Ratio', regex: /Profit-Loss Ratio(\d+\.\d+)/ },
      { key: 'Alpha', regex: /Alpha(\d+\.\d+)/ },
      { key: 'Beta', regex: /Beta(\d+\.\d+)/ },
      { key: 'Annual_Standard_Deviation', regex: /Annual Standard Deviation(\d+\.\d+)/ },
      { key: 'Annual_Variance', regex: /Annual Variance(\d+\.\d+)/ },
      { key: 'Information_Ratio', regex: /Information Ratio(\d+\.\d+)/ },
      { key: 'Tracking_Error', regex: /Tracking Error(\d+\.\d+)/ },
      { key: 'Treynor_Ratio', regex: /Treynor Ratio(\d+\.\d+)/ },
      { key: 'Total_Fees', regex: /Total Fees\$(\d+,\d+\.\d+)/ },
      { key: 'Estimated_Strategy_Capacity', regex: /Estimated Strategy Capacity\$(\d+,\d+\.\d+)/ },
      { key: 'Lowest_Capacity_Asset', regex: /Lowest Capacity Asset(\w+)/ },
      { key: 'Portfolio_Turnover', regex: /Portfolio Turnover(\d+\.\d+)%/ },
    ];
    
    const data = {};
    patterns.forEach(({ key, regex }) => {
      const match = text.match(regex);
      if (match) {
        data[key] = match[1].includes('%') ? parseFloat(match[1].replace('%', '')) : parseFloat(match[1]);
      }
    });
  
    return data;
  };

  const handleUpload = async () => {
    const jsonData = processDataToJSON(textData);
    try {
      await createItem(jsonData); // Assuming createItem is a function to add data to Firestore
      alert('Data uploaded successfully');
    } catch (error) {
      console.error('Error uploading data:', error);
      alert('Failed to upload data');
    }
  };

  return (

      <textarea
        value={textData}
        onChange={handleTextChange}
        rows="10"
        cols="40"
        placeholder="Paste your data here"
      />


  );
}

export default UploadJSON;

