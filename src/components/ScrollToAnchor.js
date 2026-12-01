import React, { useEffect, useState, useRef } from 'react';

const ScrollToAnchor = ({ targetId }) => {
  const [isPressed, setIsPressed] = useState(false);
  const scrollRef = useRef(null);

  const handleScroll = () => {

console.log("ScrollToAnchor Clicked");
setIsPressed(true);

    const targetElement = document.querySelector(`a[name="${targetId}"]`);

console.log("ScrollToAnchor targetElement", targetElement);



    if (targetElement) {
      setIsPressed(true);
      // Scroll to the target element
console.log("ScrollToAnchor targetElement", targetElement);
      targetElement.scrollIntoView({ behavior: 'smooth' });

      // Set a timeout to reset the pressed state after scrolling
//      const timeout = setTimeout(() => {
        setIsPressed(false);
//      }, 500); // Adjust the timeout duration as needed

      // Clear the timeout if the component unmounts before it completes
      return () => clearTimeout(timeout);
    }


  };

useEffect(()=>{

console.log("ScrollToAnchor isPressed", isPressed);

},[isPressed]);

  return (
    <div>
      <button
        onClick={handleScroll}
        style={{
          backgroundColor: isPressed ? 'lightgray' : 'blue',
          color: 'white',
          padding: '10px 20px',
          border: 'none',
          borderRadius: '5px',
          cursor: 'pointer',
        }}
      >
        {isPressed ? 'Scrolling...' : 'Scroll to Anchor'}
      </button>
    </div>
  );
};

export default ScrollToAnchor;
