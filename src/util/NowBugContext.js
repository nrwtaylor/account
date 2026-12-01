import React, { createContext, useContext, useState } from 'react';

const NowBugContext = createContext();

export const NowBugProvider = ({ children }) => {
  const [count, setCount] = useState(0);
  const [closestChildIndex, setClosestChildIndex] = useState();
  const [visibleIndexes, setVisibleIndexes ] = useState([]);


  const [nowBugCount, setNowBugCount] = useState();


    return (
        <NowBugContext.Provider value={{ nowBugCount, setNowBugCount, count, setCount,visibleIndexes, setVisibleIndexes, closestChildIndex, setClosestChildIndex }}>
            {children}
        </NowBugContext.Provider>
    );

};

export const useNowBug = () => {
    return useContext(NowBugContext);
};
