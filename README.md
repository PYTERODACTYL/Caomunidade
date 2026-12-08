# Cãomunidade

Aplicativo multiplataforma (Android e iOS) para a gestão colaborativa de **cães comunitários**: perfil de cada cão, mapa de avistamentos, eventos com notificação para quem acompanha o cão, pedidos de ajuda com doação via PIX e prestação de contas, e chat entre quem pede e quem oferece ajuda.

Trabalho de Conclusão de Curso do Tecnólogo em Análise e Desenvolvimento de Sistemas, Rio Grande/RS, dezembro de 2025.
📄 **[Leia o TCC completo (PDF)](docs/TCC-Caomunidade.pdf)**

<!--
Capturas de tela: coloque as imagens em docs/screenshots/ e descomente o bloco abaixo.

<p align="center">
  <img src="docs/screenshots/perfil-cao.png" width="200" alt="Perfil do cão">
  <img src="docs/screenshots/mapa-avistamentos.png" width="200" alt="Mapa de avistamentos">
  <img src="docs/screenshots/doacao-pix.png" width="200" alt="Doação via PIX">
  <img src="docs/screenshots/chat.png" width="200" alt="Chat">
</p>
-->

## O problema

Cães comunitários não têm um tutor único: são alimentados, vacinados e levados ao veterinário por moradores, protetores independentes e comerciantes do bairro. Essa rede costuma se organizar em grupos de mensagens e redes sociais, e isso traz três dificuldades:

- **Informação dispersa.** Onde o cão foi visto pela última vez, como está a saúde dele, se está desaparecido: tudo se perde no histórico das conversas.
- **Arrecadações sem transparência.** Vaquinhas para ração ou cirurgia dependem de confiança pessoal, sem registro do que entrou nem de como foi gasto.
- **Ajuda difícil de coordenar.** Quem pode ajudar com transporte, lar temporário ou um saco de ração não sabe a quem se oferecer.

O Cãomunidade reúne tudo isso em um só lugar. Cada cão tem um perfil com histórico de eventos e avistamentos no mapa. Os pedidos de ajuda, financeiros ou não, ficam registrados, com doação via PIX e prestação de contas com fotos.

## Funcionalidades

- **Contas:** cadastro e login com e-mail e senha.
- **Cães:** cadastro com foto, gênero e tags (com sugestões das tags já usadas); listagem com filtros por nome, sexo, status e tags; perfil do cão; botão **seguir** para receber notificações sobre ele.
- **Eventos:** registro de eventos no histórico do cão, a partir de um catálogo de tipos. Registrar um desaparecimento muda o status do cão para *desaparecido*. Quem segue o cão recebe notificação push.
- **Avistamentos:** foto tirada pela câmera do app e coordenadas do GPS. O cão pode ser identificado ou marcado como desconhecido. O mapa mostra os avistamentos dos últimos dois meses, com os mesmos filtros da listagem, e cada avistamento atualiza a última localização conhecida do cão.
- **Pedidos de ajuda financeiros:** meta em reais, doação via PIX (QR Code gerado pelo AbacatePay), total arrecadado atualizado quando o pagamento é confirmado e prestação de contas com foto e descrição de cada gasto.
- **Pedidos de ajuda não financeiros:** voluntários se oferecem para ajudar; quem criou o pedido aceita e abre um chat com o voluntário.
- **Chat em tempo real:** conversa entre quem criou o pedido e o voluntário, com indicador de "digitando…" e notificação de nova mensagem.
- **Notificações push:** disparadas por Cloud Functions a partir de mudanças no banco (detalhes abaixo).

## Destaques técnicos

### 1. Pagamento PIX: proxy autenticado, webhook com HMAC e transação no Firestore

A chave de API do gateway de pagamento nunca chega ao app. Toda chamada ao AbacatePay passa por uma Cloud Function *callable*, e a confirmação do pagamento chega por webhook direto no backend.

```mermaid
sequenceDiagram
    autonumber
    participant App as App (React Native)
    participant Proxy as abacatePayProxy (callable)
    participant AP as AbacatePay
    participant WH as abacatePayWebhook (HTTP)
    participant FS as Firestore

    App->>Proxy: CREATE_CHARGE com o valor em centavos
    Note over Proxy: rejeita chamadas sem usuário autenticado
    Proxy->>AP: POST /pixQrCode/create com Bearer ABACATEPAY_KEY
    AP-->>Proxy: id da cobrança e QR Code
    Proxy-->>App: dados da cobrança
    App->>FS: cria a doação com status PENDENTE e o id da cobrança
    AP->>WH: evento billing.paid com secret e assinatura
    WH->>WH: confere o secret e o HMAC-SHA256 do corpo bruto (401 se falhar)
    WH->>FS: collectionGroup doacoes onde id_transacao_gateway = id e status = PENDENTE
    WH->>FS: runTransaction: relê a doação e, se ainda PENDENTE, marca PAGO e soma ao total
    FS-->>App: onSnapshot mostra o novo total
```

- **Segredo só no servidor.** `abacatePayProxy` é a única parte do sistema que usa `ABACATEPAY_KEY`, e recusa chamadas de usuários não autenticados.
- **Duas provas em cada webhook.** O secret cadastrado no webhook (header `X-Webhook-Secret` ou `?webhookSecret=` na URL) prova que a requisição veio do AbacatePay. A assinatura `X-Webhook-Signature`, um HMAC-SHA256 em base64 calculado sobre `request.rawBody` (os bytes originais, não o JSON re-serializado) com a chave pública do AbacatePay, prova que o corpo não foi alterado. As duas comparações usam `crypto.timingSafeEqual`, e qualquer falha recebe 401, como pede a [documentação do AbacatePay](https://docs.abacatepay.com/pages/webhooks/security).
- **Uma única fonte da verdade.** Só o webhook confirma pagamentos. O app nunca grava o status da doação nem o total arrecadado: a tela do pedido recebe o novo valor pelo `onSnapshot`.
- **Consistência e idempotência.** O webhook só conhece o id da cobrança, não o pedido. Por isso a doação é localizada com uma consulta `collectionGroup`, e o pedido é obtido pela hierarquia (`doacaoRef.parent.parent`). Dentro da transação a doação é lida de novo: se o mesmo evento for entregue duas vezes (o AbacatePay repete entregas que falharam), só a primeira ainda encontra a doação PENDENTE e soma o valor. A mudança de status e o incremento do total acontecem juntos, ou nenhum acontece.

```ts
// 1) Origem: secret do webhook, no header ou na URL
const receivedSecret = request.get("X-Webhook-Secret") ??
  String(request.query.webhookSecret ?? "");
if (!safeEqual(receivedSecret, ABACATEPAY_WEBHOOK_SECRET.value())) {
  response.status(401).send("Unauthorized");
  return;
}

// 2) Integridade: HMAC-SHA256 do corpo bruto, em base64
const expectedSignature = crypto
  .createHmac("sha256", ABACATEPAY_PUBLIC_KEY)
  .update(request.rawBody)
  .digest("base64");
if (!safeEqual(request.get("X-Webhook-Signature") ?? "", expectedSignature)) {
  response.status(401).send("Unauthorized");
  return;
}

// 3) Confirmação idempotente
await db.runTransaction(async (transaction) => {
  const doacao = await transaction.get(doacaoRef);
  if (doacao.get("status") !== "PENDENTE") return false; // entrega repetida
  transaction.update(doacaoRef, {status: "PAGO", data_pagamento: new Date()});
  transaction.update(pedidoRef, {
    valor_arrecadado: admin.firestore.FieldValue.increment(valorPagoReais),
  });
  return true;
});
```

### 2. Notificações push por gatilhos do Firestore

Ao fazer login, o app registra o *Expo push token* do aparelho em `users/{uid}.pushToken`. Seguir um cão adiciona o id dele em `users/{uid}.caes_seguindo_ids`. A partir daí, quem decide quem recebe cada notificação são Cloud Functions disparadas pela criação de documentos:

| Função | Gatilho (`onCreate`) | Quem recebe |
|---|---|---|
| `onNewEventForFollowers` | `caes/{caoId}/eventos/{eventoId}` | seguidores do cão |
| `onNewHelpRequestForFollowers` | `pedidos_ajuda/{pedidoId}` | seguidores do cão do pedido |
| `onHelpRequest` | `pedidos_ajuda/{pedidoId}/ajuda_requests/{ajudanteId}` | quem criou o pedido |
| `onNewDonation` | `pedidos_ajuda/{pedidoId}/doacoes/{doacaoId}` | quem criou o pedido; também avisa, uma única vez, quando a meta é atingida (`metaNotificada`) |
| `onNewChatMessage` | `chats/{chatId}/messages/{messageId}` | o outro participante da conversa |

Os seguidores são encontrados com uma consulta `array-contains` em `caes_seguindo_ids`, e as mensagens vão para a Expo Push API numa única requisição. Assim, o app que cria um evento não precisa saber quem segue o cão nem conhecer os tokens dos outros usuários.

### 3. Chat em tempo real

- As mensagens ficam em `chats/{chatId}/messages` e são escutadas com `onSnapshot`, ordenadas por `createdAt` (`serverTimestamp()`). Elas aparecem na hora, sem polling.
- O `chatId` é determinístico: os UIDs dos dois participantes, ordenados e unidos (`uidA_uidB`). O mesmo par sempre cai na mesma conversa, sem consulta prévia e sem conversas duplicadas.
- A última mensagem é copiada para o documento do chat (`lastMessage`), então a lista de conversas não precisa ler as subcoleções.
- O indicador de "digitando…" é um campo `typing` no documento do chat, que volta a falso após alguns segundos sem digitação.

## Stack

| Camada | Tecnologias |
|---|---|
| App | React Native 0.81, React 19, Expo SDK 54 (Camera, Location, Notifications, Image Picker), React Navigation 7, react-native-maps |
| Backend | Firebase Authentication, Cloud Firestore, Cloud Storage, Cloud Functions em TypeScript (Node 22) |
| Pagamentos | AbacatePay (PIX), em modo de desenvolvimento |
| Notificações | Expo Push Notifications |
| Build | EAS Build com development client |

## Arquitetura

O app lê e grava direto no Firestore, sem uma API própria no meio, e escuta as mudanças em tempo real. As Cloud Functions ficam só com o que não pode rodar no aparelho: guardar o segredo do gateway, receber o webhook de um serviço externo e distribuir notificações.

```mermaid
flowchart LR
    App["App React Native (Expo)"]
    subgraph Firebase
        Auth[Authentication]
        FS[(Cloud Firestore)]
        ST[(Cloud Storage)]
        CF["Cloud Functions (southamerica-east1)"]
    end
    AP[AbacatePay]
    EP[Expo Push API]

    App -->|login| Auth
    App -->|leitura e escrita em tempo real| FS
    App -->|fotos| ST
    App -->|abacatePayProxy| CF
    CF -->|cria cobrança PIX| AP
    AP -->|webhook de pagamento| CF
    FS -->|gatilhos onCreate| CF
    CF -->|transação| FS
    CF -->|notificações| EP
    EP -->|push| App
```

### Modelo de dados (Firestore)

```
users/{uid}                        nome, pushToken, caes_seguindo_ids[]
tags/{tag}                         tags já usadas (sugestões no cadastro)
eventos/{tipoId}                   catálogo de tipos de evento: descricao, cor, local_obrigatorio
caes/{caoId}                       nome, genero, status, tags[], keywords_nome[], foto_principal_url, localizacao_atual
 ├─ eventos/{eventoId}             descricao, cor, data, local
 └─ avistamentos/{avistamentoId}   foto_url, localizacao (GeoPoint), data_hora, caoId
caes/_DESCONHECIDO_/avistamentos   avistamentos de cães não identificados
pedidos_ajuda/{pedidoId}           titulo, caoInfo, ehFinanceiro, meta, valor_arrecadado, pix, id_usuario_criador
 ├─ doacoes/{doacaoId}             valor, status (PENDENTE | PAGO), id_transacao_gateway
 ├─ ajuda_requests/{uid}           ajudanteNome, status
 └─ prestacao_contas/{itemId}      foto_url, descricao, data_criacao
chats/{uidA_uidB}                  participants[], participantInfo, pedidoId, pedidoTitulo, lastMessage, typing
 └─ messages/{messageId}           text, userId, createdAt
```

A busca por nome dispensa um serviço de busca externo: o nome é quebrado em palavras minúsculas (`keywords_nome`) e consultado com `array-contains`.

### Estrutura de pastas

```
├── App.js                   navegação (stack) e registro de push após o login
├── firebaseConfig.js        inicialização do Firebase a partir do .env
├── screens/                 19 telas
├── components/              componentes reutilizáveis (modal de doação, seleção de cão, filtros, tags)
├── services/                chamadas às Cloud Functions e registro de push
├── constants/               paleta de cores
├── functions/src/index.ts   Cloud Functions: proxy de pagamento, webhook e gatilhos de notificação
└── docs/                    TCC em PDF
```

## Como rodar

### Pré-requisitos

- Node.js 22 (a versão das Cloud Functions) e npm
- [Firebase CLI](https://firebase.google.com/docs/cli): `npm install -g firebase-tools`
- [EAS CLI](https://docs.expo.dev/eas/): `npm install -g eas-cli`
- Um projeto Firebase no plano **Blaze**, exigido para publicar Cloud Functions
- Uma conta no [AbacatePay](https://www.abacatepay.com/) em modo de desenvolvimento
- Um celular físico: notificações push não funcionam em emulador

### 1. Clonar e instalar

```bash
git clone https://github.com/<seu-usuario>/caomunidade.git
cd caomunidade
npm install
npm --prefix functions install
```

### 2. Configurar o Firebase

1. No console do Firebase, crie um projeto e ative **Authentication** (provedor e-mail/senha), **Cloud Firestore** e **Cloud Storage**.
2. Registre um app **Web** no projeto e copie a configuração para o arquivo `.env`:
   ```bash
   cp .env.example .env
   ```
3. Aponte o Firebase CLI para o seu projeto:
   ```bash
   firebase use --add
   ```
4. Crie o catálogo de tipos de evento na coleção `eventos`. Por exemplo, um documento com id `DESAPARECIDO`, que é o tipo que muda o status do cão:
   ```json
   { "descricao": "Desaparecido", "cor": "#D32F2F", "local_obrigatorio": true }
   ```
5. Algumas consultas (como as de `collectionGroup`) precisam de índices. Na primeira execução, o Firestore registra no log um link que cria o índice que estiver faltando.

### 3. Publicar as Cloud Functions

```bash
cp functions/.env.example functions/.env   # preencha a chave e o segredo do AbacatePay
firebase deploy --only functions
```

O deploy roda o lint e o build automaticamente (`predeploy` em `firebase.json`). Depois, no painel do AbacatePay, cadastre um webhook **v1** (o código usa a API v1 e o evento `billing.paid`) apontando para a URL da função `abacatePayWebhook` exibida no fim do deploy. Como secret, use um valor aleatório de 32 caracteres ou mais (por exemplo, `openssl rand -hex 24`), o mesmo que estiver em `ABACATEPAY_WEBHOOK_SECRET`.

Sem o webhook configurado, as doações ficam pendentes e o total arrecadado não muda: só o webhook confirma pagamentos.

### 4. Rodar o app

O projeto usa `expo-dev-client` e notificações push remotas, que não funcionam no Expo Go. Gere um *development build* e instale no celular:

```bash
eas build --profile development --platform android   # ou: npx expo run:android
npx expo start --dev-client
```

> No Android, o `react-native-maps` precisa de uma chave da API do Google Maps em builds próprios (`android.config.googleMaps.apiKey` no `app.json`).

## Limitações

Este é um MVP acadêmico, feito para validar a proposta do TCC, e não está em produção.

- **Pagamentos em modo de desenvolvimento.** O AbacatePay roda em modo dev: o pagamento do PIX é simulado pela própria API do gateway (`simulate-payment`).
- **Saque não implementado.** O botão "Sacar" aparece para quem criou o pedido, mas ainda não faz nada. O serviço tem apenas uma função que simula o saque, sem transferência real.
- **API v1 do AbacatePay.** A integração usa a API v1 (`/pixQrCode`) e o webhook v1, que o AbacatePay está descontinuando em favor da v2.
- **Aviso de doação antecipado.** A notificação "Nova doação recebida" é disparada quando a doação é registrada como pendente, antes da confirmação do pagamento.
- **Regras de segurança e índices** do Firestore e do Storage não estão versionados neste repositório.
- Não há testes automatizados.

### Próximos passos

- Migrar a integração para a API v2 do AbacatePay e o webhook v2.
- Conectar o botão "Sacar" à API de saques do AbacatePay.
- Guardar a chave e o segredo do gateway no Secret Manager (`defineSecret`) em vez de variáveis de ambiente.
- Versionar `firestore.rules`, `storage.rules` e `firestore.indexes.json`, garantindo nas regras que só o backend altere `valor_arrecadado` e o status das doações (o app já não grava esses campos).
- Enviar as notificações em lotes de até 100 mensagens, o limite por requisição da Expo Push API.
