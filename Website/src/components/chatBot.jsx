import React, { useState, useRef, useEffect } from "react";
import "./chatBot.css";

function chatBot({onTimeStampchat}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { sender: "bot", text: "Type in a plane/weather request with a time" }
  ]);
  const [input, setInput] = useState("");
  const chatEndRef = useRef(null);

  // Scroll to bottom when messages update
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Fetch wrapper to call Lambda
  const sendToLambda = async (text) => {
    const res = await fetch(
      "https://1on80jit5g.execute-api.us-east-2.amazonaws.com/default/HandleChatBot2",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text }) // must match Lambda
      }
    );

    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }

    return res.json();
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg = { sender: "user", text: input };
    const botMsg = { sender: "bot", text: "Thinking...Please wait" };

    setMessages(prev => [...prev, userMsg, botMsg]);
    setInput("");

    try {
      const response = await sendToLambda(input);

      // Replace "Thinking..." with actual response
      const botResponse = {
        sender: "bot",
        text: "Loading weather tiles"
      };

      setMessages(prev => [
        ...prev.slice(0, prev.length - 1),
        botResponse
      ]);

      if(response.data && onTimeStampchat){
        onTimeStampchat(response.data.timestamp, response.data.weather, response.data.plane)
      }


    } catch (err) {
      console.error("Error fetching from Lambda:", err);
      const errorMsg = { sender: "bot", text: "Error: Could not reach server" };
      setMessages(prev => [
        ...prev.slice(0, prev.length - 1),
        errorMsg
      ]);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") handleSend();
  };

  return (
    <div className={`chat-widget ${open ? "open" : ""}`}>
      <div className="chat-header" onClick={() => setOpen(!open)}>
        <span>AI Assistant</span>
        <span className="toggle-btn">{open ? "−" : "+"}</span>
      </div>

      {open && (
        <>
          <div className="chat-window">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`chat-message ${msg.sender === "bot" ? "bot" : "user"}`}
              >
                {msg.text}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <div className="chat-input">
            <input
              type="text"
              placeholder="Type your message..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
            />
            <button onClick={handleSend}>Send</button>
          </div>
        </>
      )}
    </div>
  );
}

export default chatBot;