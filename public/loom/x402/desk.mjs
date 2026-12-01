import { RECEIPT_ENDPOINT, quoteCommand, getLiveQuote, lookupReceipt, normalizeTxHash } from './pointcast.mjs';
import { createCheckoutDesk } from './checkout.mjs';
import { paidCheckoutAvailable } from './checkout-release.mjs';
import { practiceExchange } from './practice-protocol.mjs';

const find = (id) => document.getElementById(id);
const quoteStatus = find('quote-status');
const quoteAmount = find('quote-amount');
const quoteCurrency = find('quote-currency');
const quoteNetwork = find('quote-network');
const quoteMethod = find('quote-method');
const quoteNote = find('quote-note');
const quoteFacts = find('quote-facts');
const detailsStatus = find('details-status');
const refreshQuote = find('refresh-quote');
const copyHeader = find('copy-header');
const headerStatus = find('header-status');
const practiceContent = find('practice-content');
const practiceSteps = [...find('practice-steps').children];
const practiceNext = find('practice-next');
const practiceTranscript = find('practice-transcript');
const practiceExchangeCode = find('practice-exchange-code');
const practiceCopyStatus = find('practice-copy-status');
const receiptForm = find('receipt-form');
const txInput = find('tx');
const findReceipt = find('look-up');
const receiptStatus = find('receipt-status');
const receiptResult = find('receipt-result');
const receiptFacts = find('receipt-facts');

let liveQuote;
let practiceStep = 0;
let practiceTerms;
let practiceQuote;
let currentLookup;

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function setFacts(list, entries) {
  const rows = entries.filter(([, value]) => value !== null && value !== undefined && value !== '').map(([label, value]) => {
    const row = document.createElement('div');
    row.append(element('dt', label), element('dd', value));
    return row;
  });
  list.replaceChildren(...rows);
}

const updateCheckoutQuote = createCheckoutDesk({ setFacts, refreshQuote: refresh });
if (paidCheckoutAvailable()) {
  find('hero-checkout').hidden = false;
  find('hero-practice').className = 'line-link';
}

function setQuoteStatus(state, label, note) {
  quoteStatus.dataset.state = state;
  quoteStatus.textContent = label;
  quoteNote.textContent = note;
}

async function refresh() {
  refreshQuote.disabled = true;
  liveQuote = undefined;
  updateCheckoutQuote(undefined);
  quoteAmount.textContent = '—';
  quoteCurrency.textContent = '';
  quoteNetwork.textContent = '—';
  quoteMethod.textContent = '—';
  quoteFacts.hidden = true;
  copyHeader.hidden = true;
  headerStatus.textContent = '';
  detailsStatus.hidden = false;
  detailsStatus.textContent = 'Checking the live terms…';
  setQuoteStatus('loading', 'Connecting', 'Reading the live x402 quote…');
  try {
    const quote = await getLiveQuote({ signal: AbortSignal.timeout(12_000) });
    liveQuote = quote;
    updateCheckoutQuote(quote);
    quoteAmount.textContent = quote.amount;
    quoteCurrency.textContent = 'USDC';
    quoteNetwork.textContent = 'Etherlink';
    quoteMethod.textContent = 'x402 v2 · Permit2';
    setQuoteStatus('ready', 'Live quote', 'HTTP 402 · Terms received');
    setFacts(quoteFacts, [
      ['Amount', quote.amount + ' USDC'],
      ['Network', 'Etherlink · ' + quote.network],
      ['Asset contract', quote.asset],
      ['Recipient', quote.payTo],
      ['Authorization window', quote.timeout + ' seconds'],
      ['Payment profile', quote.profile],
    ]);
    detailsStatus.hidden = true;
    quoteFacts.hidden = false;
    copyHeader.hidden = false;
  } catch {
    setQuoteStatus('error', 'Quote unavailable', 'Refresh to try again. Practice is still available.');
    detailsStatus.textContent = 'Live terms are unavailable. Copy the request to ask PointCast for a fresh quote.';
  } finally {
    refreshQuote.disabled = false;
  }
}

function renderPractice() {
  const currentStep = Math.max(0, practiceStep - 1);
  for (const [index, step] of practiceSteps.entries()) {
    if (index === currentStep) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
    step.classList.toggle('complete', index < currentStep);
  }

  const price = practiceTerms?.amount + ' USDC';
  const source = practiceTerms?.live ? 'Terms from the live PointCast quote.' : 'Sample terms for practice.';
  const steps = [
    ['Start with the price', 'Your agent asks for a receipt. PointCast replies with 402 Payment Required and the terms.', 'Start practice'],
    ['Quote received', source + ' Your agent sees the amount and the Etherlink network before approval.', 'Review practice approval'],
    ['Approve the exact amount', 'A real agent checks the amount, asset, network, and recipient before signing. This rehearsal stays in your browser.', 'Approve in practice'],
    ['Practice receipt', 'You completed the exchange in practice mode. No funds moved and no transaction was created.', 'Start over'],
  ];
  const [heading, description, action] = steps[practiceStep];
  practiceContent.replaceChildren(element('h3', heading), element('p', description));
  if (practiceTerms) {
    const total = element('p', practiceStep === 3 ? price + ' · simulated' : price + ' · Etherlink');
    total.className = 'demo-total';
    practiceContent.append(total);
  }
  practiceNext.textContent = action;
  const exchange = practiceExchange(practiceStep, practiceQuote);
  practiceTranscript.hidden = !exchange;
  practiceCopyStatus.textContent = '';
  if (exchange) {
    find('practice-exchange-title').textContent = exchange.title;
    find('practice-exchange-caption').textContent = exchange.caption;
    practiceExchangeCode.textContent = exchange.code;
  } else {
    practiceTranscript.open = false;
  }
}

practiceNext.addEventListener('click', () => {
  if (practiceStep === 3) {
    practiceStep = 0;
    practiceTerms = undefined;
    practiceQuote = undefined;
  } else {
    if (practiceStep === 0) {
      practiceQuote = liveQuote;
      practiceTerms = { amount: practiceQuote?.amount ?? '0.01', live: Boolean(practiceQuote) };
    }
    practiceStep += 1;
  }
  renderPractice();
});

find('practice-copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(practiceExchangeCode.textContent);
    practiceCopyStatus.textContent = 'Exchange copied.';
  } catch {
    practiceCopyStatus.textContent = 'Select the exchange text to copy it.';
  }
});

function clearLookup() {
  currentLookup?.abort();
  currentLookup = undefined;
  findReceipt.disabled = false;
  receiptResult.hidden = true;
  receiptStatus.textContent = '';
  txInput.removeAttribute('aria-invalid');
}

txInput.addEventListener('input', clearLookup);
receiptForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearLookup();
  const tx = normalizeTxHash(txInput.value);
  if (!tx) {
    txInput.setAttribute('aria-invalid', 'true');
    receiptStatus.textContent = 'Enter an EVM transaction hash beginning with 0x, followed by 64 hexadecimal characters.';
    txInput.focus();
    return;
  }

  const controller = new AbortController();
  currentLookup = controller;
  findReceipt.disabled = true;
  receiptStatus.textContent = 'Looking up the receipt and checking its signature…';
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const receipt = await lookupReceipt(tx, { signal: controller.signal });
    if (currentLookup !== controller) return;
    if (receipt.status === 'not-found') {
      receiptStatus.textContent = 'No public PointCast receipt found for this hash. If the transaction is recent, check again later.';
      return;
    }
    if (receipt.status === 'unverified') {
      receiptStatus.textContent = 'PointCast found a receipt, but its signature could not be verified.';
      return;
    }
    receiptStatus.textContent = 'PointCast verified the receipt signature.';
    find('receipt-heading').textContent = receipt.mode === 'test' ? 'Verified PointCast test receipt' : 'Verified PointCast receipt';
    setFacts(receiptFacts, [
      ['Amount', receipt.amount + ' USDC'],
      ['Network', 'Etherlink · ' + receipt.network],
      ['Receipt mode', receipt.mode === 'test' ? 'Test' : receipt.mode === 'live' ? 'Live' : null],
      ['Payer', receipt.payer],
      ['Recipient', receipt.payTo],
      ['Transaction', receipt.tx],
      ['Receipt ID', receipt.id],
    ]);
    find('receipt-json').href = RECEIPT_ENDPOINT + '/' + tx;
    receiptResult.hidden = false;
  } catch {
    if (currentLookup !== controller) return;
    receiptStatus.textContent = 'Receipt verification is unavailable right now. Try again in a moment.';
  } finally {
    clearTimeout(timer);
    if (currentLookup === controller) {
      currentLookup = undefined;
      findReceipt.disabled = false;
    }
  }
});

find('quote-command').textContent = quoteCommand;

copyHeader.addEventListener('click', async () => {
  if (!liveQuote) return;
  try {
    await navigator.clipboard.writeText(liveQuote.encoded);
    headerStatus.textContent = 'Quote header copied.';
  } catch {
    headerStatus.textContent = 'Clipboard unavailable. The quote request displays the header in a terminal.';
  }
});

find('copy-command').addEventListener('click', async () => {
  const copyStatus = find('copy-status');
  try {
    await navigator.clipboard.writeText(quoteCommand);
    copyStatus.textContent = 'Request copied.';
  } catch {
    copyStatus.textContent = 'Clipboard unavailable. Select the request above to copy it.';
  }
});
refreshQuote.addEventListener('click', refresh);
void refresh();
