import React, { createContext, useContext, useState } from 'react';

const ThingBugContext = createContext();

export const ThingBugProvider = ({ children }) => {
  const [openThingBug, setOpenThingBug] = useState(null);
  // openThingBug structure: { gridId: string, key: string } or null
  
  const openThingBugForGrid = (gridId, key) => {
    setOpenThingBug({ gridId, key });
  };
  
  const closeThingBug = () => {
    setOpenThingBug(null);
  };
  
  const isThingBugOpen = (gridId, key) => {
    return openThingBug?.gridId === gridId && openThingBug?.key === key;
  };

  return (
    <ThingBugContext.Provider value={{ 
      openThingBug, 
      setOpenThingBug,
      openThingBugForGrid,
      closeThingBug,
      isThingBugOpen
    }}>
      {children}
    </ThingBugContext.Provider>
  );
};

export const useThingBug = () => {
  return useContext(ThingBugContext);
};
