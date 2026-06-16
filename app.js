// Load express module using `require` directive

// import multer from "multer";
// import { S3Client, PutObjectCommand,GetObjectCommand } from "@aws-sdk/client-s3";
// import fs from "fs";
import express from "express";
import { WebSocketServer } from "ws";
// import { pipeline } from "stream";
// import { promisify } from "util";

let app = express();

// Middleware to parse JSON bodies
app.use(express.json());

// Mock users database
let users = [
  { id: 1, name: "Alice Johnson", email: "alice@example.com", created_at: "2024-01-15T10:30:00Z" },
  { id: 2, name: "Bob Smith", email: "bob@example.com", created_at: "2024-01-16T14:20:00Z" },
  { id: 3, name: "Carol White", email: "carol@example.com", created_at: "2024-01-17T09:45:00Z" },
  { id: 4, name: "David Brown", email: "david@example.com", created_at: "2024-01-18T16:15:00Z" },
];

let nextUserId = 5;

// Define request response in root URL (/)
app.get("/", function (req, res) {
  res.send("Dockerize the node app");
});

// Define request response in root URL (/)
app.get("/user-vault/health", function (req, res) {
  res.json({
    project1: true,
    app1: true,
    success: true,
  });
});

// Launch listening server on port 8081
const server = app.listen(8081, function () {
  console.log("app listening on port 8080");
});

// --- WEBSOCKET ENDPOINT ---
const wss = new WebSocketServer({ server, path: "/ws" });

wss.on("connection", (ws) => {
  console.log("Client connected to WebSocket");

  ws.send("Welcome to WebSocket!");

  // Send message every 5 seconds
  const intervalId = setInterval(() => {
    if (ws.readyState === ws.OPEN) {
      ws.send("Ping from server every 5 seconds");
    }
  }, 5000);

  ws.on("message", (message) => {
    console.log("Received:", message.toString());
    ws.send(`You said: ${message}`);
  });

  ws.on("close", () => {
    console.log("Client disconnected");

    // Stop the interval when client disconnects
    clearInterval(intervalId);
  });

  ws.on("error", (err) => {
    console.error("Socket error:", err);
    clearInterval(intervalId);
  });
});

// // Promisify pipeline for easier async/await
// app.use("/upload", express.raw({ type: "*/*", limit: "50mb" }));
// const s3 = new S3Client({
//   region: process.env.REGION,
//   credentials: {
//     accessKeyId: process.env.ACCESS_KEY_ID,
//     secretAccessKey: process.env.SECRET_ACCESS_KEY_ID,
//   },
// });
// app.post("/upload", async (req, res) => {
//   try {
//     const fileBuffer = req.body;
//     if (!fileBuffer || fileBuffer.length === 0) {
//       return res.status(400).send("No file received");
//     }

//     const bucketName = process.env.BUCKET_NAME ?? 'kendall-bucket-red-qa'
//     const key = "apple.png";

//     // Upload to S3
//     const command = new PutObjectCommand({
//       Bucket: bucketName,
//       Key: key,
//       Body: fileBuffer,
//       ContentType: req.headers["content-type"] || "application/octet-stream",
//     });

//     await s3.send(command);

//     res.status(200).send({ message: "File uploaded successfully", key });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send("Error uploading file");
//   }
// });

// const streamPipeline = promisify(pipeline);

// app.get("/object", async (req, res) => {
//   const bucketName = "revolte-ramco-code-red";
//   const key = req.query.key; // pass ?key=apple.png

//   if (!key) {
//     return res.status(400).send("Missing key parameter");
//   }

//   try {
//     const command = new GetObjectCommand({
//       Bucket: bucketName,
//       Key: key,
//     });

//     const response = await s3.send(command);

//     // Set headers so the browser downloads the file
//     res.setHeader(
//       "Content-Type",
//       response.ContentType || "application/octet-stream"
//     );
//     res.setHeader("Content-Disposition", `attachment; filename="${key}"`);

//     // Pipe the S3 stream to the client response
//     await streamPipeline(response.Body, res);
//   } catch (err) {
//     console.error(err);
//     res.status(500).send("Error downloading object");
//   }
// });

// CRUD endpoints for users
app.get("/users", (req, res) => {
  res.json({ users, message: "List all users", count: users.length });
});

app.get("/users/:id", (req, res) => {
  const user = users.find(u => u.id === parseInt(req.params.id));
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  res.json(user);
});

app.post("/users", (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: "Name and email are required" });
  }
  const newUser = {
    id: nextUserId++,
    name,
    email,
    created_at: new Date().toISOString()
  };
  users.push(newUser);
  res.status(201).json({ success: true, user: newUser });
});

app.put("/users/:id", (req, res) => {
  const user = users.find(u => u.id === parseInt(req.params.id));
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  const { name, email } = req.body;
  if (name) user.name = name;
  if (email) user.email = email;
  res.json({ success: true, user });
});

app.delete("/users/:id", (req, res) => {
  const index = users.findIndex(u => u.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: "User not found" });
  }
  const deletedUser = users.splice(index, 1);
  res.json({ success: true, message: "User deleted", user: deletedUser[0] });
});

app.post("/auth/login", (req, res) => {
  res.json({ token: "fake-jwt-token" });
});

app.post("/auth/logout", (req, res) => {
  res.json({ success: true });
});


app.get("/files/read", async (req, res) => {
  const { path, offset, limit } = req.query;

  res.json({
    file: path,
    offset,
    limit,
    message: "Would call readzip here"
  });
});


app.get("/system/status", (req, res) => {
  res.json({
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    status: "healthy"
  });
});

app.get("/system/version", (req, res) => {
  res.json({
    version: "1.0.0",
    env: process.env.NODE_ENV || "dev"
  });
});
