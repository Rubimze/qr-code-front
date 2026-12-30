# QR Code Generator — Front-end

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

Interface web para consumo da API REST de geração de QR Codes em Java + Spring Boot, com armazenamento das imagens geradas no Amazon S3.

Aplicação online: [https://qrcode-front-rust.vercel.app](https://qrcode-front-rust.vercel.app)

## Recursos

- Formatação de payloads para **Link**, **Texto**, **Wi-Fi** (`WIFI:T:...`), **WhatsApp** (`https://wa.me/...`) e **E-mail** (`mailto:...`) sobre o contrato único `{ "text": "..." }` da API.
- Histórico local no navegador (`localStorage`, limitado aos últimos 15 itens) com reaproveitamento instantâneo de conteúdos já gerados.
- Tema claro e escuro sincronizado com a preferência do sistema ou escolha manual.
- Download do PNG, cópia da URL pública do S3 e cancelamento de requisições em andamento (`AbortController`).
- Tratamento do tempo de inicialização (*cold start*) da instância gratuita no Render.

## Estrutura

O projeto utiliza HTML5, CSS organizado em `@layer` e JavaScript nativo com ES Modules, sem etapa de build ou dependências externas:

```text
qr-code-front/
├── index.html
├── vercel.json
├── assets/
│   └── icons/
│       └── favicon.svg
└── src/
    ├── css/
    │   ├── reset.css
    │   ├── tokens.css
    │   ├── base.css
    │   ├── layout.css
    │   └── components.css
    └── js/
        ├── main.js
        ├── config/
        │   └── api.config.js
        ├── services/
        │   ├── history.service.js
        │   └── qrcode.service.js
        ├── templates/
        │   └── qr-templates.js
        ├── ui/
        │   ├── history.js
        │   ├── preview.js
        │   ├── tabs.js
        │   ├── theme.js
        │   └── toast.js
        └── utils/
            └── validators.js
```

## Back-end

Repositório da API: [github.com/Rubimze/qr-code-generator](https://github.com/Rubimze/qr-code-generator)

- **Endpoint:** `POST /qrcode`
- **Request:** `{ "text": "https://..." }`
- **Response:** `{ "url": "https://<bucket>.s3.<region>.amazonaws.com/<uuid>" }`

## Execução local

Por utilizar ES Modules (`<script type="module">`), sirva a pasta a partir de um servidor HTTP estático:

```bash
python3 -m http.server 3000
```

- **Apontando para a API em produção (Render):** `http://localhost:3000`
- **Apontando para o back-end local (`localhost:8080`):** `http://localhost:3000/?api=local`
