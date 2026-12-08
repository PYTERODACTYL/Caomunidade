import {onCall, HttpsError, onRequest} from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import {defineString} from "firebase-functions/params";
import fetch from "node-fetch";

import * as admin from "firebase-admin";
import * as functionsV1 from "firebase-functions/v1";
import * as crypto from "crypto";

admin.initializeApp();
const db = admin.firestore();

const region = "southamerica-east1";

const API_URL = "https://api.abacatepay.com/v1";
const ABACATEPAY_KEY = defineString("ABACATEPAY_KEY");
const ABACATEPAY_WEBHOOK_SECRET = defineString("ABACATEPAY_WEBHOOK_SECRET");

export const abacatePayProxy = onCall({region: region}, async (request) => {
  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "Você precisa estar logado para realizar esta ação.",
    );
  }

  const {action, data} = request.data;

  logger.info(`Ação recebida: ${action}`, {data});

  switch (action) {
  case "CREATE_CHARGE": {
    if (!data.value || data.value <= 0) {
      throw new HttpsError("invalid-argument", "O valor da doação é inválido.");
    }
    try {
      const response = await fetch(`${API_URL}/pixQrCode/create`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${ABACATEPAY_KEY.value()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({amount: data.value}),
      });
      const responseData = await response.json();
      if (!response.ok) {
        logger.error("Erro AbacatePay (criar):", responseData);
        throw new HttpsError("internal", "Erro do gateway de pagamento.");
      }
      return responseData.data;
    } catch (error) {
      logger.error("Falha na chamada (criar):", error);
      throw new HttpsError("internal", "Não foi possível gerar a cobrança.");
    }
  }

  case "SIMULATE_PAYMENT": {
    if (!data.chargeId) {
      throw new HttpsError(
        "invalid-argument", "O ID da cobrança é necessário.");
    }
    try {
      const response = await fetch(
        `${API_URL}/pixQrCode/simulate-payment?id=${data.chargeId}`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${ABACATEPAY_KEY.value()}`,
          },
        });
      if (response.status !== 200) {
        const errorData = await response.json();
        logger.error("Erro AbacatePay (simular):", errorData);
        throw new HttpsError("internal", "Erro do gateway.");
      }
      return {success: true, message: "Pagamento simulado com sucesso!"};
    } catch (error) {
      logger.error("Falha na chamada (simular):", error);
      throw new HttpsError("internal", "Não foi possível simular o pagamento.");
    }
  }

  default: {
    throw new HttpsError("not-found", "A ação solicitada não é válida.");
  }
  }
});

/**
 * Chave pública e fixa com que o AbacatePay assina o corpo de cada webhook
 * (HMAC-SHA256, em base64). É a mesma para todas as contas e não é segredo:
 * a assinatura prova que o corpo chegou intacto; quem prova a origem é o
 * secret do webhook. Fonte: https://docs.abacatepay.com/pages/webhooks/security
 */
const ABACATEPAY_PUBLIC_KEY = [
  "t9dXRhHHo3yDEj5pVDYz0frf7q6bMKyMRmxxCPIPp3RCplBfXRxqlC6ZpiWmOqj4L63qEaeU",
  "OtrCI8P0VMUgo6iIga2ri9ogaHFs0WIIywSMg0q7RmBfybe1E5XJcfC4IW3alNqym0tXoAKk",
  "zvfEjZxV6bE0oG2zJrNNYmUCKZyV0KZ3JS8Votf9EAWWYdiDkMkpbMdPggfh1EqHlVkMiTad",
  "y6jOR3hyzGEHrIz2Ret0xHKMbiqkr9HS1JhNHDX9",
].join("");

/**
 * Compara duas strings em tempo constante, para que o tempo de resposta não
 * revele quantos caracteres iniciais coincidem.
 * @param {string} a valor recebido
 * @param {string} b valor esperado
 * @return {boolean} se os dois valores são iguais
 */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export const abacatePayWebhook = onRequest(
  {region: region},
  async (request, response) => {
    if (request.method !== "POST") {
      response.status(405).send("Method Not Allowed");
      return;
    }

    // 1) Origem: o secret cadastrado no webhook chega no header
    // X-Webhook-Secret e no parâmetro ?webhookSecret= da URL.
    const expectedSecret = ABACATEPAY_WEBHOOK_SECRET.value();
    const receivedSecret = request.get("X-Webhook-Secret") ??
      String(request.query.webhookSecret ?? "");

    if (!expectedSecret || !safeEqual(receivedSecret, expectedSecret)) {
      logger.error("Webhook: secret ausente ou inválido.");
      response.status(401).send("Unauthorized");
      return;
    }

    // 2) Integridade: HMAC-SHA256 do corpo bruto (os bytes que chegaram,
    // antes de qualquer parse de JSON), em base64, com a chave pública.
    const receivedSignature = request.get("X-Webhook-Signature") ?? "";
    const expectedSignature = crypto
      .createHmac("sha256", ABACATEPAY_PUBLIC_KEY)
      .update(request.rawBody)
      .digest("base64");

    if (!safeEqual(receivedSignature, expectedSignature)) {
      logger.error("Webhook: assinatura inválida.");
      response.status(401).send("Unauthorized");
      return;
    }

    const eventPayload = request.body;
    logger.info("Webhook recebido:", JSON.stringify(eventPayload));

    if (
      eventPayload.event !== "billing.paid" ||
      eventPayload.data?.payment?.method !== "PIX" ||
      eventPayload.data?.pixQrCode?.status !== "PAID"
    ) {
      logger.info("Webhook: evento ignorado.", eventPayload.event);
      response.status(200).send("Received");
      return;
    }

    const chargeId = eventPayload.data.pixQrCode.id;
    const valorPagoReais = eventPayload.data.payment.amount / 100;

    if (!chargeId || !(valorPagoReais > 0)) {
      logger.error("Webhook: chargeId ou valor inválido.", eventPayload);
      response.status(400).send("Payload inválido");
      return;
    }

    try {
      const snapshot = await db.collectionGroup("doacoes")
        .where("id_transacao_gateway", "==", chargeId)
        .where("status", "==", "PENDENTE")
        .limit(1)
        .get();

      if (snapshot.empty) {
        // Já confirmada por uma entrega anterior, ou nunca registrada.
        logger.warn(`Webhook: nenhuma doação PENDENTE para ${chargeId}.`);
        response.status(200).send("Received");
        return;
      }

      const doacaoRef = snapshot.docs[0].ref;
      const pedidoRef = doacaoRef.parent.parent;

      if (!pedidoRef) {
        logger.error(`Webhook: pedido não encontrado para ${doacaoRef.path}.`);
        response.status(500).send("Erro hierarquia");
        return;
      }

      const confirmada = await db.runTransaction(async (transaction) => {
        // Relê a doação dentro da transação: se o mesmo evento for entregue
        // duas vezes ao mesmo tempo, só a primeira entrega ainda encontra
        // PENDENTE e soma o valor ao total.
        const doacao = await transaction.get(doacaoRef);
        if (doacao.get("status") !== "PENDENTE") return false;

        transaction.update(doacaoRef, {
          status: "PAGO",
          data_pagamento: new Date(),
        });
        transaction.update(pedidoRef, {
          valor_arrecadado:
            admin.firestore.FieldValue.increment(valorPagoReais),
        });
        return true;
      });

      if (confirmada) {
        logger.info(`Webhook: doação ${doacaoRef.id} paga ` +
          `(R$ ${valorPagoReais}) no pedido ${pedidoRef.id}.`);
      } else {
        logger.info(`Webhook: doação ${doacaoRef.id} já estava paga.`);
      }
    } catch (error) {
      logger.error(`Webhook: erro ao processar ${chargeId}:`, error);
      response.status(500).send("Internal Server Error");
      return;
    }

    response.status(200).send("Received");
  },
);

/**
 * Envia uma notificação push usando a API da Expo.
 * @param {string | string[]} pushToken O token ou uma lista de tokens.
 * @param {object} message O objeto com title e body.
 */
async function sendExpoPushNotification(pushToken: string | string[],
  message: { title: string, body: string }) {
  if (!pushToken || (Array.isArray(pushToken) && pushToken.length === 0)) {
    logger.info("Nenhum push token válido encontrado, pulando notificação.");
    return;
  }

  const messages = (Array.isArray(pushToken) ? pushToken : [pushToken]).map(
    (token) => ({
      to: token,
      sound: "default",
      title: message.title,
      body: message.body,
    })
  );

  try {
    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(messages),
    });
    logger.info("Notificação enviada com sucesso para a API da Expo.");
  } catch (error) {
    logger.error("Erro ao enviar notificação para a API da Expo:", error);
  }
}


/**
 * Função auxiliar para buscar os push tokens dos seguidores de um cão.
 * @param {string}caoId id do cao
 */
async function getFollowerTokens(caoId: string): Promise<string[]> {
  const followersSnapshot = await db
    .collection("users")
    .where("caes_seguindo_ids", "array-contains", caoId)
    .get();

  if (followersSnapshot.empty) return [];
  return followersSnapshot.docs
    .map((doc) => doc.data().pushToken)
    .filter((token) => token);
}

export const onNewChatMessage = functionsV1.region(region).firestore
  .document("chats/{chatId}/messages/{messageId}")
  .onCreate(async (snap, context) => {
    const messageData = snap.data();
    const chatDoc =
    await db.collection("chats").doc(context.params.chatId).get();
    const chatData = chatDoc.data();
    if (!chatData || !messageData) return null;

    const recipientId = chatData.participants.find((id: string) =>
      id !== messageData.userId);
    if (!recipientId) return null;

    const recipientDoc = await db.collection("users").doc(recipientId).get();
    const pushToken = recipientDoc.data()?.pushToken;

    if (pushToken) {
      return sendExpoPushNotification(pushToken, {
        title: `Nova mensagem sobre "${chatData.pedidoTitulo}"`,
        body: messageData.text,
      });
    }
    return null;
  });

export const onNewDonation = functionsV1.region(region).firestore
  .document("pedidos_ajuda/{pedidoId}/doacoes/{doacaoId}")
  .onCreate(async (snap, context) => {
    const pedidoId = context.params.pedidoId;
    const donationData = snap.data();
    const pedidoDoc = await db.collection("pedidos_ajuda").doc(pedidoId).get();
    const pedidoData = pedidoDoc.data();

    if (!pedidoData || !donationData) return null;

    const creatorId = pedidoData.id_usuario_criador;
    const creatorDoc = await db.collection("users").doc(creatorId).get();
    const pushToken = creatorDoc.data()?.pushToken;

    if (pushToken) {
      await sendExpoPushNotification(pushToken, {
        title: "Nova Doação Recebida!",
        body: `Você recebeu uma doação de 
        R$ ${donationData.valor.toFixed(2)} para 
        "${pedidoData.titulo}".`,
      });
    }

    const metaAtingida =
    (pedidoData.valor_arrecadado + donationData.valor) >= pedidoData.meta;
    if (metaAtingida && !pedidoData.metaNotificada && pushToken) {
      await sendExpoPushNotification(pushToken, {
        title: "Meta Atingida!",
        body: `A campanha "${pedidoData.titulo}" atingiu a meta!`,
      });
      return pedidoDoc.ref.update({metaNotificada: true});
    }

    return null;
  });

export const onHelpRequest = functionsV1.region(region).firestore
  .document("pedidos_ajuda/{pedidoId}/ajuda_requests/{ajudanteId}")
  .onCreate(async (snap, context) => {
    const pedidoId = context.params.pedidoId;
    const requestData = snap.data();

    const pedidoDoc = await db.collection("pedidos_ajuda").doc(pedidoId).get();
    const pedidoData = pedidoDoc.data();

    if (!pedidoData || !requestData) return null;

    const creatorId = pedidoData.id_usuario_criador;
    const creatorDoc = await db.collection("users").doc(creatorId).get();
    const pushToken = creatorDoc.data()?.pushToken;

    if (pushToken) {
      return sendExpoPushNotification(pushToken, {
        title: "Alguém quer ajudar!",
        body: `${requestData.ajudanteNome} 
        quer ajudar no pedido "${pedidoData.titulo}".`,
      });
    }
    return null;
  });


export const onNewHelpRequestForFollowers = functionsV1.region(region).firestore
  .document("pedidos_ajuda/{pedidoId}")
  .onCreate(async (snap) => {
    const pedidoData = snap.data();
    if (!pedidoData || !pedidoData.caoInfo?.id) return null;

    const caoId = pedidoData.caoInfo.id;
    const followerTokens = await getFollowerTokens(caoId);

    if (followerTokens.length > 0) {
      let bodyMessage =
      `Um novo pedido de ajuda foi criado para ${pedidoData.caoInfo.nome}.`;
      if (pedidoData.ehFinanceiro) {
        bodyMessage += ` A meta é de R$ ${pedidoData.meta.toFixed(2)}.`;
      }

      return sendExpoPushNotification(followerTokens, {
        title: `Novidades sobre ${pedidoData.caoInfo.nome}`,
        body: bodyMessage,
      });
    }
    return null;
  });

export const onNewEventForFollowers = functionsV1.region(region).firestore
  .document("caes/{caoId}/eventos/{eventoId}")
  .onCreate(async (snap, context) => {
    const caoId = context.params.caoId;
    const eventoData = snap.data();
    const caoDoc = await db.collection("caes").doc(caoId).get();
    const caoData = caoDoc.data();

    if (!eventoData || !caoData) return null;

    const followerTokens = await getFollowerTokens(caoId);

    if (followerTokens.length > 0) {
      return sendExpoPushNotification(followerTokens, {
        title: `Novo evento para ${caoData.nome}!`,
        body: `Evento: ${eventoData.descricao}.`,
      });
    }
    return null;
  });
