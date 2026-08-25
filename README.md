# Chat WebSocket

Aplicação de chat em tempo real construída com **React**, **Material UI**, **Express** e **Socket.IO**. As mensagens são atualizadas instantaneamente para todos os clientes conectados e o histórico recente permanece salvo no servidor.

![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socketdotio&logoColor=white)

## Recursos

- Chat em tempo real com Socket.IO.
- Interface responsiva feita com Material UI, inspirada em aplicativos de conversa.
- Mensagens próprias à direita e recebidas à esquerda.
- Campo multilinha: `Enter` envia; `Shift + Enter` insere uma nova linha.
- Quebra de palavras longas para preservar o layout.
- Rolagem automática ao enviar ou receber mensagens.
- Histórico persistente das últimas mensagens.
- Suporte a HTTPS e WebSocket seguro (`WSS`) em produção.

## Estrutura

```text
.
├── client/                  # Aplicação React/Vite
│   └── src/App.jsx           # Interface e cliente Socket.IO
├── data/messages.json        # Histórico criado em execução (não versionado)
├── server.ts                 # Express, Socket.IO, TLS e persistência
├── .env.example              # Variáveis do servidor
└── client/.env.example       # Variáveis do frontend
```

## Requisitos

- Node.js 22 ou superior
- npm 10 ou superior

## Instalação

Instale as dependências do servidor e do cliente:

```bash
npm install
npm --prefix client install
```

## Desenvolvimento local

Execute o servidor em um terminal:

```bash
npm run dev:server
```

Em outro terminal, execute o React:

```bash
npm run dev:client
```

Abra `http://localhost:5173`. O Vite serve o frontend e ele se conecta ao Socket.IO em `http://localhost:3001`.

Abra a página em outra janela ou navegador para testar o envio e recebimento em tempo real.

## Build e execução integrada

Para criar a versão de produção do frontend:

```bash
npm run build
```

Em seguida, inicie o servidor:

```bash
npm start
```

O Express passará a servir os arquivos compilados de `client/dist` em `http://localhost:3001`.

## Variáveis de ambiente

Copie os exemplos e ajuste conforme o ambiente:

```bash
cp .env.example .env
cp client/.env.example client/.env
```

| Variável | Onde | Padrão | Descrição |
| --- | --- | --- | --- |
| `PORT` | servidor | `3001` | Porta HTTP/HTTPS do Express e Socket.IO. |
| `CLIENT_URL` | servidor | `http://localhost:5173` | Origem permitida pelo CORS do Socket.IO. |
| `MESSAGE_HISTORY_LIMIT` | servidor | `200` | Número máximo de mensagens persistidas. |
| `MESSAGE_STORE_PATH` | servidor | `data/messages.json` | Caminho do arquivo de histórico. |
| `TLS_KEY_PATH` | servidor | — | Caminho para a chave privada TLS. |
| `TLS_CERT_PATH` | servidor | — | Caminho para o certificado TLS. |
| `REQUIRE_TLS` | servidor | `false` | Com `true`, bloqueia inicialização sem TLS. |
| `VITE_SOCKET_URL` | cliente | `http://localhost:3001` | URL pública do servidor Socket.IO. |

> Arquivos `.env` não são carregados automaticamente pelo servidor. Configure essas variáveis no ambiente, no seu gerenciador de processos ou com uma ferramenta como `dotenv`.

## Produção com HTTPS/WSS

Em produção, use um certificado válido e exija TLS. Assim, as requisições HTTP ficam em HTTPS e o Socket.IO negocia `WSS` automaticamente.

```bash
REQUIRE_TLS=true \
TLS_KEY_PATH=/etc/letsencrypt/live/seu-dominio/privkey.pem \
TLS_CERT_PATH=/etc/letsencrypt/live/seu-dominio/fullchain.pem \
CLIENT_URL=https://seu-dominio.com \
PORT=3001 \
npm start
```

Antes do build do cliente, defina sua origem pública:

```bash
VITE_SOCKET_URL=https://seu-dominio.com npm run build
```

## Eventos Socket.IO

| Evento | Direção | Dados | Descrição |
| --- | --- | --- | --- |
| `welcome` | servidor → cliente | `string` | Confirma a conexão. |
| `history` | servidor → cliente | `ChatMessage[]` | Histórico enviado no momento da conexão. |
| `send` | cliente → servidor | `{ text, senderId }` | Solicita o envio de uma mensagem. |
| `message` | servidor → clientes | `ChatMessage` | Nova mensagem retransmitida a todos os clientes. |

Formato de uma mensagem:

```ts
type ChatMessage = {
  id: string;
  text: string;
  senderId: string;
  sentAt: string;
};
```

## Histórico

O servidor grava o histórico em JSON de forma atômica, mantendo somente a quantidade definida em `MESSAGE_HISTORY_LIMIT`. Por padrão, o arquivo é `data/messages.json`, que está no `.gitignore` para não enviar conversas ao repositório.

Para uma aplicação com maior volume, múltiplas instâncias ou histórico por usuário, substitua o arquivo JSON por um banco de dados e associe as mensagens a usuários autenticados.

## Segurança

HTTPS/WSS cifra o tráfego entre navegador e servidor, mas não é criptografia ponta a ponta: o servidor ainda lê e armazena as mensagens para distribuí-las e manter o histórico.

O `senderId` atual é um identificador local usado somente para apresentar o alinhamento da conversa. Ele **não é autenticação**. Antes de usar este projeto em produção, implemente autenticação, autorização e validação/limite de mensagens no servidor.

## Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor com recarga automática. |
| `npm run dev:server` | Alias explícito para o servidor em desenvolvimento. |
| `npm run dev:client` | Inicia o Vite do cliente. |
| `npm run build` | Gera `client/dist`. |
| `npm start` | Inicia o servidor sem watch. |
