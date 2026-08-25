import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import {
  AppBar,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material';

const clientIdStorageKey = 'websocket-chat-client-id';

function getClientId() {
  const savedClientId = window.localStorage.getItem(clientIdStorageKey);

  if (savedClientId) return savedClientId;

  const newClientId = crypto.randomUUID();
  window.localStorage.setItem(clientIdStorageKey, newClientId);
  return newClientId;
}

const clientId = getClientId();
const socket = io(import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:3001', {
  autoConnect: false,
});

export default function App() {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('Conectando…');
  const [isConnected, setIsConnected] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const onConnect = () => {
      setIsConnected(true);
      setStatus('Online');
    };
    const onDisconnect = () => {
      setIsConnected(false);
      setStatus('Desconectado');
    };
    const onWelcome = (text) => setStatus(text);
    const onHistory = (savedMessages) => setMessages(savedMessages);
    const onMessage = (newMessage) => {
      setMessages((currentMessages) => [...currentMessages, newMessage]);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('welcome', onWelcome);
    socket.on('history', onHistory);
    socket.on('message', onMessage);
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('welcome', onWelcome);
      socket.off('history', onHistory);
      socket.off('message', onMessage);
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    });
  }, [messages]);

  function sendMessage(event) {
    event.preventDefault();

    if (!message.trim()) return;

    socket.emit('send', { text: message, senderId: clientId });
    setMessage('');
  }

  function handleComposerKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      sendMessage(event);
    }
  }

  return (
    <Box className="chat-page">
      <Paper className="chat-shell" elevation={5}>
        <AppBar position="static" elevation={0}>
          <Toolbar sx={{ gap: 1.5 }}>
            <Avatar sx={{ bgcolor: 'rgba(255,255,255,.25)' }}>C</Avatar>
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="subtitle1" fontWeight={700}>Chat WebSocket</Typography>
              <Typography variant="caption" aria-live="polite">{status}</Typography>
            </Box>
            {!isConnected && <CircularProgress color="inherit" size={20} />}
          </Toolbar>
        </AppBar>

        <Stack className="messages" spacing={1.25} aria-live="polite">
          {messages.length === 0 && (
            <Typography className="empty-state" color="text.secondary">
              Envie uma mensagem para iniciar a conversa.
            </Typography>
          )}

          {messages.map((item) => {
            const sentByMe = item.senderId === clientId;

            return (
              <Box
                key={item.id}
                className="message-row"
                sx={{ justifyContent: sentByMe ? 'flex-end' : 'flex-start' }}
              >
                <Paper
                  className="message-card"
                  elevation={1}
                  sx={{
                    bgcolor: sentByMe ? '#dcf8c6' : 'background.paper',
                    borderTopLeftRadius: sentByMe ? 0 : 2,
                    borderTopRightRadius: sentByMe ? 2 : 0,
                    overflowWrap: 'anywhere',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  <Typography variant="body1">{item.text}</Typography>
                  <Typography component="time" variant="caption" color="text.secondary" dateTime={item.sentAt}>
                    {new Date(item.sentAt).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Typography>
                </Paper>
              </Box>
            );
          })}
          <Box ref={messagesEndRef} />
        </Stack>

        <Box component="form" className="composer" onSubmit={sendMessage}>
          <TextField
            fullWidth
            id="message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={handleComposerKeyDown}
            placeholder="Digite uma mensagem"
            autoComplete="off"
            size="small"
            multiline
            minRows={1}
            maxRows={4}
            sx={{
              '& .MuiInputBase-input': {
                overflowWrap: 'anywhere',
                whiteSpace: 'pre-wrap',
              },
            }}
          />
          <Button type="submit" variant="contained" disabled={!message.trim() || !isConnected}>
            Enviar
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
