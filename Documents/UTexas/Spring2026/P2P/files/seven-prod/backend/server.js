const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const fetch = require("node-fetch");

const app = express();
const server = http.createServer(app);

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
const DAILY_API_KEY = process.env.DAILY_API_KEY;
const DAILY_DOMAIN = process.env.DAILY_DOMAIN;
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: FRONTEND_URL,
  methods: ["GET", "POST"],
  credentials: true,
}));
app.use(express.json());

const io = new Server(server, {
  cors: {
    origin: FRONTEND_URL,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// ── In-memory state ─────────────────────────────────────────────────────────
const queue = [];           // [{ socketId, user }]
const rooms = new Map();    // roomId → { socketIds[], roomUrl, dailyRoomName }
const socketToRoom = new Map(); // socketId → roomId
const inviteRooms = new Map();  // inviteCode → { roomUrl, dailyRoomName, hostSocketId, createdAt }

// ── Daily.co helpers ─────────────────────────────────────────────────────────
async function createDailyRoom(roomName) {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60; // 1 hour
  const res = await fetch("https://api.daily.co/v1/rooms", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${DAILY_API_KEY}`,
    },
    body: JSON.stringify({
      name: roomName,
      properties: {
        exp,
        max_participants: 2,
        enable_chat: false,
        enable_screenshare: false,
        start_video_off: false,
        start_audio_off: false,
      },
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Daily room creation failed: ${err}`);
  }
  return res.json();
}

async function createDailyToken(roomName, userName) {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60;
  const res = await fetch("https://api.daily.co/v1/meeting-tokens", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${DAILY_API_KEY}`,
    },
    body: JSON.stringify({
      properties: {
        room_name: roomName,
        exp,
        user_name: userName || "Soul",
        enable_screenshare: false,
        start_video_off: false,
        start_audio_off: false,
      },
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Token creation failed: ${err}`);
  }
  const data = await res.json();
  return data.token;
}

async function deleteDailyRoom(roomName) {
  try {
    await fetch(`https://api.daily.co/v1/rooms/${roomName}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${DAILY_API_KEY}` },
    });
  } catch (e) {
    console.warn("Room delete failed:", e.message);
  }
}

// ── REST endpoints ───────────────────────────────────────────────────────────
app.get("/health", (req, res) => res.json({ status: "ok", queue: queue.length }));

// Create an invite room (host calls this)
app.post("/invite", async (req, res) => {
  try {
    const inviteCode = Math.random().toString(36).slice(2, 8).toUpperCase();
    const roomName = `seven-invite-${inviteCode}-${Date.now()}`;
    const room = await createDailyRoom(roomName);
    inviteRooms.set(inviteCode, {
      roomUrl: room.url,
      dailyRoomName: roomName,
      hostSocketId: null,
      createdAt: Date.now(),
    });
    res.json({ inviteCode, roomUrl: room.url });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// ── Socket.io ────────────────────────────────────────────────────────────────
io.on("connection", (socket) => {
  console.log("Connected:", socket.id);

  // ── Queue matching ─────────────────────────────────────────────────────────
  socket.on("join_queue", async (user) => {
    // Remove any stale entry for this socket
    const idx = queue.findIndex((q) => q.socketId === socket.id);
    if (idx !== -1) queue.splice(idx, 1);

    if (queue.length > 0) {
      // Match with the first person in queue
      const match = queue.shift();
      const roomName = `seven-queue-${Date.now()}`;

      try {
        const room = await createDailyRoom(roomName);
        const roomId = roomName;

        // Mint individual tokens so both participants are fully authorized
        const [token1, token2] = await Promise.all([
          createDailyToken(roomName, match.user?.name || "Soul 1"),
          createDailyToken(roomName, user?.name || "Soul 2"),
        ]);

        rooms.set(roomId, {
          socketIds: [match.socketId, socket.id],
          roomUrl: room.url,
          dailyRoomName: roomName,
        });
        socketToRoom.set(match.socketId, roomId);
        socketToRoom.set(socket.id, roomId);

        io.to(match.socketId).emit("match_found", {
          roomId,
          roomUrl: room.url,
          token: token1,
          partner: user,
        });
        socket.emit("match_found", {
          roomId,
          roomUrl: room.url,
          token: token2,
          partner: match.user,
        });
      } catch (e) {
        console.error("Room creation failed:", e.message);
        queue.unshift(match);
        socket.emit("queue_error", { message: "Could not create room. Try again." });
      }
    } else {
      queue.push({ socketId: socket.id, user });
      socket.emit("queued");
    }
  });

  socket.on("leave_queue", () => {
    const idx = queue.findIndex((q) => q.socketId === socket.id);
    if (idx !== -1) queue.splice(idx, 1);
  });

  // ── Invite room ────────────────────────────────────────────────────────────
  socket.on("host_invite", ({ inviteCode, user }) => {
    const inv = inviteRooms.get(inviteCode);
    if (inv) { inv.hostSocketId = socket.id; inv.hostUser = user; }
  });

  socket.on("claim_invite", async ({ inviteCode, user }) => {
    const inv = inviteRooms.get(inviteCode);
    if (!inv) {
      socket.emit("invite_error", { message: "Invite not found or expired." });
      return;
    }

    const roomId = `invite-${inviteCode}`;
    rooms.set(roomId, {
      socketIds: [inv.hostSocketId, socket.id],
      roomUrl: inv.roomUrl,
      dailyRoomName: inv.dailyRoomName,
    });
    socketToRoom.set(socket.id, roomId);
    if (inv.hostSocketId) socketToRoom.set(inv.hostSocketId, roomId);

    // Mint individual tokens for both
    const [hostToken, guestToken] = await Promise.all([
      createDailyToken(inv.dailyRoomName, inv.hostUser?.name || "Soul 1"),
      createDailyToken(inv.dailyRoomName, user?.name || "Soul 2"),
    ]);

    socket.emit("match_found", { roomId, roomUrl: inv.roomUrl, token: guestToken, partner: null });
    if (inv.hostSocketId) {
      io.to(inv.hostSocketId).emit("match_found", {
        roomId,
        roomUrl: inv.roomUrl,
        token: hostToken,
        partner: user,
      });
    }
    inviteRooms.delete(inviteCode);
  });

  // ── Match accept/decline ───────────────────────────────────────────────────
  socket.on("accept_match", ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room) return;
    const other = room.socketIds.find((id) => id !== socket.id);
    if (other) io.to(other).emit("partner_accepted");
  });

  socket.on("decline_match", ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room) return;
    const other = room.socketIds.find((id) => id !== socket.id);
    if (other) io.to(other).emit("partner_declined");
    cleanupRoom(roomId);
  });

  // ── DM relay ───────────────────────────────────────────────────────────────
  socket.on("dm_message", ({ roomId, message }) => {
    const room = rooms.get(roomId);
    if (!room) return;
    const other = room.socketIds.find((id) => id !== socket.id);
    if (other) io.to(other).emit("dm_message", { message, from: socket.id });
  });

  // ── Call ended ─────────────────────────────────────────────────────────────
  socket.on("call_ended", ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room) return;
    const other = room.socketIds.find((id) => id !== socket.id);
    if (other) io.to(other).emit("call_ended");
  });

  // ── Disconnect ─────────────────────────────────────────────────────────────
  socket.on("disconnect", () => {
    console.log("Disconnected:", socket.id);
    // Remove from queue
    const idx = queue.findIndex((q) => q.socketId === socket.id);
    if (idx !== -1) queue.splice(idx, 1);

    // Notify partner
    const roomId = socketToRoom.get(socket.id);
    if (roomId) {
      const room = rooms.get(roomId);
      if (room) {
        const other = room.socketIds.find((id) => id !== socket.id);
        if (other) io.to(other).emit("partner_disconnected");
      }
      cleanupRoom(roomId);
    }
  });
});

// ── Cleanup ──────────────────────────────────────────────────────────────────
function cleanupRoom(roomId) {
  const room = rooms.get(roomId);
  if (!room) return;
  room.socketIds.forEach((id) => socketToRoom.delete(id));
  deleteDailyRoom(room.dailyRoomName);
  rooms.delete(roomId);
}

// Clean stale invite rooms every 10 min
setInterval(() => {
  const now = Date.now();
  for (const [code, inv] of inviteRooms.entries()) {
    if (now - inv.createdAt > 10 * 60 * 1000) {
      deleteDailyRoom(inv.dailyRoomName);
      inviteRooms.delete(code);
    }
  }
}, 10 * 60 * 1000);

server.listen(PORT, () => console.log(`Seven backend running on port ${PORT}`));
