import React, { useState, useEffect, useRef } from 'react';

const HeightWrapper = ({ children }) => {
    const [wrapperHeight, setWrapperHeight] = useState(0);
    const wrapperRef = useRef(null);

    useEffect(() => {
        // Update the height of the wrapper whenever it changes
//        if (wrapperRef.current) {
//            setWrapperHeight(wrapperRef.current.clientHeight);
//        }

        if (wrapperRef.current) {
            const currentHeight = wrapperRef.current.clientHeight;
            if (currentHeight > wrapperHeight) {
                setWrapperHeight(currentHeight);
            }
        }

    }, [children]); // Depend on children to update height when content changes

    return (
        <div
            ref={wrapperRef}
            style={{
                padding: '10px',
                border: '1px solid #ccc',
                minHeight: `${wrapperHeight}px`, // Set minHeight based on tracked height
                transition: 'min-height 0.3s ease', // Smooth transition for height changes
            }}
        >
            {children}
        </div>
    );
};

export default HeightWrapper;
