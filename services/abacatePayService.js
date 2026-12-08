import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from '../firebaseConfig';

const functions = getFunctions(app, 'southamerica-east1');
const abacatePayProxy = httpsCallable(functions, 'abacatePayProxy');

/**
 * Função para criar uma cobrança PIX chamando nosso backend seguro.
 * @param {number} valor O valor da doação.
 * @returns {Promise<object>} Os dados da cobrança gerada pelo AbacatePay.
 */
export const createPixCharge = async (valor) => {
    try {21
        const result = await abacatePayProxy({ 
            action: 'CREATE_CHARGE', 
            data: { value: valor } 
        });

        console.log("Front-end: Resposta da Cloud Function:", result.data);
        return result.data;
    } catch (error) {
        console.error("Front-end: Erro ao chamar a função createPixCharge:", error);
        throw new Error(error.message);
    }
};

/**
 * Função para simular o pagamento de uma cobrança PIX.
 * @param {string} chargeId O ID da cobrança do AbacatePay.
 * @returns {Promise<object>} Confirmação de sucesso.
 */
export const simulatePayment = async (chargeId) => {
    try {
        console.log("Front-end: Chamando a Cloud Function para SIMULAR pagamento...");
        
        const result = await abacatePayProxy({
            action: 'SIMULATE_PAYMENT',
            data: { chargeId: chargeId }
        });

        console.log("Front-end: Resposta da simulação:", result.data);
        return result.data;
    } catch (error) {
        console.error("Front-end: Erro ao chamar a função simulatePayment:", error);
        throw new Error(error.message);
    }
};

export const simulatePayout = (valor, chavePix) => {
    console.log(`Simulando saque de R$ ${valor} para a chave:`, chavePix);
    return Promise.resolve({ success: true, message: 'Saque simulado com sucesso!' });
};

