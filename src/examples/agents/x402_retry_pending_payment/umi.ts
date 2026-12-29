// [IMPORTS]
import { METAPLEX_X402_BASE_URL } from '@metaplex-foundation/x402';
import { x402Client } from '@x402/core/client';
import { wrapFetchWithPayment } from '@x402/fetch';
// [/IMPORTS]

// [SETUP]
const paymentClient = new x402Client();
// register a payment scheme on paymentClient, as in the payment modes guide
const chatRequestBody = {}; // an OpenAI chat completion body

let paidRequest: Request | undefined;

const recordingFetch: typeof fetch = async (input, init) => {
  const request = new Request(input, init);
  if (request.headers.has('PAYMENT-SIGNATURE')) {
    paidRequest = request.clone();
  }
  return fetch(request);
};

const fetchWithPayment = wrapFetchWithPayment(recordingFetch, paymentClient);
// [/SETUP]

// [MAIN]
let response = await fetchWithPayment(`${METAPLEX_X402_BASE_URL}/chat/completions`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(chatRequestBody),
});
if (response.status === 425 && paidRequest) {
  const retryAfter = Number(response.headers.get('Retry-After') ?? '5');
  await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
  // plain fetch never pays: this resends the same payment
  response = await fetch(paidRequest.clone());
}
// [/MAIN]
