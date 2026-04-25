# SecureAuth — Sistema de Autenticação

Sistema completo de autenticação com **Next.js** + **Node.js** + **SQLite**, containerizado com Docker.

## 🚀 Como usar

### Pré-requisitos
- [Docker](https://docs.docker.com/get-docker/) + [Docker Compose](https://docs.docker.com/compose/install/)

### Subir a aplicação

```bash
# Clone / extraia o projeto e entre na pasta
cd auth-app

# Suba tudo com um comando
docker compose up --build
```

Acesse:
- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:4000/api/health

### Parar
```bash
docker compose down
```

### Parar e apagar dados (banco de dados)
```bash
docker compose down -v
```

---

## 🔐 Segurança implementada

| Camada | Medida |
|--------|--------|
| **Senha** | Bcrypt com 12 rounds de salt |
| **JWT** | Access token (15 min) + Refresh token rotativo (7 dias) |
| **Cookies** | `HttpOnly`, `SameSite=Strict`, `Secure` em produção |
| **Rate limiting** | 10 tentativas de login por 15 min por IP |
| **Headers HTTP** | Helmet.js (CSP, X-Frame-Options, HSTS, etc.) |
| **Validação** | express-validator no backend + validação no frontend |
| **CORS** | Restrito à origem do frontend |
| **Payload** | Limite de 10kb para prevenir ataques de payload |
| **Auditoria** | Log de tentativas de login (e-mail + IP + resultado) |
| **Token revogação** | Refresh tokens armazenados com hash SHA-256, revogáveis |
| **SQLite** | WAL mode + foreign keys habilitados |

---

## 🔑 Variáveis de ambiente importantes

Antes de usar em **produção**, troque no `docker-compose.yml`:

```yaml
JWT_ACCESS_SECRET:  "sua-string-secreta-muito-longa-aqui"
JWT_REFRESH_SECRET: "outra-string-secreta-diferente-aqui"
```

Gere strings seguras com:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## 📁 Estrutura

```
auth-app/
├── backend/
│   ├── src/
│   │   ├── server.js          # Entrada do Express
│   │   ├── database.js        # SQLite (better-sqlite3)
│   │   ├── middleware/
│   │   │   └── auth.js        # JWT middleware (authenticate/authorize)
│   │   ├── routes/
│   │   │   ├── auth.js        # /api/auth/*
│   │   │   └── user.js        # /api/user/*
│   │   └── utils/
│   │       └── jwt.js         # Geração/verificação de tokens
│   └── Dockerfile
├── frontend/
│   ├── src/app/
│   │   ├── login/page.js      # Tela de login
│   │   ├── register/page.js   # Tela de cadastro
│   │   ├── dashboard/page.js  # Área protegida
│   │   └── globals.css        # Design system
│   ├── src/lib/api.js         # Cliente HTTP
│   └── Dockerfile
└── docker-compose.yml
```

---

## 🌐 Endpoints da API

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/api/auth/register` | Cadastrar usuário |
| `POST` | `/api/auth/login` | Fazer login |
| `POST` | `/api/auth/refresh` | Renovar access token |
| `POST` | `/api/auth/logout` | Fazer logout |
| `POST` | `/api/auth/logout-all` | Logout de todos os dispositivos |
| `GET`  | `/api/user/me` | Perfil do usuário (🔒 autenticado) |
| `GET`  | `/api/user/all` | Listar usuários (🔒 admin) |
| `GET`  | `/api/health` | Health check |
