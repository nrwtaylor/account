import React, { useEffect, createContext, useContext, useState } from 'react';

const LensContext = createContext();

export const LensProvider = ({ children }) => {
    const [lens, setLens] = useState();

    const [count, setCount] = useState();

const [isModal, setIsModal] = useState(false);

useEffect(()=>{

console.log("LensContext isModal", isModal);

}, [isModal]);

// lets try this as a processed string.

    return (
        <LensContext.Provider value={{ isModal, setIsModal, count, setCount, lens, setLens }}>
            {children}
        </LensContext.Provider>
    );
};

export const useLens = () => {
    return useContext(LensContext);
};
