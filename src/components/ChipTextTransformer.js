import React, { useState, useEffect } from "react";

import { useLens } from "./../util/LensContext";
import EditLensModal from "./EditLensModal";

import { useMediaQuery } from "@mui/material";

import { chipStyle, hoverStyle } from "util/styles";

const ChipTextTransformer = ({ agentInput, onThingReport }) => {
  const [isEditing, setIsEditing] = useState(false);
  //  const [inputValue, setInputValue] = useState(lens?.text ?? '');
  const [timer, setTimer] = useState(null);

  //  const [buttonText, setButtonText] = useState(agentInput?.text ?? "Lens");

  const isSmallScreen = useMediaQuery((theme) => theme.breakpoints.down("sm"));

  const { lens, setLens } = useLens();

  const [buttonText, setButtonText] = useState(lens?.text ?? "Lens");
  //const [buttonText, setButtonText] = useState(lens && lens?.text !== "" ? lens.text : "Lens");

  const [inputValue, setInputValue] = useState(lens?.text ?? "");

  /*
useEffect(()=>{

console.log("ChipTransformerText agentInput", agentInput);

if (agentInput?.text) {

console.log("ChipTransformerText text", agentInput?.text);

setButtonText(agentInput?.text);

}

}, [agentInput]);
*/

  useEffect(() => {
    if (lens == null) {
      return;
    }
    if (lens?.text == null) {
      return;
    }
    //if (lens?.text === "") {setButtonText("Lens"); return;}

    if (lens.text === "") {
      setButtonText("Lens");
      return;
    }

    //if (lens?.text === "" ) {return;}
    console.log("ChipTextTransformer lens?.text", lens?.text);
    setButtonText(lens?.text);
  }, [lens]);

  /*
useEffect(() => {

console.log("ChipTextTransformer text", agentInput?.text);

}, [agentInput?.text]);
*/
  const handleClick = () => {
    setIsEditing(true);
  };

  const handleChange = (e) => {
    setInputValue(e.target.value);
    // Clear the timer if the input changes
    if (timer) {
      clearTimeout(timer);
      setTimer(null);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleSubmit();
    }
  };

  useEffect(() => {
    return;
    if (inputValue.trim() !== "") {
      // Set a timer to trigger submit after 2 seconds
      const newTimer = setTimeout(() => {
        handleSubmit();
      }, 2000);
      setTimer(newTimer);
    }

    // Cleanup the timer on component unmount or when inputValue changes
    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [inputValue]);

  const handleSubmit = () => {
    //    if (inputValue.trim() === '') return; // Prevent submission if input is empty
    console.log("Submitted:", inputValue);
    // Call the onThingReport prop function with the input value
    if (onThingReport) {
      onThingReport(inputValue);
    }

    //setLens((l) => return ({...l,text:inputValue}) );
    setLens((l) => ({ ...l, text: inputValue }));
    // Reset the state after submission
    setIsEditing(false);

    if (inputValue == "") {
      setButtonText("Lens");
    } else {
      setButtonText(inputValue);
    }
    setInputValue("");
  };

  const [editingLens, setEditingLens] = useState(false);
  return (
    <div
      style={{ position: "relative", display: "flex", alignItems: "center" }}
    >
      {isSmallScreen && isEditing && (
        <EditLensModal onDone={() => {
console.log("ChipTextTransformer onDone");
setIsEditing(false)}} />
      )}

      {!isSmallScreen && isEditing ? (
        <>
          <input
            type="text"
            value={inputValue}
            onChange={handleChange}
            onKeyDown={handleKeyDown} // Add key down event listener
            placeholder="Type something..."
            autoFocus
            style={chipStyle}
          />
          <div
            onClick={() => {
              setIsEditing(false);
              setButtonText("Lens");

              setLens((l) => ({ ...l, text: "" }));
              // Reset the state after submission
              setIsEditing(false);
              setInputValue("");
            }} // Set isEditing to false
            style={{
              width: "24px",
              height: "24px",
              borderRadius: "50%",
              backgroundColor: "grey",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              marginLeft: "8px", // Space between input and the circle
            }}
          >
            <span style={{ color: "white", fontWeight: "bold" }}>X</span>
          </div>

          <div
            onClick={() => setIsEditing(false)} // Set isEditing to false
            style={{
              width: "24px",
              height: "24px",
              backgroundColor: "grey",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              marginLeft: "8px", // Space between input and the square
              borderRadius: "8px", // Rounded edges
            }}
          >
            <span
              style={{ color: "white", fontWeight: "900", fontSize: "16px" }}
            >
              ↵
            </span>
          </div>
        </>
      ) : (
        <button onClick={handleClick} style={chipStyle}>
          {inputValue || buttonText}
        </button>
      )}
    </div>
  );
};

/*
const chipStyle = {
  display: 'inline-block',
  padding: '3px 8px', // Decreased padding for a more compact height
  backgroundColor: '#d0d0d0', // Darker gray background
  color: '#222', // Darker text color
  borderRadius: '50px', // More rounded corners for a capsule shape
  cursor: 'pointer', // Pointer cursor on hover
  transition: 'background-color 0.3s, color 0.3s', // Smooth background color and text co>
  userSelect: 'none', // Prevent text selection
  fontSize: '14px', // Font size remains the same
  fontWeight: '500', // Slightly heavier text
  border: '1px solid #bbb', // Darker border for better definition
  boxShadow: '0 2px 4px rgba(0, 0, 0, 0.15)', // Slightly more pronounced shadow for depth
  margin: '0 5px', // Add margin to the left and right
};


const hoverStyle = {
  backgroundColor: '#d0d0d0', // Darker gray on hover
  color: '#000', // Change text color to black on hover for better contrast
  border: '1px solid #bbb', // Slightly darker border on hover
};
*/

// Simple chip style for the button
/*
const originalChipStyle = {
  padding: '10px 20px',
  borderRadius: '16px',
  backgroundColor: '#007bff',
  color: 'white',
  border: 'none',
  cursor: 'pointer',
  fontSize: '16px',
  outline: 'none',
};
*/
export default ChipTextTransformer;
