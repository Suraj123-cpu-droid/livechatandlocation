import { useState } from "react";
import Dashboard from "./Dashboard";

function App() {
  const [username, setUsername] = useState("");
  const [roomId, setRoomId] = useState("");
  const [joined, setJoined] = useState(false);

  const joinRoom = () => {
    if (!username || !roomId) return alert("Enter details");
    setJoined(true);
  };

  if (!joined) {
    return (
      <div className="join-container">
        <div className="join-box">
          <h2>Join Workspace</h2>

          <input
            placeholder="Enter Name"
            onChange={(e) => setUsername(e.target.value)}
          />

          <input
            placeholder="Room ID"
            onChange={(e) => setRoomId(e.target.value)}
          />

          <button onClick={joinRoom}>Start</button>
        </div>
      </div>
    );
  }

  return <Dashboard username={username} roomId={roomId} />;
}

export default App;