// Conexión con Socket.IO
const socket = io();

// Elementos del DOM
const welcomeModal = document.getElementById('welcomeModal');
const usernameInput = document.getElementById('usernameInput');
const joinBtn = document.getElementById('joinBtn');
const chatContainer = document.getElementById('chatContainer');
const messagesDiv = document.getElementById('messages');
const messageForm = document.getElementById('messageForm');
const messageInput = document.getElementById('messageInput');
const typingIndicator = document.getElementById('typingIndicator');
const usersPanel = document.getElementById('usersPanel');
const usersList = document.getElementById('usersList');
const toggleUsersBtn = document.getElementById('toggleUsers');
const onlineCount = document.getElementById('onlineCount');

let currentUsername = '';
let typingTimeout;

// Unirse al chat
joinBtn.addEventListener('click', joinChat);
usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') joinChat();
});

function joinChat() {
    const username = usernameInput.value.trim();
    if (username) {
        currentUsername = username;
        socket.emit('join', username);
        welcomeModal.classList.add('hidden');
        chatContainer.classList.remove('hidden');
        messageInput.focus();
    }
}

// Enviar mensaje
messageForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = messageInput.value.trim();
    
    if (text) {
        socket.emit('chat-message', {
            username: currentUsername,
            text: text
        });
        messageInput.value = '';
        socket.emit('stop-typing');
    }
});

// Detectar escritura
let isTyping = false;
messageInput.addEventListener('input', () => {
    if (!isTyping) {
        isTyping = true;
        socket.emit('typing', currentUsername);
    }
    
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
        isTyping = false;
        socket.emit('stop-typing');
    }, 1000);
});

// Recibir historial de mensajes
socket.on('message-history', (messages) => {
    messages.forEach(msg => {
        displayMessage(msg);
    });
    scrollToBottom();
});

// Recibir nuevo mensaje
socket.on('chat-message', (message) => {
    displayMessage(message);
    scrollToBottom();
});

// Mostrar mensaje en el chat
function displayMessage(message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${message.username === currentUsername ? 'own' : 'other'}`;
    
    const time = new Date(message.timestamp).toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit'
    });
    
    messageDiv.innerHTML = `
        <div class="message-header">${message.username}</div>
        <div class="message-bubble">${escapeHtml(message.text)}</div>
        <div class="message-time">${time}</div>
    `;
    
    messagesDiv.appendChild(messageDiv);
}

// Usuario se unió
socket.on('user-joined', (data) => {
    if (data.username !== currentUsername) {
        displaySystemMessage(`${data.username} se unió al chat`);
    }
});

// Usuario se fue
socket.on('user-left', (data) => {
    displaySystemMessage(`${data.username} abandonó el chat`);
});

// Mostrar mensaje del sistema
function displaySystemMessage(text) {
    const systemDiv = document.createElement('div');
    systemDiv.className = 'system-message';
    systemDiv.textContent = text;
    messagesDiv.appendChild(systemDiv);
    scrollToBottom();
}

// Usuario está escribiendo
socket.on('user-typing', (username) => {
    typingIndicator.querySelector('span').textContent = `${username} está escribiendo`;
    typingIndicator.classList.remove('hidden');
});

// Usuario dejó de escribir
socket.on('user-stop-typing', () => {
    typingIndicator.classList.add('hidden');
});

// Actualizar lista de usuarios
socket.on('users-update', (users) => {
    usersList.innerHTML = '';
    onlineCount.textContent = `${users.length} en línea`;
    
    users.forEach(user => {
        const userItem = document.createElement('div');
        userItem.className = 'user-item';
        
        const initial = user.username.charAt(0).toUpperCase();
        
        userItem.innerHTML = `
            <div class="user-avatar">${initial}</div>
            <div class="user-name">${escapeHtml(user.username)}</div>
        `;
        
        usersList.appendChild(userItem);
    });
});

// Toggle panel de usuarios
toggleUsersBtn.addEventListener('click', () => {
    usersPanel.classList.toggle('hidden');
});

// Utilidades
function scrollToBottom() {
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Auto-focus en input al cargar
window.addEventListener('load', () => {
    usernameInput.focus();
});