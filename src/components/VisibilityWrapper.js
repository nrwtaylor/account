import React, { useState, useEffect } from "react";
import { useInView, InView } from "react-intersection-observer";

const VisibilityWrapper = ({ children }) => {
  const [closestChildIndex, setClosestChildIndex] = useState(null);

  const [visibleIndex, setVisibleIndex] = useState(null);
  const [visibleIndexes, setVisibleIndexes] = useState([]);

  useEffect(() => {
    const n = [...visibleIndexes].sort((a, b) => a - b);

    const middleElement = getMiddleElement(n);

    console.debug("VisibilityWrapper middleElement", middleElement);
    if (middleElement !== null) {
      // Check if the middle element is valid

      //if (visibleIndexes.includes(0)) {}

      console.debug("VisibilityWrapper x", Math.max(...visibleIndexes));
      //if (visibleIndexes.includes(visibleIndexes.length-1)) {}

      console.debug("VisibilityWrapper setVisibleElement", middleElement);

      setVisibleIndex(middleElement); // Set the visible index only if it's valid
    } else {
      console.warn("No middle element found, visibleIndexes may be empty.");
    }
  }, [visibleIndexes]);

  useEffect(() => {}, [visibleIndex]);

  function getMiddleElement(visibleIndexes) {
    //    if (visibleIndexes.length === 0) {
    //        return null; // or handle the empty array case as needed
    //    }

    //if (visibleIndexes == null) {return false;}

    const minIndex = Math.min(visibleIndexes);
    const maxIndex = Math.max(visibleIndexes);

    if (visibleIndexes.length == 1) {
      return visibleIndexes[0];
    }

    if (visibleIndexes.length == 2) {
      return visibleIndexes[1];
    }

    if (visibleIndexes.length <= 1 && visibleIndexes.includes(0)) {
      return visibleIndexes[0];
    }

    if (children) {
      if (
        visibleIndexes.length <= 4 &&
        Math.max(visibleIndexes) === children.length - 1
      ) {
        return visibleIndexes[children.length - 1];
      }
    }

    if (visibleIndexes.length <= 2 && visibleIndexes.includes(0)) {
      return visibleIndexes[1];
    }

    if (visibleIndexes.length <= 3 && visibleIndexes.includes(0)) {
      return visibleIndexes[2];
    }

    if (visibleIndexes.length == 1 && !visibleIndexes.includes(0)) {
      return visibleIndexes[0];
    }

    if (visibleIndexes.length <= 2 && !visibleIndexes.includes(0)) {
      return visibleIndexes[visibleIndexes.length - 1];
    }
    /*
if (visibleIndexes.length <= 7 && Math.max(visibleIndexes) === children.length - 1 ) {

return visibleIndexes[children.length -1];

}
*/

    if (visibleIndexes.length === 3 && !visibleIndexes.includes(0)) {
      return visibleIndexes[visibleIndexes.length - 2];
    }

    /*  
    if (visibleIndexes.length < 2) {
//return visibleIndexes[visibleIndexes.length];
        return 0; // or handle the case where there are not enough elements
    }

    return visibleIndexes[visibleIndexes.length - 2];

*/

    var middleIndex = Math.floor(visibleIndexes.length / 2) + 1;
    console.debug("VisibilityWrapper middleIndex", middleIndex);
    console.debug("VisibilityWrapper visibleIndexes", visibleIndexes);

    //if (middleIndex > visibleIndexes.length) {middleIndex = wvisibleIndex.length;}
    return visibleIndexes[middleIndex];
  }

  const handleInViewChange = (inView, entry, index) => {
    console.debug("VisibilityWrapper inView", inView);

    console.debug("VisibilityWrapper handleInViewChange entry", entry);

    if (inView) {
      setClosestChildIndex(index);
    }

    if (inView) {
      // Add the index to the visibleIndexes array if it's not already present
      setVisibleIndexes((prevIndexes) => {
        if (!prevIndexes.includes(index)) {
          return [...prevIndexes, index];
        }
        return prevIndexes;
      });
    } else {
      // Remove the index from the visibleIndexes array if it goes out of view
      setVisibleIndexes((prevIndexes) =>
        prevIndexes.filter((i) => i !== index)
      );
    }

    return;
    if (inView) {
      const rect = entry.target.getBoundingClientRect();
      const centerY = window.innerHeight / 2;

      // Calculate the distance from the center of the viewport
      const distanceFromCenter = Math.abs(rect.top + rect.height / 2 - centerY);
      console.debug("VisibilityWrapper distanceFromCenter", distanceFromCenter);
      // Update the visible index if it's the closest to the center
      setVisibleIndex((prevIndex) => {
        if (prevIndex === null) return index; // If no previous index, set the current one

        const prevRect = entry.target.getBoundingClientRect();
        const prevDistanceFromCenter = Math.abs(
          prevRect.top + prevRect.height / 2 - centerY
        );

        return distanceFromCenter < prevDistanceFromCenter ? index : prevIndex;
      });
    }
  };

  // Function to handle when a child comes into view
  const handleIntersection = (index, inView) => {
    if (inView) {
      setClosestChildIndex(index);
    }
  };

  return (
    <div>
      {children ? (
        React.Children.map(children, (child, index) => {
          const isVisible = index === visibleIndex; // Determine if the current child is visible

          const childKey = child.key || index; // Use the child's key if it exists, otherwise use the index

          return (
            <InView
              as="div"
              onChange={(inView, entry) =>
                handleInViewChange(inView, entry, index)
              }
            >
              <div style={{ margin: "0px 0" }} key={childKey}>
                {React.isValidElement(child) && child.type !== React.Fragment
                  ? React.cloneElement(child, { isVisible }) // Pass the isVisible prop to the child
                  : child // Render the child as is if it's not a valid React element or is a Fragment
                }

                {false && index === visibleIndex && (
                  <>
                    INDEX {index}
                    <br />
                    VISIBLE INDEX {visibleIndex}
                    <br />
                    CLOSEST CHILD INDEX {closestChildIndex}
                    <br />
                    VISIBLE INDEXES {JSON.stringify(visibleIndexes)}
                    <br />
                  </>
                )}
              </div>
            </InView>
          );
        })
      ) : (
        <div></div> // Optional: Render a message or nothing if children are null
      )}
    </div>
  );

  return (
    <div>
      {React.Children.map(children, (child, index) => {
        //setVisibleIndex(e);
        const isVisible = index === visibleIndex; // Determine if the current child is visible

        return (
          <InView
            as="div"
            onChange={(inView, entry) =>
              handleInViewChange(inView, entry, index)
            }
          >
            {/*       <InView as="div" onChange={(inView, entry) => handleInViewChange(inView, entry, index)}> */}
            <div style={{ margin: "20px 0" }} key={index}>
              {/*{child}*/}
              {React.cloneElement(child, { isVisible })}{" "}
              {/* Pass the isVisible prop to the child */}
              {false && index === visibleIndex && (
                <>
                  INDEX{index}
                  <br />
                  VISIBLE INDEX{visibleIndex}
                  <br />
                  CLOSESTCHILDINDEX{closestChildIndex}
                  <br />
                  VISIBLE INDEXES{JSON.stringify(visibleIndexes)}
                  <br />
                </>
              )}
            </div>
          </InView>
        );
      })}
    </div>
  );

  return <div>{children}</div>;

  return (
    <div>
      {React.Children.map(children, (child, index) => {
        const [ref, inView] = useInView({
          threshold: 0,
          triggerOnce: false,
        });

        // Call the intersection handler
        handleIntersection(index, inView);

        return (
          <div ref={ref} style={{ margin: "20px 0" }} key={index}>
            {child}
          </div>
        );
      })}
      {closestChildIndex !== null && (
        <div>Closest child index: {closestChildIndex}</div>
      )}
    </div>
  );
};

export default VisibilityWrapper;
