import React, { useState, createContext, useContext } from 'react';

// Create a Context for the depth
const DepthContext = createContext();

const ExpanderCollapser = ({ children, agentInput }) => {
  const [isExpanded, setIsExpanded] = useState(agentInput?.expand === "yes");
  const depth = useContext(DepthContext) || 0; // Get the current depth from context

  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <DepthContext.Provider value={depth + 1}> {/* Increment depth for children */}
   {/*   <div style={{ marginLeft: depth * 20 }}> */} {/* Indent based on depth */}
      <div> {/* Indent based on depth */}

{!isExpanded && (
        <button onClick={toggleExpand}>
          {isExpanded ? 'Collapse' : 'Expand'}
        </button>
)}

        {isExpanded && <div>{children}</div>}

{isExpanded && (
        <button onClick={toggleExpand}>
          {isExpanded ? 'Collapse' : 'Expand'}
        </button>
)}

      </div>
    </DepthContext.Provider>
  );
};

export default ExpanderCollapser;
