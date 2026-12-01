import { RECEIPT_ENDPOINT, getLiveQuote, lookupReceipt, normalizeTxHash, PaymentPreflightError, submitPayment } from './pointcast.mjs';
import { createWalletDiscovery, watchBuyerWallet, connectBuyerWallet, checkBuyerWallet, signBuyerPayment } from './wallet.mjs';

const STORAGE_KEY = 'office-noun.receipt-desk.checkout';
const EXPLORER = 'https://explorer.etherlink.com/tx/';
const WALLET_MESSAGES = {
  'select-a-wallet': 'Select a wallet before connecting.',
  'switch-wallet-to-etherlink': 'Switch your wallet to Etherlink Mainnet, then check it again.',
  'wallet-account-unavailable': 'Unlock your wallet and select an account.',
  'wallet-changed': 'Your wallet account or network changed. Check it again to continue.',
  'wallet-events-unavailable': 'This wallet cannot report account changes. Try a different browser wallet.',
  'wallet-funds-unavailable': 'Could not check your Etherlink balance and Permit2 allowance. Try again.',
  'insufficient-usdc-balance': 'Your wallet needs enough USDC on Etherlink to cover the total.',
  'insufficient-permit2-allowance': 'Your USDC allowance for Permit2 is below the total. See the wallet setup guide.',
  'wallet-request-rejected': 'You declined the wallet request. You can try again when ready.',
  'payment-quote-expired': 'The quote expired. Review the latest total before continuing.',
  'payment-window-too-short': 'The authorization expired before submission. You can try again.',
  'payment-terms-mismatch': 'PointCast payment terms changed. Review the latest quote before continuing.',
  'unsupported-wallet-signature': 'This wallet returned an unsupported signature. Try a different browser wallet.',
  'purchase-cancelled': 'The wallet changed before the payment was sent. Check it again to continue.',
  'checkout-storage-unavailable': 'Checkout needs browser session storage to recover an interrupted payment.',
  'wallet-request-failed': 'The wallet could not complete your request. Check it again to continue.',
};

function loadCheckout() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    if (['unknown', 'pending', 'verified'].includes(saved?.status)) {
      return { ...saved, tx: normalizeTxHash(saved.tx) };
    }
  } catch {
    // Storage access is checked again before any payment can be submitted.
  }
  return null;
}

function saveCheckout(saved) {
  try {
    if (saved) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    throw new Error('checkout-storage-unavailable');
  }
}

export function createCheckoutDesk({ setFacts, refreshQuote }) {
  const find = (id) => document.getElementById('checkout-' + id);
  const terms = find('terms');
  const chooser = find('choice');
  const select = find('wallets');
  const account = find('account');
  const change = find('change');
  const connect = find('connect');
  const pay = find('pay');
  const recheck = find('recheck');
  const status = find('status');
  const result = find('result');
  const resultTitle = find('result-title');
  const resultFacts = find('result-facts');
  const explorer = find('explorer');
  const receiptJson = find('receipt-json');
  const track = find('track');
  const startAnother = find('new');

  let quote;
  let lastTerms;
  let selectedWallet;
  let wallet;
  let payer;
  let unwatch;
  let ready = false;
  let busy = false;
  let signing;
  let activity = '';
  let notice = '';
  let saved = loadCheckout();

  function render() {
    terms.hidden = !quote;
    if (quote) {
      find('total').textContent = quote.amount + ' USDC';
      find('recipient').textContent = quote.payTo;
    }

    chooser.hidden = Boolean(wallet || saved || !select.options.length);
    select.disabled = busy;
    account.hidden = !wallet || Boolean(saved);
    change.disabled = busy;
    if (wallet) {
      find('wallet-name').textContent = wallet.name;
      find('payer').textContent = payer || 'Account not connected';
    }

    connect.hidden = Boolean(saved || payer);
    connect.disabled = !quote || busy || !select.value;
    recheck.hidden = !payer || ready || Boolean(saved);
    recheck.disabled = !quote || busy;
    pay.hidden = !payer || Boolean(saved);
    pay.disabled = !ready || !quote || busy;
    pay.textContent = quote ? 'Pay ' + quote.amount + ' USDC' : 'Pay';

    const verified = saved?.status === 'verified';
    result.hidden = !saved;
    if (saved) {
      result.dataset.state = saved.status;
      resultTitle.textContent = verified ? 'Verified PointCast receipt'
        : saved.status === 'pending' ? 'Payment pending' : 'Payment status unknown';
      setFacts(resultFacts, [
        ['Amount', verified ? saved.amount + ' USDC' : null],
        ['Transaction', saved.tx],
        ['Receipt ID', verified ? saved.id : null],
      ]);
      explorer.hidden = !saved.tx;
      if (saved.tx) explorer.href = EXPLORER + saved.tx;
      receiptJson.hidden = !verified || !saved.tx;
      if (verified && saved.tx) receiptJson.href = RECEIPT_ENDPOINT + '/' + saved.tx;
      track.hidden = !saved.tx || verified;
      track.disabled = busy;
      startAnother.hidden = !verified;
      startAnother.disabled = busy;
    }

    if (activity || notice) {
      status.textContent = activity || notice;
    } else if (saved) {
      status.textContent = verified ? 'PointCast verified the receipt signature.'
        : saved.tx ? 'Check this transaction before making another payment.'
          : 'The request may have settled. Check your wallet activity on Etherlink before making another payment.';
    } else if (!select.options.length) {
      status.textContent = 'No compatible browser wallet found. You can still try the practice checkout.';
    } else if (!quote) {
      status.textContent = 'Waiting for a live PointCast quote.';
    } else {
      status.textContent = ready ? 'Wallet ready. Approve the exact amount when prompted.'
        : payer ? 'Check your wallet to continue.' : 'Connect your wallet to check its USDC balance and allowance.';
    }
  }

  function showWallets(discovered) {
    const options = discovered.map(({ uuid, name }) => new Option(name, uuid));
    if (discovered.length > 1) {
      const prompt = new Option('Choose a wallet', '');
      prompt.disabled = true;
      options.unshift(prompt);
    }
    select.replaceChildren(...options);
    if (discovered.some(({ uuid }) => uuid === selectedWallet)) select.value = selectedWallet;
    else select.value = discovered.length === 1 ? discovered[0].uuid : '';
    render();
  }

  function setWallet(next) {
    const cleanup = next && watchBuyerWallet(next, () => {
      ready = false;
      signing?.abort();
      if (!saved) notice = WALLET_MESSAGES['wallet-changed'];
      render();
    });
    unwatch?.();
    unwatch = cleanup;
    wallet = next;
    payer = undefined;
    ready = false;
  }

  function showError(error) {
    notice = Object.hasOwn(WALLET_MESSAGES, error?.message)
      ? WALLET_MESSAGES[error.message]
      : 'Could not continue checkout. Check the quote and try again.';
    if (['payment-quote-expired', 'payment-window-too-short'].includes(error?.message) && quote) void refreshQuote();
  }

  function start(text) {
    busy = true;
    notice = '';
    activity = text;
    render();
  }

  function finish() {
    busy = false;
    activity = '';
    render();
  }

  async function inspect() {
    if (!wallet || !payer || !quote) return;
    const reviewed = quote;
    const controller = new AbortController();
    signing = controller;
    await checkBuyerWallet({ wallet, quote: reviewed, expectedAccount: payer, signal: controller.signal });
    ready = !controller.signal.aborted && quote === reviewed;
  }

  const discovery = createWalletDiscovery(window, showWallets);
  showWallets(discovery.wallets());

  select.addEventListener('change', () => {
    selectedWallet = select.value;
    notice = '';
    render();
  });

  connect.addEventListener('click', async () => {
    if (busy || saved || !quote || !select.value) return;
    start('Connecting to your wallet…');
    try {
      setWallet(discovery.select(select.value));
      ({ payer } = await connectBuyerWallet(wallet));
      activity = 'Checking balance and Permit2 allowance…';
      render();
      await inspect();
    } catch (error) {
      if (!payer) setWallet(undefined);
      showError(error);
    } finally {
      signing = undefined;
      finish();
    }
  });

  change.addEventListener('click', () => {
    if (busy || saved) return;
    setWallet(undefined);
    notice = '';
    render();
    select.focus();
  });

  recheck.addEventListener('click', async () => {
    if (busy || saved || !quote || !payer) return;
    start('Checking balance and Permit2 allowance…');
    try {
      await inspect();
    } catch (error) {
      if (error?.message === 'wallet-changed') setWallet(undefined);
      showError(error);
    } finally {
      signing = undefined;
      finish();
    }
  });

  function updateSaved(next) {
    saveCheckout(next);
    saved = next;
  }

  function rememberResult(next) {
    saved = next;
    saveCheckout(next);
  }

  pay.addEventListener('click', async () => {
    if (busy || saved || !quote || !ready) return;
    const reviewed = quote;
    const controller = new AbortController();
    signing = controller;
    start('Checking that the price is still current…');
    try {
      const current = await getLiveQuote({ signal: AbortSignal.timeout(12_000) });
      if (current.encoded !== reviewed.encoded || quote !== reviewed) {
        ready = false;
        if (quote === reviewed) void refreshQuote();
        throw new Error('payment-terms-mismatch');
      }
      if (controller.signal.aborted) throw new Error('purchase-cancelled');
      updateQuote(current);
      activity = 'Approve the amount in your wallet…';
      render();
      const authorization = await signBuyerPayment({
        wallet, quote: current, expectedAccount: payer, signal: controller.signal,
      });
      if (controller.signal.aborted || quote !== current) throw new Error('purchase-cancelled');
      const expected = { payer: authorization.payer, payTo: current.payTo, amountUnits: current.amountUnits };
      const recovery = { status: 'unknown', tx: null, expected };
      updateSaved(recovery);
      signing = undefined;
      activity = 'Submitting payment and checking the receipt…';
      render();
      const payment = await submitPayment({
        paymentSignature: authorization.paymentSignature, quote: current, payer: authorization.payer,
        signal: AbortSignal.timeout(25_000),
      });
      if (payment.status === 'not-submitted') {
        updateSaved(null);
        notice = 'PointCast declined the request before submitting a transaction. You can try again.';
      } else {
        rememberResult({ ...recovery, ...payment });
      }
    } catch (error) {
      ready = false;
      if (error instanceof PaymentPreflightError) {
        try {
          updateSaved(null);
        } catch (storageError) {
          showError(storageError);
        }
      }
      if (!saved) showError(error);
    } finally {
      signing = undefined;
      finish();
    }
  });

  track.addEventListener('click', async () => {
    if (busy || !saved?.tx || saved.status === 'verified') return;
    start('Checking this transaction for a verified receipt…');
    try {
      const payment = await lookupReceipt(saved.tx, {
        expectedPayment: saved.expected, signal: AbortSignal.timeout(15_000),
      });
      if (payment.status === 'verified') rememberResult({ ...saved, ...payment });
      else notice = 'No matching verified receipt yet. Check the transaction on Etherlink.';
    } catch {
      notice = 'Could not verify this receipt yet. Check the transaction on Etherlink.';
    } finally {
      finish();
    }
  });

  startAnother.addEventListener('click', () => {
    try {
      updateSaved(null);
      ready = false;
      notice = '';
    } catch (error) {
      showError(error);
    }
    render();
  });

  function updateQuote(next) {
    if (next) {
      if (lastTerms && next.encoded !== lastTerms) ready = false;
      lastTerms = next.encoded;
    }
    quote = next;
    render();
  }

  return updateQuote;
}
