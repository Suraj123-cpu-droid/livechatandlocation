import { useEffect, useRef, useState } from "react";
import io from "socket.io-client";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";

import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function Dashboard({ username, roomId }) {
  const socketRef = useRef(null);

  const [users, setUsers] = useState([]);
  const [content, setContent] = useState("");
  const [locations, setLocations] = useState([]);
  const [files, setFiles] = useState([]);

  useEffect(() => {
    socketRef.current = io("https://sync-backend-0yij.onrender.com");

    socketRef.current.emit("join", { roomId, username });

    socketRef.current.on("users", setUsers);
    socketRef.current.on("text-change", setContent);

    socketRef.current.on("receive-location", (data) => {
      setLocations(prev => {
        const f = prev.filter(u => u.id !== data.id);
        return [...f, data];
      });
    });

    socketRef.current.on("receive-file", (url) => {
      setFiles(prev => [...prev, url]);
    });

    socketRef.current.on("delete-file", (url) => {
      setFiles(prev => prev.filter(f => f !== url));
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, []);

  const handleChange = (value) => {
    setContent(value);
    socketRef.current.emit("text-change", { roomId, content: value });
  };

  const sendLocation = () => {
    navigator.geolocation.getCurrentPosition((pos) => {
      socketRef.current.emit("send-location", {
        roomId,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
    });
  };

  const uploadFile = async (e) => {
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("https://sync-backend-0yij.onrender.com/upload", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();

    socketRef.current.emit("file-upload", {
      roomId,
      fileUrl: data.url,
    });

    setFiles(prev => [...prev, data.url]);
  };

  const deleteFile = (fileUrl) => {
    setFiles(prev => prev.filter(f => f !== fileUrl));

    socketRef.current.emit("delete-file", {
      roomId,
      fileUrl,
    });
  };

  return (
    <div className="dashboard">

      {/* SIDEBAR */}
      <div className="sidebar">
        <h3>Users ({users.length})</h3>
        {users.map(u => <p key={u.id}>{u.username}</p>)}

        <button onClick={sendLocation}>📍 Share Location</button>
        <input type="file" onChange={uploadFile} />
      </div>

      {/* MAIN */}
      <div className="main">

        <div className="stats">
          <div className="card">Users: {users.length}</div>
          <div className="card">Files: {files.length}</div>
        </div>

        {/* EDITOR */}
        <div className="editor">
          <ReactQuill value={content} onChange={handleChange} />
        </div>

        {/* MAP */}
        <MapContainer center={[20,77]} zoom={5} style={{height:"300px"}}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {locations.map(loc => (
            <Marker key={loc.id} position={[loc.latitude, loc.longitude]}>
              <Popup>{loc.username}</Popup>
            </Marker>
          ))}
        </MapContainer>

        {/* FILES */}
        <div>
          <h3>Files</h3>
          {files.map((f,i)=>(
            <div key={i}>
              {f.endsWith(".pdf") ? (
                <a href={f} target="_blank">📄 Open PDF</a>
              ) : (
                <img src={f} width="100" />
              )}

              <br />
              <button onClick={() => deleteFile(f)}>Delete</button>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

export default Dashboard;