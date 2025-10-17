const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Servir archivos estáticos
app.use(express.static('public'));

// Ruta principal
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Almacenar usuarios conectados y mensajes en memoria
let connectedUsers = {};
let messageHistory = [];
const MAX_MESSAGES = 100; // Limitar historial

// Manejar conexiones de WebSocket
io.on('connection', (socket) => {
  console.log('Usuario conectado:', socket.id);

  // Enviar historial de mensajes al nuevo usuario
  socket.emit('message-history', messageHistory);
  
  // Enviar lista de usuarios conectados
  socket.emit('users-update', Object.values(connectedUsers));

  // Usuario se une con un nombre
  socket.on('join', (username) => {
    connectedUsers[socket.id] = {
      id: socket.id,
      username: username,
      joinedAt: new Date()
    };
    
    // Notificar a todos que un usuario se unió
    io.emit('user-joined', {
      username: username,
      timestamp: new Date()
    });
    
    // Enviar lista actualizada de usuarios
    io.emit('users-update', Object.values(connectedUsers));
  });

  // Recibir mensaje del cliente
  socket.on('chat-message', (data) => {
    const message = {
      id: Date.now() + Math.random(),
      username: data.username,
      text: data.text,
      timestamp: new Date(),
      socketId: socket.id
    };
    
    // Guardar en historial
    messageHistory.push(message);
    
    // Mantener solo los últimos MAX_MESSAGES mensajes
    if (messageHistory.length > MAX_MESSAGES) {
      messageHistory.shift();
    }
    
    // Enviar mensaje a todos los clientes
    io.emit('chat-message', message);
  });

  // Usuario está escribiendo
  socket.on('typing', (username) => {
    socket.broadcast.emit('user-typing', username);
  });

  // Usuario dejó de escribir
  socket.on('stop-typing', () => {
    socket.broadcast.emit('user-stop-typing');
  });

  // Desconexión
  socket.on('disconnect', () => {
    if (connectedUsers[socket.id]) {
      const username = connectedUsers[socket.id].username;
      delete connectedUsers[socket.id];
      
      // Notificar que el usuario se desconectó
      io.emit('user-left', {
        username: username,
        timestamp: new Date()
      });
      
      // Enviar lista actualizada
      io.emit('users-update', Object.values(connectedUsers));
    }
    console.log('Usuario desconectado:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});