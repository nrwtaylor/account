import React, { createContext, useContext, useState } from 'react';

const TokenContext = createContext();

export const TokenProvider = ({ children }) => {
    const [token, setToken] = useState();

// lets try this as a processed string.

    return (
        <LensContext.Provider value={{ token, setToken }}>
            {children}
        </LensContext.Provider>
    );
};

export const useToken = () => {
    return useContext(TokenContext);
};
