const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const multer = require("multer");

const app = express();

// ✅ CORS fix
app.use(cors({
  origin: "*",
}));

// ✅ static folder
app.use("/uploads", express.static("uploads"));

const server = http.createServer(app);

// ✅ socket config (production safe)
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  },
});

let users = {};

io.on("connection", (socket) => {
  console.log("Connected:", socket.id);

  socket.on("join", ({ roomId, username }) => {
    socket.join(roomId);

    if (!users[roomId]) users[roomId] = [];

    const exists = users[roomId].find(u => u.id === socket.id);
    if (!exists) {
      users[roomId].push({ id: socket.id, username });
    }

    io.to(roomId).emit("users", users[roomId]);
  });

  socket.on("text-change", ({ roomId, content }) => {
    socket.to(roomId).emit("text-change", content);
  });

  socket.on("send-location", (data) => {
    const user = users[data.roomId]?.find(u => u.id === socket.id);

    socket.to(data.roomId).emit("receive-location", {
      id: socket.id,
      username: user?.username,
      latitude: data.latitude,
      longitude: data.longitude,
    });
  });

  socket.on("file-upload", ({ roomId, fileUrl }) => {
    socket.to(roomId).emit("receive-file", fileUrl);
  });

  // 🔥 DELETE FILE
  socket.on("delete-file", ({ roomId, fileUrl }) => {
    socket.to(roomId).emit("delete-file", fileUrl);
  });

  socket.on("disconnect", () => {
    for (let roomId in users) {
      users[roomId] = users[roomId].filter(u => u.id !== socket.id);
      io.to(roomId).emit("users", users[roomId]);
    }
  });
});

// ✅ multer setup
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

// ✅ dynamic URL (IMPORTANT FIX)
app.post("/upload", upload.single("file"), (req, res) => {
  const fileUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
  res.json({ url: fileUrl });
});

// ✅ Render PORT fix
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});