import React, { useEffect, useState } from 'react';

const JsonFetcher = ({ url }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        const jsonData = await response.json();
        setData(jsonData);
      } catch (err) {
        setError(err.message);
      }
    };

    fetchData();
  }, [url]); // Dependency array includes url to refetch if it changes

  if (error) {
    return <div>Error: {error}</div>;
  }

  if (!data) {
    return <div>Loading...</div>;
  }

  // Assuming the JSON structure has a key 'web'
  const { web } = data;

  return (
    <div>
{/*      <h1>Web Content</h1>*/}
      <div dangerouslySetInnerHTML={{ __html: data?.thingReport?.web }} />
    </div>
  );
};

export default JsonFetcher;
