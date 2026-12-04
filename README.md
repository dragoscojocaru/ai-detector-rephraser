# AI detector & rephraser

Aplicație Next.js: detecție locală a textului generat de AI, reformulare prin OpenAI și istoric pe cont. Trei containere, ca în diagramă: NGINX, aplicația și PostgreSQL.

Scorul de detecție este o estimare din semnale de stil (variația propozițiilor, vocabular, conectori formali, începuturi de propoziție, punctuație). Nu este un model neuronal.

## Variabile

Copiază `.env.example` în `.env`.

| Variabilă | Rol |
| --- | --- |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Contul bazei de date |
| `DATABASE_URL` | Conexiunea folosită de `npm run dev` pe host |
| `AUTH_SECRET` | Semnătura cookie-ului de sesiune, minim 16 caractere |
| `OPENAI_API_KEY` | Opțional. Fără ea detecția merge, reformularea răspunde cu eroare |
| `OPENAI_MODEL` | Implicit `gpt-4o-mini` |
| `DOMAIN`, `CERTBOT_EMAIL` | Nefolosite. TLS stă pe NGINX-ul serverului |

În containere, `DATABASE_URL` este construit la pornire din `POSTGRES_USER`, `POSTGRES_PASSWORD` și `POSTGRES_DB`, cu hostul `db`. `DATABASE_URL` din `.env` rămâne pentru `npm run dev` pe host. Parola poate conține caractere rezervate; entrypoint-ul o encodează în URL.

## Dezvoltare pe host

```bash
cp .env.example .env
docker compose up -d db
npm install
npx prisma migrate deploy
npm run dev
```

Aplicația răspunde pe `http://localhost:3000`.

## Stack local în containere

NGINX publică portul 80 și face proxy către aplicație. Baza de date rămâne accesibilă pe `localhost:5432` pentru dezvoltare.

```bash
docker compose up -d --build
```

Deschide `http://localhost`.

## Deploy live

NGINX-ul din Docker publică doar `127.0.0.1:8080`. Porturile 80 și 443 rămân la NGINX-ul de pe server, care termină TLS și face proxy către aplicație.

1. Instalează Docker și Docker Compose pe server.
2. Creează `.env` în directorul proiectului. `docker-compose` v1 nu înlocuiește `${POSTGRES_PASSWORD}` din fișierul compose dacă variabilele nu sunt în mediu, iar Postgres refuză să pornească fără parolă. Fișierul este citit direct prin `env_file`.

```bash
cp .env.example .env
openssl rand -base64 32
```

Pune rezultatul în `AUTH_SECRET`. Schimbă `POSTGRES_PASSWORD`. Valorile stau fără ghilimele.

3. Dacă primul `up` a eșuat cu „superuser password is not specified”, volumul Postgres este gol și trebuie șters. Comanda de mai jos șterge datele bazei:

```bash
docker-compose -f docker-compose.prod.yml down -v
```

4. Pornește stack-ul:

```bash
docker-compose -f docker-compose.prod.yml up -d --build
```

Pe NGINX-ul serverului, site-ul HTTPS face proxy către aplicație. `X-Forwarded-Proto` trebuie să fie `https`, altfel cookie-ul de sesiune nu primește flag-ul secure.

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 60s;
}
```

Doar NGINX-ul din Docker publică un port, și doar pe localhost. Aplicația și Postgres stau pe rețeaua internă.
