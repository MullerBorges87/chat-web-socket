import express from 'express';
import fs from 'fs';
import http from 'http';
import https from 'https';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT ?? 3001);
const tlsKeyPath = process.env.TLS_KEY_PATH;
const tlsCertificatePath = process.env.TLS_CERT_PATH;
const hasTlsConfiguration = Boolean(tlsKeyPath && tlsCertificatePath);
const historyFilePath = process.env.MESSAGE_STORE_PATH
  ?? path.join(currentDirectory, 'data', 'messages.json');
const historyLimit = Math.max(1, Number(process.env.MESSAGE_HISTORY_LIMIT ?? 200));

if (Boolean(tlsKeyPath) !== Boolean(tlsCertificatePath)) {
  throw new Error('Defina TLS_KEY_PATH e TLS_CERT_PATH juntos para habilitar HTTPS/WSS.');
}

if (process.env.REQUIRE_TLS === 'true' && !hasTlsConfiguration) {
  throw new Error('TLS é obrigatório: defina TLS_KEY_PATH e TLS_CERT_PATH.');
}

const server = hasTlsConfiguration
  ? https.createServer(
      {
        key: fs.readFileSync(tlsKeyPath),
        cert: fs.readFileSync(tlsCertificatePath),
        minVersion: 'TLSv1.2',
      },
      app,
    )
  : http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL ?? 'http://localhost:5173',
  },
});

const clientBuildPath = path.join(currentDirectory, 'client', 'dist');

type ChatMessage = {
  id: string;
  text: string;
  senderId: string;
  sentAt: string;
};

function loadMessageHistory(): ChatMessage[] {
  if (!fs.existsSync(historyFilePath)) return [];

  try {
    const savedMessages: unknown = JSON.parse(fs.readFileSync(historyFilePath, 'utf8'));

    if (!Array.isArray(savedMessages)) return [];

    return savedMessages
      .filter((message): message is ChatMessage => (
        typeof message?.id === 'string'
        && typeof message.text === 'string'
        && typeof message.senderId === 'string'
        && typeof message.sentAt === 'string'
      ))
      .slice(-historyLimit);
  } catch (error) {
    console.error('Não foi possível carregar o histórico de mensagens.', error);
    return [];
  }
}

let messageHistory = loadMessageHistory();

function saveMessageHistory() {
  try {
    fs.mkdirSync(path.dirname(historyFilePath), { recursive: true });
    const temporaryFilePath = `${historyFilePath}.tmp`;
    fs.writeFileSync(temporaryFilePath, JSON.stringify(messageHistory, null, 2), 'utf8');
    fs.renameSync(temporaryFilePath, historyFilePath);
  } catch (error) {
    console.error('Não foi possível salvar o histórico de mensagens.', error);
  }
}

// Em produção, o Express também entrega a aplicação React compilada.
app.use(express.static(clientBuildPath));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

io.on('connection', (socket) => {
  socket.emit('welcome', 'Conexão estabelecida com sucesso.');
  socket.emit('history', messageHistory);
  console.info(`Cliente conectado: ${socket.id}`);

  socket.on('send', (payload: unknown) => {
    const text = typeof payload === 'string' ? payload : payload?.text;
    const senderId = typeof payload === 'object' && payload !== null && typeof payload.senderId === 'string'
      ? payload.senderId
      : socket.id;

    if (typeof text !== 'string' || !text.trim()) return;

    const newMessage: ChatMessage = {
      id: crypto.randomUUID(),
      text: text.trim(),
      senderId,
      sentAt: new Date().toISOString(),
    };

    messageHistory = [...messageHistory, newMessage].slice(-historyLimit);
    saveMessageHistory();
    io.emit('message', newMessage);
  });

  socket.on('disconnect', () => {
    console.info(`Cliente desconectado: ${socket.id}`);
  });
});

server.listen(port, () => {
  const protocol = hasTlsConfiguration ? 'https' : 'http';
  console.info(`Server is running on ${protocol}://localhost:${port}`);
});
