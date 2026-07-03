# FamilyWall — Como Testar, Fazer Deploy e Empacotar o App

FamilyWall é um painel digital para organização familiar 100% front-end (HTML/CSS/JS puro, sem dependências externas complexas para execução básica). Ele inclui calendário compartilhado, listas de compras e tarefas, funcionando perfeitamente offline (via Service Worker) e podendo ser instalado como PWA (Progressive Web App).

---

## 🚀 Como testar localmente no computador (Node.js)

Adicionamos um servidor local ultra-leve em Node.js para que você possa testar o aplicativo localmente com suporte completo ao Service Worker e cache offline.

1. Abra o terminal na pasta `familywall`.
2. Execute o comando:
   ```bash
   node server.js
   ```
3. Acesse no navegador: **`http://localhost:3000`**

---

## 🌐 Deploy no Render (Hospedagem Gratuita)

O Render permite hospedar o aplicativo de forma automática e gratuita. Graças ao arquivo `render.yaml` que configuramos na raiz do projeto, você pode fazer isso em poucos passos:

### Passo 1: Enviar o código para o GitHub
1. Crie um repositório (público ou privado) no seu GitHub.
2. Inicialize o git na pasta raiz do projeto (`c:\Familia projeto`), adicione os arquivos e faça o push para o seu repositório:
   ```bash
   git init
   git add .
   git commit -m "First commit: FamilyWall com configurações de deploy e empacotamento"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/NOME_DO_REPOSITORIO.git
   git push -u origin main
   ```

### Passo 2: Criar o site no Render
1. Acesse o painel do [Render](https://dashboard.render.com/) e crie uma conta gratuita.
2. Clique em **New +** e selecione **Blueprint**.
3. Conecte sua conta do GitHub e selecione o repositório do FamilyWall.
4. O Render lerá o arquivo `render.yaml` e criará automaticamente um **Static Site** (Site Estático) apontando para a pasta `familywall`.
5. Clique em **Apply** e em instantes você receberá um link público seguro com HTTPS (ex: `https://familywall-xxxx.onrender.com`).

---

## 📦 Como empacotamento para Celular (Android / iOS)

O projeto está configurado com o **Capacitor** (da equipe do Ionic), que permite transformar qualquer site HTML/JS em um aplicativo nativo usando a própria estrutura web.

### Método 1: Gerando um Aplicativo Nativo via Capacitor (Requer Android Studio / Xcode)

1. Abra o terminal na pasta `familywall` e instale as dependências de desenvolvedor:
   ```bash
   npm install
   ```
2. Inicialize a plataforma Android no projeto:
   ```bash
   npx cap add android
   ```
3. Copie os arquivos da web para o projeto nativo do Android:
   ```bash
   npx cap copy
   ```
4. Abra o projeto no Android Studio para compilar e gerar o APK de instalação:
   ```bash
   npx cap open android
   ```
5. No Android Studio, clique em **Build** > **Build Bundle(s) / APK(s)** > **Build APK(s)** para gerar o seu arquivo `.apk` instalável no celular!

*(Para iOS, o processo é semelhante usando `npx cap add ios` e `npx cap open ios` no macOS com Xcode).*

---

## 📲 Método 2: Bubblewrap (TWA) - Sem precisar codificar nada

Como o FamilyWall é um PWA completo, você pode empacotar o site publicado no Render diretamente em um arquivo `.apk` pronto para a Google Play Store usando o **Bubblewrap**:

1. Faça o deploy no Render e copie a URL gerada (ex: `https://familywall-xxxx.onrender.com`).
2. Instale o Bubblewrap globalmente no seu computador:
   ```bash
   npm install -g @bubblewrap/cli
   ```
3. Inicialize o projeto apontando para a URL do seu deploy:
   ```bash
   bubblewrap init --manifest=https://familywall-xxxx.onrender.com/manifest.json
   ```
4. Siga as instruções do terminal para configurar as chaves de assinatura e nome.
5. Construa o APK:
   ```bash
   bubblewrap build
   ```
O Bubblewrap gerará um arquivo `.apk` otimizado e pronto para ser distribuído ou instalado em qualquer celular Android.
